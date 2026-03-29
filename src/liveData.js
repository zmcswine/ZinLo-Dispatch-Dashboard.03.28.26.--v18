import { collection, getDocs, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db, firebaseEnabled } from './firebase'
import { baseLoads } from './data/dispatchData'

const LOCAL_LOADS_KEY = 'zinfiniteDispatchLoads'

export function loadLocalLoads() {
  try {
    const raw = localStorage.getItem(LOCAL_LOADS_KEY)
    return raw ? JSON.parse(raw) : baseLoads
  } catch {
    return baseLoads
  }
}

export function subscribeToLoads(onData, onError) {
  if (!firebaseEnabled) {
    onData(loadLocalLoads())
    return () => {}
  }

  const loadsQuery = query(collection(db, 'loads'), orderBy('createdAt', 'desc'))
  return onSnapshot(
    loadsQuery,
    (snap) => {
      const rows = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
      onData(rows.length ? rows : baseLoads)
    },
    (error) => {
      console.error(error)
      if (onError) onError(error)
    },
  )
}


export async function fetchLiveLoads() {
  if (!firebaseEnabled) {
    return loadLocalLoads()
  }

  const loadsQuery = query(collection(db, 'loads'), orderBy('createdAt', 'desc'))
  const snap = await getDocs(loadsQuery)
  const rows = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
  return rows.length ? rows : baseLoads
}
