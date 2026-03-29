import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import Layout from '../components/Layout'
import { db, firebaseEnabled } from '../firebase'
import { baseLoads, checkCalls as seedCheckCalls } from '../data/dispatchData'

const STORAGE_KEY = 'zinfiniteCheckCalls'
const statusOptions = ['Pending', 'Due', 'Completed', 'Delayed']
const typeOptions = ['Pickup Confirmation', 'Morning Check Call', 'Location Update', 'Delay Notice', 'Delivery Confirmation']

const defaultForm = {
  id: '',
  loadId: baseLoads[0]?.id || '',
  driver: baseLoads[0]?.driver || '',
  type: typeOptions[0],
  scheduledAt: '',
  status: 'Pending',
  notes: '',
}

function loadLocalCheckCalls() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : seedCheckCalls
  } catch {
    return seedCheckCalls
  }
}

async function fetchFirestoreCheckCalls() {
  const snap = await getDocs(query(collection(db, 'checkCalls'), orderBy('createdAt', 'desc')))
  return snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
}

function CheckCallRow({ item, onRemove, deleting }) {
  return (
    <tr>
      <td>{item.id}</td>
      <td>{item.loadId}</td>
      <td>{item.driver}</td>
      <td>{item.type}</td>
      <td>{item.scheduledAt}</td>
      <td><span className={`status ${String(item.status).toLowerCase().replace(/\s+/g, '-')}`}>{item.status}</span></td>
      <td>{item.notes}</td>
      <td>
        <button className="ghost-btn compact" onClick={() => onRemove(item.firestoreId || item.localId)} disabled={deleting}>
          {deleting ? 'Removing...' : 'Remove'}
        </button>
      </td>
    </tr>
  )
}

