import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import Layout from '../components/Layout'
import { db, storage, firebaseEnabled } from '../firebase'
import { baseLoads } from '../data/dispatchData'

const documentTypes = ['BOL', 'POD', 'Rate Confirmation', 'Invoice Backup']
const LOCAL_STORAGE_KEY = 'zinfiniteDocumentMetadata'

function loadLocalDocuments() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

async function fetchFirestoreDocuments() {
  const snap = await getDocs(query(collection(db, 'documents'), orderBy('uploadedAt', 'desc')))
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
}

async function fetchFirestoreLoads() {
  const snap = await getDocs(query(collection(db, 'loads'), orderBy('createdAt', 'desc')))
  return snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
}

function formatDate(value) {
  if (!value) return '—'
  try {
    if (typeof value === 'string') return value
    if (value?.toDate) return value.toDate().toLocaleString()
  } catch {
    return '—'
  }
  return '—'
}

export default function DocumentsPage() {
  const [loads, setLoads] = useState(baseLoads)
  const [documents, setDocuments] = useState([])
  const [loadId, setLoadId] = useState(baseLoads[0]?.id || '')
  const [docType, setDocType] = useState(documentTypes[0])
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadPageData() {
      try {
        if (firebaseEnabled) {
          const [firestoreLoads, firestoreDocs] = await Promise.all([
            fetchFirestoreLoads(),
            fetchFirestoreDocuments(),
          ])
          if (!active) return
          const safeLoads = firestoreLoads.length ? firestoreLoads : baseLoads
          setLoads(safeLoads)
          setDocuments(firestoreDocs)
          setLoadId((prev) => prev || safeLoads[0]?.id || '')
        } else {
          if (!active) return
          setLoads(baseLoads)
          setDocuments(loadLocalDocuments())
          setLoadId((prev) => prev || baseLoads[0]?.id || '')
        }
      } catch (err) {
        console.error(err)
        if (!active) return
        setLoads(baseLoads)
        setDocuments(loadLocalDocuments())
        setMessage('Could not load Firestore documents. Showing local data instead.')
      } finally {
        if (active) setLoadingDocs(false)
      }
    }

    loadPageData()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!firebaseEnabled) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(documents))
    }
  }, [documents])

  const selectedLoad = useMemo(() => loads.find((item) => item.id === loadId), [loads, loadId])
  const filteredDocuments = useMemo(() => documents.filter((item) => item.loadId === loadId), [documents, loadId])

  async function handleUpload(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!file) {
      setError('Choose a file before uploading.')
      return
    }
    if (!loadId) {
      setError('Choose a load before uploading.')
      return
    }

    if (!firebaseEnabled) {
      const localDoc = {
        id: `local-doc-${Date.now()}`,
        loadId,
        type: docType,
        fileName: file.name,
        storagePath: `documents/${loadId}/${docType.toLowerCase().replace(/\s+/g, '-')}/${file.name}`,
        downloadURL: '',
        uploadedBy: 'demo-mode',
        uploadedAt: new Date().toISOString(),
      }
      setDocuments((prev) => [localDoc, ...prev])
      setMessage(`Saved ${docType} metadata for Load ${loadId} in demo mode.`)
      setFile(null)
      event.target.reset()
      return
    }

    try {
      setUploading(true)
      const safeName = file.name.replace(/\s+/g, '_')
      const folder = docType.toLowerCase().replace(/\s+/g, '-')
      const path = `documents/${loadId}/${folder}/${Date.now()}-${safeName}`
      const fileRef = ref(storage, path)

      await uploadBytes(fileRef, file)
      const downloadURL = await getDownloadURL(fileRef)

      const metadata = {
        loadId,
        type: docType,
        fileName: file.name,
        storagePath: path,
        downloadURL,
        uploadedBy: 'authenticated-user',
        uploadedAt: serverTimestamp(),
      }

      const docRef = await addDoc(collection(db, 'documents'), metadata)

      setDocuments((prev) => [
        {
          id: docRef.id,
          ...metadata,
          uploadedAt: new Date().toISOString(),
        },
        ...prev,
      ])

      setMessage(`Uploaded ${docType} for Load ${loadId}.`)
      setFile(null)
      event.target.reset()
    } catch (err) {
      console.error(err)
      setError('Upload failed. Confirm Firebase Storage and Firestore are enabled and your rules allow authenticated uploads.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>BOL / POD Documents</h1>
          <p className="muted">Upload signed paperwork, proof of delivery, rate confirmations, and invoice backup with Firebase Storage + Firestore metadata.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firebase mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Files upload to Firebase Storage and metadata is saved in the Firestore documents collection.'
            : 'In demo mode, only local document metadata is saved in this browser.'}
        </p>
      </div>

      <div className="card-grid two-col top-space">
        <div className="card">
          <h3>Upload Document</h3>
          <form className="form-grid top-space-sm" onSubmit={handleUpload}>
            <label>
              <span>Load</span>
              <select value={loadId} onChange={(e) => setLoadId(e.target.value)}>
                {loads.map((item) => <option key={item.firestoreId || item.id} value={item.id}>{item.id} — {item.pickup} to {item.delivery}</option>)}
              </select>
            </label>
            <label>
              <span>Document Type</span>
              <select value={docType} onChange={(e) => setDocType(e.target.value)}>
                {documentTypes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span>Choose File</span>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
            <button className="primary-btn" type="submit" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload File'}</button>
            {message && <p className="success-msg">{message}</p>}
            {error && <p className="error">{error}</p>}
          </form>
        </div>

        <div className="card">
          <h3>Selected Load Snapshot</h3>
          <div className="mini-grid top-space-sm">
            <div><span className="label">Load ID</span><strong>{selectedLoad?.id || '—'}</strong></div>
            <div><span className="label">Broker</span><strong>{selectedLoad?.broker || '—'}</strong></div>
            <div><span className="label">Pickup</span><strong>{selectedLoad?.pickup || '—'}</strong></div>
            <div><span className="label">Delivery</span><strong>{selectedLoad?.delivery || '—'}</strong></div>
            <div><span className="label">Driver</span><strong>{selectedLoad?.driver || '—'}</strong></div>
            <div><span className="label">Status</span><strong>{selectedLoad?.status || '—'}</strong></div>
          </div>
        </div>
      </div>

      <div className="table-card top-space">
        <div className="section-title-row">
          <h3>Uploaded Documents</h3>
          <p className="muted no-margin">Documents shown for the selected load.</p>
        </div>
        <div className="table-wrap top-space-sm">
          <table>
            <thead>
              <tr>
                <th>Load ID</th>
                <th>Type</th>
                <th>File Name</th>
                <th>Storage Path</th>
                <th>Uploaded</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {loadingDocs ? (
                <tr><td colSpan="6">Loading documents...</td></tr>
              ) : filteredDocuments.length ? filteredDocuments.map((item) => (
                <tr key={item.id}>
                  <td>{item.loadId}</td>
                  <td>{item.type}</td>
                  <td>{item.fileName}</td>
                  <td>{item.storagePath}</td>
                  <td>{formatDate(item.uploadedAt)}</td>
                  <td>{item.downloadURL ? <a href={item.downloadURL} target="_blank" rel="noreferrer">Open</a> : 'Saved'}</td>
                </tr>
              )) : (
                <tr><td colSpan="6">No documents uploaded for this load yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
