import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../AuthContext'
import { calculateLoadMetrics, formatCpm } from '../data/dispatchData'
import { subscribeToLoads } from '../liveData'

function normalize(value = '') {
  return String(value || '').trim().toLowerCase()
}

export default function DriverPage() {
  const { profile, user } = useAuth()
  const [loads, setLoads] = useState([])

  useEffect(() => {
    const unsub = subscribeToLoads((items) => setLoads(items), () => {})
    return () => unsub()
  }, [])

  const assignments = useMemo(() => {
    const keys = [normalize(profile?.name), normalize(profile?.email), normalize(user?.email)].filter(Boolean)
    const matches = loads.filter((item) => keys.includes(normalize(item.driver)))
    const source = matches.length ? matches : loads
    return source.map(calculateLoadMetrics)
  }, [loads, profile, user])

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Driver View</h1>
          <p className="muted">Assigned loads, schedule, and quick status visibility for drivers.</p>
        </div>
      </div>

      <div className="card-grid">
        <div className="card">
          <h3>Driver</h3>
          <p>{profile?.name || profile?.email || 'Assigned Driver'}</p>
        </div>
        <div className="card">
          <h3>Truck #</h3>
          <p>{profile?.truckNumber || 'T001'}</p>
        </div>
        <div className="card">
          <h3>Trailer</h3>
          <p>{profile?.trailerType || '40FT Flatbed'}</p>
        </div>
        <div className="card">
          <h3>Current Status</h3>
          <p>{profile?.driverStatus || 'Available'}</p>
        </div>
      </div>

      <div className="table-card top-space">
        <h3>Assigned Loads</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Load ID</th>
                <th>Pickup</th>
                <th>Delivery</th>
                <th>Status</th>
                <th>O-DH</th>
                <th>Loaded Miles</th>
                <th>All Miles</th>
                <th>D-DH</th>
                <th>CPM Loaded</th>
                <th>CPM Loaded + DH</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((item) => (
                <tr key={item.firestoreId || item.id}>
                  <td>{item.id}</td>
                  <td>{item.pickup}</td>
                  <td>{item.delivery}</td>
                  <td><span className={`status ${item.status.toLowerCase().replace(/\s+/g, '-')}`}>{item.status}</span></td>
                  <td>{item.odh}</td>
                  <td>{item.loadedMiles}</td>
                  <td>{item.allMiles}</td>
                  <td>{item.ddh}</td>
                  <td>{formatCpm(item.cpmLoaded)}</td>
                  <td>{formatCpm(item.cpmLoadedWithDh)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
