import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import Layout from '../components/Layout'
import { db, firebaseEnabled } from '../firebase'

const STORAGE_KEY = 'zinfiniteCarrierProfiles'

const starterCarriers = [
  {
    id: 'carrier-1',
    carrierBusinessName: 'Zinfinite Logistics LLC',
    fullLegalName: 'Zinfinite Logistics LLC',
    carrierBusinessAddress: '1870 The Exchange SE, Suite 200, Atlanta, GA 30339',
    carrierContactName: 'Dispatch Desk',
    carrierContactNumber: '(404) 330-9055',
    carrierContactEmail: 'dispatch@zinfinitelogistics.com',
    truckMake: 'Ram',
    truckModel: '3500',
    truckYear: '2022',
    truckMakeModelYear: 'Ram 3500 2022',
    truckVin: '',
    truckMaxWeightCapacity: '16000',
    truckUnitNumber: 'T001',
    truckLicensePlateNumber: '',
    truckPlateState: 'GA',
    trailerType: 'Flatbed Hotshot',
    trailerLength: '40',
    trailerVin: '',
    trailerMake: '',
    trailerModel: '',
    trailerYear: '',
    trailerMaxWeightCapacity: '20000',
    trailerUnitNumber: 'TR001',
    trailerLicensePlateNumber: '',
    trailerPlateState: 'GA',
  },
]

const initialForm = {
  carrierBusinessName: '',
  fullLegalName: '',
  carrierBusinessAddress: '',
  carrierContactName: '',
  carrierContactNumber: '',
  carrierContactEmail: '',
  truckMakeModelYear: '',
  truckVin: '',
  truckMake: '',
  truckModel: '',
  truckYear: '',
  truckMaxWeightCapacity: '',
  truckUnitNumber: '',
  truckLicensePlateNumber: '',
  truckPlateState: '',
  trailerType: '',
  trailerLength: '',
  trailerVin: '',
  trailerMake: '',
  trailerModel: '',
  trailerYear: '',
  trailerMaxWeightCapacity: '',
  trailerUnitNumber: '',
  trailerLicensePlateNumber: '',
  trailerPlateState: '',
}

function loadCarriers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : starterCarriers
  } catch {
    return starterCarriers
  }
}

async function fetchFirestoreCarriers() {
  const snap = await getDocs(query(collection(db, 'carriers'), orderBy('createdAt', 'desc')))
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
}

function CarrierCard({ carrier, onRemove, deleting }) {
  return (
    <div className="carrier-card">
      <div className="carrier-card-top">
        <div>
          <h3>{carrier.carrierBusinessName || 'Carrier'}</h3>
          <p className="muted">{carrier.fullLegalName || 'No legal name added'}</p>
        </div>
        <button className="ghost-btn compact" onClick={() => onRemove(carrier.id)} disabled={deleting}>
          {deleting ? 'Removing...' : 'Remove'}
        </button>
      </div>

      <div className="section-title-row top-space-sm">
        <strong>Carrier Contact</strong>
      </div>
      <div className="carrier-grid">
        <div><span className="label">Address</span><strong>{carrier.carrierBusinessAddress || '—'}</strong></div>
        <div><span className="label">Contact Name</span><strong>{carrier.carrierContactName || '—'}</strong></div>
        <div><span className="label">Contact Number</span><strong>{carrier.carrierContactNumber || '—'}</strong></div>
        <div><span className="label">Contact Email</span><strong>{carrier.carrierContactEmail || '—'}</strong></div>
      </div>

      <div className="section-title-row top-space">
        <strong>Truck / Equipment</strong>
      </div>
      <div className="carrier-grid">
        <div><span className="label">Truck Make / Model / Year</span><strong>{carrier.truckMakeModelYear || '—'}</strong></div>
        <div><span className="label">VIN</span><strong>{carrier.truckVin || '—'}</strong></div>
        <div><span className="label">Truck Make</span><strong>{carrier.truckMake || '—'}</strong></div>
        <div><span className="label">Truck Model</span><strong>{carrier.truckModel || '—'}</strong></div>
        <div><span className="label">Truck Year</span><strong>{carrier.truckYear || '—'}</strong></div>
        <div><span className="label">Max Weight Capacity</span><strong>{carrier.truckMaxWeightCapacity || '—'}</strong></div>
        <div><span className="label">Unit Number</span><strong>{carrier.truckUnitNumber || '—'}</strong></div>
        <div><span className="label">License Plate</span><strong>{carrier.truckLicensePlateNumber || '—'}</strong></div>
        <div><span className="label">State</span><strong>{carrier.truckPlateState || '—'}</strong></div>
      </div>

      <div className="section-title-row top-space">
        <strong>Trailer / Capacity</strong>
      </div>
      <div className="carrier-grid">
        <div><span className="label">Trailer Type</span><strong>{carrier.trailerType || '—'}</strong></div>
        <div><span className="label">Trailer Length</span><strong>{carrier.trailerLength ? `${carrier.trailerLength} ft` : '—'}</strong></div>
        <div><span className="label">VIN</span><strong>{carrier.trailerVin || '—'}</strong></div>
        <div><span className="label">Trailer Make</span><strong>{carrier.trailerMake || '—'}</strong></div>
        <div><span className="label">Trailer Model</span><strong>{carrier.trailerModel || '—'}</strong></div>
        <div><span className="label">Trailer Year</span><strong>{carrier.trailerYear || '—'}</strong></div>
        <div><span className="label">Max Weight Capacity</span><strong>{carrier.trailerMaxWeightCapacity || '—'}</strong></div>
        <div><span className="label">Unit Number</span><strong>{carrier.trailerUnitNumber || '—'}</strong></div>
        <div><span className="label">License Plate</span><strong>{carrier.trailerLicensePlateNumber || '—'}</strong></div>
        <div><span className="label">State</span><strong>{carrier.trailerPlateState || '—'}</strong></div>
      </div>
    </div>
  )
}

