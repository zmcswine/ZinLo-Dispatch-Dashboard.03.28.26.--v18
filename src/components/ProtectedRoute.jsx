import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-card">
        <img src="/logo.png" alt="Zinfinite Logistics LLC logo" className="loading-logo" />
        <h2>Zinfinite Logistics Dispatch Board</h2>
        <p>Loading your dispatch workspace…</p>
        <div className="loading-bar"><span /></div>
      </div>
    </div>
  )
}

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (!profile) return <div className="center-screen">No role profile found for this user.</div>
  if (allowedRoles.length && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}