export default function CheckCallsPage() {
  const [calls, setCalls] = useState(seedCheckCalls)
  const [loads, setLoads] = useState(baseLoads)
  const [form, setForm] = useState(defaultForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        if (firebaseEnabled) {
          const [firestoreCalls, firestoreLoadsSnap] = await Promise.all([
            fetchFirestoreCheckCalls(),
            getDocs(query(collection(db, 'loads'), orderBy('createdAt', 'desc'))),
          ])

          const firestoreLoads = firestoreLoadsSnap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
          if (!active) return
          setCalls(firestoreCalls.length ? firestoreCalls : seedCheckCalls)
          setLoads(firestoreLoads.length ? firestoreLoads : baseLoads)
          if (!form.loadId && (firestoreLoads[0]?.id || baseLoads[0]?.id)) {
            setForm((prev) => ({ ...prev, loadId: firestoreLoads[0]?.id || baseLoads[0]?.id, driver: firestoreLoads[0]?.driver || baseLoads[0]?.driver || '' }))
          }
        } else {
          if (!active) return
          setCalls(loadLocalCheckCalls())
          setLoads(baseLoads)
        }
      } catch {
        if (!active) return
        setCalls(loadLocalCheckCalls())
        setLoads(baseLoads)
        setMessage('Could not load Firestore check calls. Showing local data instead.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadData()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!firebaseEnabled) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(calls))
    }
  }, [calls])

  const selectedLoad = useMemo(() => loads.find((item) => item.id === form.loadId), [loads, form.loadId])

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleLoadChange = (value) => {
    const matched = loads.find((item) => item.id === value)
    setForm((prev) => ({
      ...prev,
      loadId: value,
      driver: matched?.driver || prev.driver,
    }))
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.loadId.trim() || !form.driver.trim() || !form.scheduledAt.trim()) {
      setMessage('Please add Check Call ID, Load, Driver, and Scheduled time.')
      return
    }

    const payload = {
      id: form.id.trim(),
      loadId: form.loadId.trim(),
      driver: form.driver.trim(),
      type: form.type,
      scheduledAt: form.scheduledAt,
      status: form.status,
      notes: form.notes.trim(),
    }

    setSaving(true)
    setMessage('')

    try {
      if (firebaseEnabled) {
        const docRef = await addDoc(collection(db, 'checkCalls'), {
          ...payload,
          createdAt: serverTimestamp(),
        })
        setCalls((prev) => [{ firestoreId: docRef.id, ...payload }, ...prev])
      } else {
        setCalls((prev) => [{ localId: `check-call-${Date.now()}`, ...payload }, ...prev])
      }
      setForm({
        ...defaultForm,
        loadId: selectedLoad?.id || loads[0]?.id || '',
        driver: selectedLoad?.driver || loads[0]?.driver || '',
      })
      setMessage('Check call saved successfully.')
    } catch {
      setMessage('Could not save the check call. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (id) => {
    setDeletingId(id)
    setMessage('')
    try {
      if (firebaseEnabled) {
        await deleteDoc(doc(db, 'checkCalls', id))
        setCalls((prev) => prev.filter((item) => item.firestoreId !== id))
      } else {
        setCalls((prev) => prev.filter((item) => item.localId !== id))
      }
      setMessage('Check call removed.')
    } catch {
      setMessage('Could not remove the check call. Please try again.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Driver Check Calls</h1>
          <p className="muted">Schedule and track check calls for pickup, in-transit updates, delays, and delivery confirmations.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Check calls are saved to the Firestore checkCalls collection.'
            : 'Check calls are saved locally in this browser until Firebase is connected.'}
        </p>
      </div>

      <div className="card-grid top-space">
        <div className="card">
          <h3>Add Check Call</h3>
          <form className="form-grid top-space" onSubmit={handleAdd}>
            <div className="load-form-grid">
              <label><span>Check Call ID</span><input value={form.id} onChange={(e) => setField('id', e.target.value)} /></label>
              <label>
                <span>Load</span>
                <select value={form.loadId} onChange={(e) => handleLoadChange(e.target.value)}>
                  {loads.map((item) => <option key={item.firestoreId || item.id} value={item.id}>{item.id} — {item.pickup} to {item.delivery}</option>)}
                </select>
              </label>
              <label><span>Driver</span><input value={form.driver} onChange={(e) => setField('driver', e.target.value)} /></label>
              <label>
                <span>Type</span>
                <select value={form.type} onChange={(e) => setField('type', e.target.value)}>
                  {typeOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label><span>Scheduled</span><input type="datetime-local" value={form.scheduledAt} onChange={(e) => setField('scheduledAt', e.target.value)} /></label>
              <label>
                <span>Status</span>
                <select value={form.status} onChange={(e) => setField('status', e.target.value)}>
                  {statusOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="span-all"><span>Notes</span><input value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Required update details, ETA, delay notes, etc." /></label>
            </div>
            {message && <div className="muted">{message}</div>}
            <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Saving...' : 'Save Check Call'}</button>
          </form>
        </div>

        <div className="card">
          <h3>Selected Load Snapshot</h3>
          <div className="mini-grid top-space-sm">
            <div><span className="label">Load ID</span><strong>{selectedLoad?.id || '—'}</strong></div>
            <div><span className="label">Driver</span><strong>{selectedLoad?.driver || '—'}</strong></div>
            <div><span className="label">Pickup</span><strong>{selectedLoad?.pickup || '—'}</strong></div>
            <div><span className="label">Delivery</span><strong>{selectedLoad?.delivery || '—'}</strong></div>
            <div><span className="label">Status</span><strong>{selectedLoad?.status || '—'}</strong></div>
            <div><span className="label">Dispatcher</span><strong>{selectedLoad?.dispatcher || '—'}</strong></div>
          </div>
        </div>
      </div>

      <div className="table-card top-space">
        <table>
          <thead>
            <tr>
              <th>Check Call ID</th>
              <th>Load ID</th>
              <th>Driver</th>
              <th>Type</th>
              <th>Scheduled</th>
              <th>Status</th>
              <th>Notes</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8">Loading check calls...</td></tr>
            ) : calls.length ? calls.map((item) => (
              <CheckCallRow
                key={item.firestoreId || item.localId || item.id}
                item={item}
                onRemove={handleRemove}
                deleting={deletingId === (item.firestoreId || item.localId)}
              />
            )) : (
              <tr><td colSpan="8">No check calls saved yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  )
}