export default function CarriersPage() {
  const [carriers, setCarriers] = useState(starterCarriers)
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        if (firebaseEnabled) {
          const firestoreCarriers = await fetchFirestoreCarriers()
          if (active) setCarriers(firestoreCarriers)
        } else {
          if (active) setCarriers(loadCarriers())
        }
      } catch {
        if (active) {
          setCarriers(loadCarriers())
          setMessage('Could not load Firestore carriers. Showing local data instead.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!firebaseEnabled) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(carriers))
    }
  }, [carriers])

  const count = useMemo(() => carriers.length, [carriers])

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.carrierBusinessName.trim() || !form.fullLegalName.trim()) {
      setMessage('Please add both Carrier Business Name and Full Legal Name.')
      return
    }

    const newCarrier = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, String(value).trim()])
    )

    setSaving(true)
    setMessage('')

    try {
      if (firebaseEnabled) {
        const docRef = await addDoc(collection(db, 'carriers'), {
          ...newCarrier,
          createdAt: serverTimestamp(),
        })
        setCarriers((prev) => [{ id: docRef.id, ...newCarrier }, ...prev])
      } else {
        setCarriers((prev) => [{ id: `carrier-${Date.now()}`, ...newCarrier }, ...prev])
      }

      setForm(initialForm)
      setMessage('Carrier added successfully.')
    } catch {
      setMessage('Could not save the carrier. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (id) => {
    setDeletingId(id)
    setMessage('')
    try {
      if (firebaseEnabled) {
        await deleteDoc(doc(db, 'carriers', id))
      }
      setCarriers((prev) => prev.filter((item) => item.id !== id))
      setMessage('Carrier removed.')
    } catch {
      setMessage('Could not remove the carrier. Please try again.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Carrier Profiles</h1>
          <p className="muted">Add and manage carrier, truck, and trailer details in one place.</p>
        </div>
        <div className="card badge-card"><strong>{count}</strong><span className="muted">carrier profiles</span></div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Carrier profiles are saved to the Firestore carriers collection.'
            : 'Carrier profiles are saved locally in this browser until Firebase is connected.'}
        </p>
      </div>

      <div className="card-grid top-space">
        <div className="card">
          <h3>Add Carrier</h3>
          <form className="form-grid top-space" onSubmit={handleAdd}>
            <div className="section-title-row"><strong>Carrier Information</strong></div>
            <label><span>Carrier Business Name</span><input value={form.carrierBusinessName} onChange={(e) => setField('carrierBusinessName', e.target.value)} /></label>
            <label><span>Full Legal Name</span><input value={form.fullLegalName} onChange={(e) => setField('fullLegalName', e.target.value)} /></label>
            <label><span>Carrier Business Address</span><input value={form.carrierBusinessAddress} onChange={(e) => setField('carrierBusinessAddress', e.target.value)} /></label>
            <label><span>Carrier Contact Name</span><input value={form.carrierContactName} onChange={(e) => setField('carrierContactName', e.target.value)} /></label>
            <label><span>Carrier Contact Number</span><input value={form.carrierContactNumber} onChange={(e) => setField('carrierContactNumber', e.target.value)} /></label>
            <label><span>Carrier Contact Email</span><input type="email" value={form.carrierContactEmail} onChange={(e) => setField('carrierContactEmail', e.target.value)} /></label>

            <div className="section-title-row top-space"><strong>Truck / Equipment Identification</strong></div>
            <label><span>Truck Make/Model/Year</span><input value={form.truckMakeModelYear} onChange={(e) => setField('truckMakeModelYear', e.target.value)} placeholder="Peterbilt 389 / Ram 3500" /></label>
            <label><span>VIN</span><input value={form.truckVin} onChange={(e) => setField('truckVin', e.target.value)} /></label>
            <label><span>Truck Make</span><input value={form.truckMake} onChange={(e) => setField('truckMake', e.target.value)} /></label>
            <label><span>Truck Model</span><input value={form.truckModel} onChange={(e) => setField('truckModel', e.target.value)} /></label>
            <label><span>Truck Year</span><input value={form.truckYear} onChange={(e) => setField('truckYear', e.target.value)} /></label>
            <label><span>Maximum Weight Capacity</span><input value={form.truckMaxWeightCapacity} onChange={(e) => setField('truckMaxWeightCapacity', e.target.value)} /></label>
            <label><span>Unit Number</span><input value={form.truckUnitNumber} onChange={(e) => setField('truckUnitNumber', e.target.value)} /></label>
            <label><span>License Plate Number</span><input value={form.truckLicensePlateNumber} onChange={(e) => setField('truckLicensePlateNumber', e.target.value)} /></label>
            <label><span>State</span><input value={form.truckPlateState} onChange={(e) => setField('truckPlateState', e.target.value)} /></label>

            <div className="section-title-row top-space"><strong>Trailer / Capacity Details</strong></div>
            <label><span>Trailer Type</span><input value={form.trailerType} onChange={(e) => setField('trailerType', e.target.value)} placeholder="Dry Van, Flatbed, Flatbed Hotshot, Conestoga, Hopper" /></label>
            <label><span>Trailer Length</span><input value={form.trailerLength} onChange={(e) => setField('trailerLength', e.target.value)} placeholder="Enter length" /></label>
            <label><span>VIN</span><input value={form.trailerVin} onChange={(e) => setField('trailerVin', e.target.value)} /></label>
            <label><span>Trailer Make</span><input value={form.trailerMake} onChange={(e) => setField('trailerMake', e.target.value)} /></label>
            <label><span>Trailer Model</span><input value={form.trailerModel} onChange={(e) => setField('trailerModel', e.target.value)} /></label>
            <label><span>Trailer Year</span><input value={form.trailerYear} onChange={(e) => setField('trailerYear', e.target.value)} /></label>
            <label><span>Maximum Weight Capacity</span><input value={form.trailerMaxWeightCapacity} onChange={(e) => setField('trailerMaxWeightCapacity', e.target.value)} /></label>
            <label><span>Unit Number</span><input value={form.trailerUnitNumber} onChange={(e) => setField('trailerUnitNumber', e.target.value)} /></label>
            <label><span>License Plate Number</span><input value={form.trailerLicensePlateNumber} onChange={(e) => setField('trailerLicensePlateNumber', e.target.value)} /></label>
            <label><span>State</span><input value={form.trailerPlateState} onChange={(e) => setField('trailerPlateState', e.target.value)} /></label>

            {message && <div className="muted">{message}</div>}
            <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Saving...' : 'Save Carrier'}</button>
          </form>
        </div>

        <div className="card">
          <h3>Saved Carriers</h3>
          <p className="muted">Use this list to keep carrier records, truck details, and trailer details organized.</p>
          <div className="contacts-list top-space">
            {loading ? <p className="muted">Loading carriers...</p> : carriers.length ? carriers.map((carrier) => (
              <CarrierCard key={carrier.id} carrier={carrier} onRemove={handleRemove} deleting={deletingId === carrier.id} />
            )) : <p className="muted">No carrier profiles saved yet.</p>}
          </div>
        </div>
      </div>
    </Layout>
  )
}
