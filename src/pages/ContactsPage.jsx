import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import Layout from '../components/Layout'
import { db, firebaseEnabled } from '../firebase'

const STORAGE_KEY = 'zinfinitePreferredContacts'

const defaultContacts = {
  brokers: [
    { id: 'b1', company: 'TQL', contact: 'Lindsey Crosier', phone: '(800) 580-3101', email: 'ops@tql.com', notes: 'Fast updates and weekend coverage', type: 'broker' },
  ],
  shippers: [
    { id: 's1', company: 'ADR Transportation Partner', contact: 'Shipping Desk', phone: '(702) 934-3323', email: 'dispatch@example.com', notes: 'Primary shipper contact', type: 'shipper' },
  ],
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : defaultContacts
  } catch {
    return defaultContacts
  }
}

async function fetchFirestoreContacts() {
  const snap = await getDocs(query(collection(db, 'preferredContacts'), orderBy('createdAt', 'desc')))
  const grouped = { brokers: [], shippers: [] }

  snap.forEach((docSnap) => {
    const data = { id: docSnap.id, ...docSnap.data() }
    const bucket = data.type === 'shipper' ? 'shippers' : 'brokers'
    grouped[bucket].push(data)
  })

  return grouped
}

function ContactCard({ item, onRemove, deleting }) {
  return (
    <div className="contact-card">
      <div className="contact-card-top">
        <div>
          <h3>{item.company}</h3>
          <p className="muted">{item.contact || 'No contact name added'}</p>
        </div>
        <button className="ghost-btn compact" onClick={() => onRemove(item.id)} disabled={deleting}>
          {deleting ? 'Removing...' : 'Remove'}
        </button>
      </div>
      <div className="contact-grid">
        <div><span className="label">Phone</span><strong>{item.phone || '—'}</strong></div>
        <div><span className="label">Email</span><strong>{item.email || '—'}</strong></div>
      </div>
      <div className="top-space">
        <span className="label">Notes</span>
        <p className="muted">{item.notes || 'No notes added yet.'}</p>
      </div>
    </div>
  )
}

export default function ContactsPage() {
  const [tab, setTab] = useState('brokers')
  const [message, setMessage] = useState('')
  const [contacts, setContacts] = useState(defaultContacts)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [form, setForm] = useState({ company: '', contact: '', phone: '', email: '', notes: '' })

  useEffect(() => {
    let active = true

    async function loadContacts() {
      try {
        if (firebaseEnabled) {
          const grouped = await fetchFirestoreContacts()
          if (active) setContacts(grouped)
        } else {
          if (active) setContacts(loadSaved())
        }
      } catch {
        if (active) {
          setContacts(loadSaved())
          setMessage('Could not load Firestore contacts. Showing local data instead.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadContacts()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!firebaseEnabled) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts))
    }
  }, [contacts])

  const activeList = useMemo(() => contacts[tab] || [], [contacts, tab])

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.company.trim()) {
      setMessage('Please add at least a company name.')
      return
    }

    const entryType = tab === 'brokers' ? 'broker' : 'shipper'
    const newItem = {
      company: form.company.trim(),
      contact: form.contact.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      notes: form.notes.trim(),
      type: entryType,
    }

    setSaving(true)
    setMessage('')

    try {
      if (firebaseEnabled) {
        const docRef = await addDoc(collection(db, 'preferredContacts'), {
          ...newItem,
          createdAt: serverTimestamp(),
        })
        setContacts((prev) => ({
          ...prev,
          [tab]: [{ id: docRef.id, ...newItem }, ...prev[tab]],
        }))
      } else {
        setContacts((prev) => ({
          ...prev,
          [tab]: [{ id: `${tab}-${Date.now()}`, ...newItem }, ...prev[tab]],
        }))
      }

      setForm({ company: '', contact: '', phone: '', email: '', notes: '' })
      setMessage(`Added to preferred ${entryType} list.`)
    } catch {
      setMessage('Could not save the contact. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (id) => {
    setDeletingId(id)
    setMessage('')
    try {
      if (firebaseEnabled) {
        await deleteDoc(doc(db, 'preferredContacts', id))
      }
      setContacts((prev) => ({
        ...prev,
        [tab]: prev[tab].filter((item) => item.id !== id),
      }))
      setMessage(`Removed from preferred ${tab === 'brokers' ? 'broker' : 'shipper'} list.`)
    } catch {
      setMessage('Could not remove the contact. Please try again.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Preferred Contacts</h1>
          <p className="muted">Maintain your preferred broker and shipper contacts in one place.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Preferred contacts are saved to the Firestore preferredContacts collection.'
            : 'Preferred contacts are saved locally in this browser until Firebase is connected.'}
        </p>
      </div>

      <div className="contact-switcher top-space">
        <button className={tab === 'brokers' ? 'primary-btn' : 'ghost-btn'} onClick={() => setTab('brokers')}>Preferred Brokers</button>
        <button className={tab === 'shippers' ? 'primary-btn' : 'ghost-btn'} onClick={() => setTab('shippers')}>Preferred Shippers</button>
      </div>

      <div className="card-grid top-space">
        <div className="card">
          <h3>Add {tab === 'brokers' ? 'Broker' : 'Shipper'} Contact</h3>
          <form className="form-grid top-space" onSubmit={handleAdd}>
            <label><span>Company</span><input value={form.company} onChange={(e) => setField('company', e.target.value)} placeholder="Company name" /></label>
            <label><span>Contact Name</span><input value={form.contact} onChange={(e) => setField('contact', e.target.value)} placeholder="Main contact" /></label>
            <label><span>Phone</span><input value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="Phone number" /></label>
            <label><span>Email</span><input value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="Email address" /></label>
            <label><span>Notes</span><input value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Preferred lanes, timing, notes" /></label>
            {message && <div className="muted">{message}</div>}
            <button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Saving...' : 'Add to Preferred List'}</button>
          </form>
        </div>

        <div className="card">
          <h3>{tab === 'brokers' ? 'Preferred Broker List' : 'Preferred Shipper List'}</h3>
          <p className="muted">Add or remove companies easily as your network changes.</p>
          <div className="contacts-list top-space">
            {loading ? <p className="muted">Loading contacts...</p> : activeList.length ? activeList.map((item) => (
              <ContactCard key={item.id} item={item} onRemove={handleRemove} deleting={deletingId === item.id} />
            )) : <p className="muted">No contacts in this list yet.</p>}
          </div>
        </div>
      </div>
    </Layout>
  )
}
