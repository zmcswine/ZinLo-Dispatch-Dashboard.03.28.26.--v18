import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import Layout from '../components/Layout'
import { db, firebaseEnabled } from '../firebase'
import { baseLoads, calculateLoadMetrics, formatCurrency } from '../data/dispatchData'
import { calculateMileageFromAddresses, googleRoutesEnabled } from '../googleRoutes'

const STORAGE_KEY = 'zinfiniteDispatchLoads'

const defaultForm = {
  id: '',
  broker: '',
  pickup: '',
  delivery: '',
  driver: '',
  status: 'Booked',
  rate: '',
  odh: '',
  loadedMiles: '',
  ddh: '',
  truckMpg: '',
  truckNumber: '',
  trailer: '',
  pickupDate: '',
  deliveryDate: '',
  dispatcher: '',
  commodity: '',
  factorStatus: 'Draft',
  currentLocation: '',
  driverPay: '',
  otherCost: '',
  shipperAddress: '',
  receiverAddress: '',
  originDeadheadAddress: '',
  destinationDeadheadAddress: '',
  autoRouteMode: true,
}

const statusOptions = ['Booked', 'Dispatched', 'At Pickup', 'In Transit', 'Delayed', 'Delivered']

function loadLocalLoads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : baseLoads
  } catch {
    return baseLoads
  }
}

function normalizeLoad(payload) {
  return {
    ...payload,
    rate: Number(payload.rate || 0),
    odh: Number(payload.odh || 0),
    loadedMiles: Number(payload.loadedMiles || 0),
    ddh: Number(payload.ddh || 0),
    truckMpg: Number(payload.truckMpg || 0),
    driverPay: Number(payload.driverPay || 0),
    otherCost: Number(payload.otherCost || 0),
  }
}

function safeNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function calculatePreview(form) {
  const rate = safeNumber(form.rate)
  const odh = safeNumber(form.odh)
  const loadedMiles = safeNumber(form.loadedMiles)
  const ddh = safeNumber(form.ddh)
  const allMiles = odh + loadedMiles + ddh
  const cpmLoaded = loadedMiles > 0 ? rate / loadedMiles : 0
  const cpmWithDh = allMiles > 0 ? rate / allMiles : 0

  return {
    allMiles,
    cpmLoaded,
    cpmWithDh,
  }
}

