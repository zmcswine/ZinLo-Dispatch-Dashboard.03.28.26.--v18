import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseEnabled } from './firebase'

const AuthContext = createContext(null)

const demoUser = { uid: 'demo-admin', email: 'demo@zinfinite.local' }
const demoProfile = { name: 'Demo Admin', email: 'demo@zinfinite.local', role: 'admin' }

function deriveDisplayName(user) {
  if (user?.displayName?.trim()) return user.displayName.trim()
  if (user?.email) return user.email.split('@')[0]
  return 'New User'
}

async function ensureUserProfile(firebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid)
  const snap = await getDoc(ref)

  if (snap.exists()) {
    return snap.data()
  }

  const fallbackProfile = {
    name: deriveDisplayName(firebaseUser),
    email: firebaseUser.email || '',
    role: 'driver',
    truckNumber: '',
    trailerType: '',
    driverStatus: 'Available',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: firebaseUser.uid,
  }

  await setDoc(ref, fallbackProfile, { merge: true })
  return fallbackProfile
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseEnabled) {
      setUser(demoUser)
      setProfile(demoProfile)
      setLoading(false)
      return
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser)

        if (firebaseUser) {
          const ensuredProfile = await ensureUserProfile(firebaseUser)
          setProfile(ensuredProfile)
        } else {
          setProfile(null)
        }
      } catch (error) {
        console.error(error)
        setProfile(null)
      } finally {
        setLoading(false)
      }
    })

    return () => unsub()
  }, [])

  const logout = () => {
    if (!firebaseEnabled) {
      setUser(demoUser)
      setProfile(demoProfile)
      return Promise.resolve()
    }
    return signOut(auth)
  }

  const value = useMemo(() => ({ user, profile, loading, logout, firebaseEnabled }), [user, profile, loading])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
