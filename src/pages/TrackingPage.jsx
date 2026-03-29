import Layout from '../components/Layout'
import { baseLoads, calculateLoadMetrics, makeGoogleMapsEmbed } from '../data/dispatchData'

const trackedLoads = baseLoads.map(calculateLoadMetrics)

export default function TrackingPage() {
  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Live GPS Tracking</h1>
          <p className="muted">Dispatcher map view with current truck position, route progress, and stop-level visibility.</p>
        </div>
      </div>

      <div className="card-grid">
        {trackedLoads.map((load) => (
          <div className="card" key={load.id}>
            <div className="section-title-row">
              <div>
                <h3>Load {load.id}</h3>
                <p className="muted no-margin">{load.pickup} → {load.delivery}</p>
              </div>
              <span className={`status ${load.status.toLowerCase().replace(/\s+/g, '-')}`}>{load.status}</span>
            </div>
            <div className="map-frame-wrap top-space-sm">
              <iframe title={`Map ${load.id}`} src={makeGoogleMapsEmbed(load)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
            <div className="mini-grid top-space-sm">
              <div><span className="label">Driver</span><strong>{load.driver}</strong></div>
              <div><span className="label">Truck</span><strong>{load.truckNumber}</strong></div>
              <div><span className="label">Current</span><strong>{load.currentLocation}</strong></div>
              <div><span className="label">ETA</span><strong>{load.deliveryDate}</strong></div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  )
}