function makeLocationLabel(address = '') {
  const trimmed = String(address || '').trim()
  if (!trimmed) return ''
  const parts = trimmed.split(',').map((part) => part.trim()).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]}, ${parts[parts.length - 2] ? parts[parts.length - 2] + ', ' : ''}${parts[parts.length - 1]}`.replace(', ,', ',')
  }
  return trimmed
}

function LoadRow({ load, onRemove, onStatusChange, deleting }) {
  const columns = [
    ['Load ID', load.id],
    ['Broker', load.broker],
    ['Pickup', load.pickup],
    ['Delivery', load.delivery],
    ['Driver', load.driver],
    ['Status', load.status, true],
    ['Rate', formatCurrency(load.rate)],
    ['O-DH', load.odh],
    ['LOADED MILES', load.loadedMiles],
    ['ALL MILES', load.allMiles],
    ['D-DH', load.ddh],
    ['Truck MPG', load.truckMpg.toFixed(1)],
    ['Diesel $/Gal', formatCurrency(load.dieselPricePerGallon)],
    ['Est. Gallons', load.estimatedGallons.toFixed(1)],
    ['Est. Fuel Cost', formatCurrency(load.fuelCost)],
    ['CPM (LOADED MILES)', `$${load.cpmLoaded.toFixed(2)}`],
    ['CPM (LOADED MILES) W/ DH', `$${load.cpmLoadedWithDh.toFixed(2)}`],
  ]

  return (
    <tr>
      {columns.map(([label, value, isStatus]) => (
        <td key={label}>
          {isStatus ? (
            <select
              value={value}
              onChange={(e) => onStatusChange(load.firestoreId || load.localId, e.target.value)}
              className="status-select"
            >
              {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          ) : value}
        </td>
      ))}
      <td><button className="ghost-btn compact" onClick={() => onRemove(load.firestoreId || load.localId)} disabled={deleting}>{deleting ? 'Removing...' : 'Remove'}</button></td>
    </tr>
  )
}

export default function DispatchPage() {
  const [loads, setLoads] = useState(baseLoads)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [calculatingMiles, setCalculatingMiles] = useState(false)
  const [form, setForm] = useState(defaultForm)

  useEffect(() => {
    let active = true

    if (firebaseEnabled) {
      const loadsQuery = query(collection(db, 'loads'), orderBy('createdAt', 'desc'))
      const unsub = onSnapshot(
        loadsQuery,
        (snap) => {
          if (!active) return
          const firestoreLoads = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
          setLoads(firestoreLoads.length ? firestoreLoads : baseLoads)
          setLoading(false)
        },
        () => {
          if (!active) return
          setLoads(loadLocalLoads())
          setMessage('Could not load Firestore loads. Showing local data instead.')
          setLoading(false)
        },
      )

      return () => {
        active = false
        unsub()
      }
    }

    setLoads(loadLocalLoads())
    setLoading(false)
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!firebaseEnabled) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loads))
    }
  }, [loads])

  const calculatedLoads = useMemo(() => loads.map(calculateLoadMetrics), [loads])
  const preview = useMemo(() => calculatePreview(form), [form])

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    if (!form.autoRouteMode) return
    setForm((prev) => ({
      ...prev,
      pickup: makeLocationLabel(prev.shipperAddress),
      delivery: makeLocationLabel(prev.receiverAddress),
      currentLocation: prev.currentLocation || makeLocationLabel(prev.shipperAddress),
    }))
  }, [form.shipperAddress, form.receiverAddress, form.autoRouteMode])

  useEffect(() => {
    if (!form.autoRouteMode) return
    if (!googleRoutesEnabled) return
    const hasCoreAddresses = form.shipperAddress.trim() && form.receiverAddress.trim()
    if (!hasCoreAddresses) return

    const timeout = setTimeout(async () => {
      try {
        const result = await calculateMileageFromAddresses({
          originDeadheadAddress: form.originDeadheadAddress.trim(),
          shipperAddress: form.shipperAddress.trim(),
          receiverAddress: form.receiverAddress.trim(),
          destinationDeadheadAddress: form.destinationDeadheadAddress.trim(),
        })

        setForm((prev) => ({
          ...prev,
          odh: Math.round(result.odh),
          loadedMiles: Math.round(result.loadedMiles),
          ddh: Math.round(result.ddh),
        }))
      } catch {
        // keep manual values if route auto-calc fails
      }
    }, 700)

    return () => clearTimeout(timeout)
  }, [
    form.shipperAddress,
    form.receiverAddress,
    form.originDeadheadAddress,
    form.destinationDeadheadAddress,
    form.autoRouteMode,
  ])

  async function handleCalculateMiles() {
    setMessage('')
    if (!googleRoutesEnabled) {
      setMessage('Add VITE_GOOGLE_MAPS_API_KEY in Vercel or your local .env to auto-calculate route miles from addresses.')
      return
    }

    if (!form.shipperAddress.trim() || !form.receiverAddress.trim()) {
      setMessage('Enter at least the shipper address and receiver address to calculate loaded miles.')
      return
    }

    try {
      setCalculatingMiles(true)
      const result = await calculateMileageFromAddresses({
        originDeadheadAddress: form.originDeadheadAddress.trim(),
        shipperAddress: form.shipperAddress.trim(),
        receiverAddress: form.receiverAddress.trim(),
        destinationDeadheadAddress: form.destinationDeadheadAddress.trim(),
      })

      setForm((prev) => ({
        ...prev,
        pickup: prev.autoRouteMode ? makeLocationLabel(prev.shipperAddress) : (prev.pickup || prev.shipperAddress),
        delivery: prev.autoRouteMode ? makeLocationLabel(prev.receiverAddress) : (prev.delivery || prev.receiverAddress),
        odh: Math.round(result.odh),
        loadedMiles: Math.round(result.loadedMiles),
        ddh: Math.round(result.ddh),
      }))

      setMessage('Route miles calculated from the entered addresses.')
    } catch (error) {
      console.error(error)
      setMessage('Could not calculate route miles. Confirm your Google Maps Routes API key, billing, and addresses are valid.')
    } finally {
      setCalculatingMiles(false)
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.broker.trim() || !form.shipperAddress.trim() || !form.receiverAddress.trim()) {
      setMessage('Please add at least Load ID, Broker, Shipper Address, and Receiver Address.')
      return
    }

    setSaving(true)
    setMessage('')

    const payload = normalizeLoad({
      ...form,
      pickup: form.autoRouteMode ? makeLocationLabel(form.shipperAddress) : (form.pickup || form.shipperAddress),
      delivery: form.autoRouteMode ? makeLocationLabel(form.receiverAddress) : (form.delivery || form.receiverAddress),
      currentLocation: form.currentLocation || form.shipperAddress,
      factorStatus: form.factorStatus || 'Draft',
      status: form.status || 'Booked',
    })

    try {
      if (firebaseEnabled) {
        const docRef = await addDoc(collection(db, 'loads'), {
          ...payload,
          createdAt: serverTimestamp(),
        })
        setLoads((prev) => [{ firestoreId: docRef.id, ...payload }, ...prev])
      } else {
        setLoads((prev) => [{ localId: `load-${Date.now()}`, ...payload }, ...prev])
      }

      setForm(defaultForm)
      setMessage('Load saved successfully.')
    } catch {
      setMessage('Could not save the load. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (id) => {
    setDeletingId(id)
    setMessage('')
    try {
      if (firebaseEnabled) {
        await deleteDoc(doc(db, 'loads', id))
        setLoads((prev) => prev.filter((item) => item.firestoreId !== id))
      } else {
        setLoads((prev) => prev.filter((item) => item.localId !== id))
      }
      setMessage('Load removed.')
    } catch {
      setMessage('Could not remove the load. Please try again.')
    } finally {
      setDeletingId('')
    }
  }

  const handleStatusChange = async (id, nextStatus) => {
    setMessage('')
    try {
      if (firebaseEnabled) {
        await updateDoc(doc(db, 'loads', id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        })
      } else {
        setLoads((prev) => prev.map((item) => (item.localId === id ? { ...item, status: nextStatus } : item)))
      }
      setMessage(`Load status updated to ${nextStatus}.`)
    } catch {
      setMessage('Could not update the load status. Please try again.')
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Dispatch Board</h1>
          <p className="muted">Dispatcher and admin workspace for active freight with route-mile formulas and EIA weekly diesel-based fuel estimates.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Loads are being saved to the Firestore loads collection.'
            : 'Loads are being saved locally in this browser until Firebase is connected.'}
        </p>
      </div>

      <div className="card info-card top-space-sm">
        <strong>Auto-mileage formulas</strong>
        <p className="muted no-margin">
          O-DH = origin deadhead address to shipper address. LOADED MILES = shipper address to receiver address. D-DH = receiver address to destination deadhead address. ALL MILES = O-DH + LOADED MILES + D-DH. CPM formulas calculate automatically from Rate.
        </p>
      </div>

      <div className="card-grid top-space">
        <div className="card">
          <h3>Add Load</h3>
          <form className="form-grid top-space" onSubmit={handleAdd}>
            <div className="load-form-grid">
              <label><span>Load ID</span><input value={form.id} onChange={(e) => setField('id', e.target.value)} /></label>
              <label><span>Broker</span><input value={form.broker} onChange={(e) => setField('broker', e.target.value)} /></label>
              <label className="span-all"><span>Shipper Address</span><input value={form.shipperAddress} onChange={(e) => setField('shipperAddress', e.target.value)} placeholder="Full shipper address" /></label>
              <label className="span-all"><span>Receiver Address</span><input value={form.receiverAddress} onChange={(e) => setField('receiverAddress', e.target.value)} placeholder="Full receiver address" /></label>
              <label className="span-all"><span>Origin Deadhead Address</span><input value={form.originDeadheadAddress} onChange={(e) => setField('originDeadheadAddress', e.target.value)} placeholder="Optional address before shipper" /></label>
              <label className="span-all"><span>Destination Deadhead Address</span><input value={form.destinationDeadheadAddress} onChange={(e) => setField('destinationDeadheadAddress', e.target.value)} placeholder="Optional address after receiver" /></label>

              <label className="span-all checkbox-row">
                <input type="checkbox" checked={form.autoRouteMode} onChange={(e) => setField('autoRouteMode', e.target.checked)} />
                <span>Auto-route mode: auto-fill Pickup/Delivery labels from addresses and auto-calculate miles when addresses change</span>
              </label>

              <label><span>Pickup Label</span><input value={form.pickup} onChange={(e) => setField('pickup', e.target.value)} placeholder="Optional short label" disabled={form.autoRouteMode} /></label>
              <label><span>Delivery Label</span><input value={form.delivery} onChange={(e) => setField('delivery', e.target.value)} placeholder="Optional short label" disabled={form.autoRouteMode} /></label>
              <label><span>Driver</span><input value={form.driver} onChange={(e) => setField('driver', e.target.value)} /></label>
              <label><span>Status</span><select value={form.status} onChange={(e) => setField('status', e.target.value)}>{statusOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
              <label><span>Rate</span><input type="number" value={form.rate} onChange={(e) => setField('rate', e.target.value)} /></label>
              <label><span>Truck MPG</span><input type="number" step="0.1" value={form.truckMpg} onChange={(e) => setField('truckMpg', e.target.value)} /></label>
              <label><span>Truck Number</span><input value={form.truckNumber} onChange={(e) => setField('truckNumber', e.target.value)} /></label>
              <label><span>Trailer</span><input value={form.trailer} onChange={(e) => setField('trailer', e.target.value)} /></label>
              <label><span>Pickup Date</span><input type="date" value={form.pickupDate} onChange={(e) => setField('pickupDate', e.target.value)} /></label>
              <label><span>Delivery Date</span><input type="date" value={form.deliveryDate} onChange={(e) => setField('deliveryDate', e.target.value)} /></label>
              <label><span>Dispatcher</span><input value={form.dispatcher} onChange={(e) => setField('dispatcher', e.target.value)} /></label>
              <label><span>Commodity</span><input value={form.commodity} onChange={(e) => setField('commodity', e.target.value)} /></label>
              <label><span>Current Location</span><input value={form.currentLocation} onChange={(e) => setField('currentLocation', e.target.value)} placeholder="City, ST" /></label>
              <label><span>Driver Pay</span><input type="number" value={form.driverPay} onChange={(e) => setField('driverPay', e.target.value)} /></label>
              <label><span>Other Cost</span><input type="number" value={form.otherCost} onChange={(e) => setField('otherCost', e.target.value)} /></label>

              <label><span>O-DH</span><input type="number" value={form.odh} onChange={(e) => setField('odh', e.target.value)} /></label>
              <label><span>LOADED MILES</span><input type="number" value={form.loadedMiles} onChange={(e) => setField('loadedMiles', e.target.value)} /></label>
              <label><span>D-DH</span><input type="number" value={form.ddh} onChange={(e) => setField('ddh', e.target.value)} /></label>
              <label><span>ALL MILES</span><input value={preview.allMiles.toFixed(0)} readOnly /></label>
              <label><span>CPM (LOADED MILES)</span><input value={preview.cpmLoaded.toFixed(2)} readOnly /></label>
              <label><span>CPM (LOADED MILES) W/ DH</span><input value={preview.cpmWithDh.toFixed(2)} readOnly /></label>
            </div>

            <div className="form-action-row">
              <button type="button" className="ghost-btn" onClick={handleCalculateMiles} disabled={calculatingMiles}>
                {calculatingMiles ? 'Calculating miles...' : 'Calculate Route Miles'}
              </button>
              <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Saving...' : 'Save Load'}</button>
            </div>
            <div className="muted">{form.autoRouteMode ? 'Auto-route mode is ON. Pickup and Delivery labels are locked to the route addresses.' : 'Auto-route mode is OFF. Pickup and Delivery labels can be edited manually.'}</div>
            {message && <div className="muted">{message}</div>}
          </form>
        </div>
      </div>

      <div className="card info-card top-space">
        <strong>Fuel estimator source</strong>
        <p className="muted no-margin">
          Diesel price is mapped from the pickup state to the nearest EIA weekly on-highway diesel region for the pickup week.
        </p>
      </div>

      <div className="table-card desktop-only top-space">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Load ID</th>
                <th>Broker</th>
                <th>Pickup</th>
                <th>Delivery</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Rate</th>
                <th>O-DH</th>
                <th>LOADED MILES</th>
                <th>ALL MILES</th>
                <th>D-DH</th>
                <th>Truck MPG</th>
                <th>Diesel $/Gal</th>
                <th>Est. Gallons</th>
                <th>Est. Fuel Cost</th>
                <th>CPM (LOADED MILES)</th>
                <th>CPM (LOADED MILES) W/ DH</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="18">Loading loads...</td></tr>
              ) : calculatedLoads.length ? calculatedLoads.map((load) => (
                <LoadRow
                  key={load.firestoreId || load.localId || load.id}
                  load={load}
                  onRemove={handleRemove}
                  deleting={deletingId === (load.firestoreId || load.localId)}
                />
              )) : (
                <tr><td colSpan="18">No loads saved yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mobile-cards mobile-only top-space">
        {loading ? <div className="card"><p className="muted">Loading loads...</p></div> : calculatedLoads.length ? calculatedLoads.map((load) => (
          <article className="dispatch-mobile-card" key={load.firestoreId || load.localId || load.id}>
            <div className="dispatch-mobile-top">
              <div>
                <h3>Load #{load.id}</h3>
                <p className="muted">{load.broker}</p>
              </div>
              <span className={`status ${load.status.toLowerCase().replace(/\s+/g, '-')}`}>{load.status}</span>
            </div>

            <div className="mobile-route-block">
              <div><span className="field-label">Pickup</span><strong>{load.pickup}</strong></div>
              <div><span className="field-label">Delivery</span><strong>{load.delivery}</strong></div>
            </div>

            <div className="mobile-stat-grid">
              <div className="mobile-stat"><span className="field-label">Driver</span><strong>{load.driver || '—'}</strong></div>
              <div className="mobile-stat"><span className="field-label">Rate</span><strong>{formatCurrency(load.rate)}</strong></div>
              <div className="mobile-stat"><span className="field-label">O-DH</span><strong>{load.odh}</strong></div>
              <div className="mobile-stat"><span className="field-label">Loaded Miles</span><strong>{load.loadedMiles}</strong></div>
              <div className="mobile-stat"><span className="field-label">All Miles</span><strong>{load.allMiles}</strong></div>
              <div className="mobile-stat"><span className="field-label">D-DH</span><strong>{load.ddh}</strong></div>
              <div className="mobile-stat"><span className="field-label">Truck MPG</span><strong>{load.truckMpg.toFixed(1)}</strong></div>
              <div className="mobile-stat"><span className="field-label">Diesel $/Gal</span><strong>{formatCurrency(load.dieselPricePerGallon)}</strong></div>
              <div className="mobile-stat"><span className="field-label">Est. Gallons</span><strong>{load.estimatedGallons.toFixed(1)}</strong></div>
              <div className="mobile-stat"><span className="field-label">Est. Fuel Cost</span><strong>{formatCurrency(load.fuelCost)}</strong></div>
              <div className="mobile-stat"><span className="field-label">CPM Loaded</span><strong>${load.cpmLoaded.toFixed(2)}</strong></div>
              <div className="mobile-stat"><span className="field-label">CPM w/ DH</span><strong>${load.cpmLoadedWithDh.toFixed(2)}</strong></div>
            </div>

            <div className="fuel-meta-row">
              <span className="field-label">EIA Pickup Week</span>
              <strong>{load.dieselWeeklyDate}</strong>
              <span className="field-label">Region</span>
              <strong>{load.pickupDieselRegion}</strong>
            </div>

            <button className="ghost-btn top-space" onClick={() => handleRemove(load.firestoreId || load.localId)} disabled={deletingId === (load.firestoreId || load.localId)}>
              {deletingId === (load.firestoreId || load.localId) ? 'Removing...' : 'Remove Load'}
            </button>
          </article>
        )) : <div className="card"><p className="muted">No loads saved yet.</p></div>}
      </div>
    </Layout>
  )
}
