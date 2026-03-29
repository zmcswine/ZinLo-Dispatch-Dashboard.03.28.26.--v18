import Layout from '../components/Layout'
import { brokerIntegrations } from '../data/dispatchData'

export default function IntegrationsPage() {
  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Broker Integrations</h1>
          <p className="muted">Prepare DAT and Truckstop connections for load imports, rate confirmation sync, and workflow automation.</p>
        </div>
      </div>

      <div className="card-grid two-col">
        {brokerIntegrations.map((item) => (
          <div className="card" key={item.id}>
            <div className="section-title-row">
              <h3>{item.name}</h3>
              <span className={`status ${item.status.toLowerCase().replace(/\s+/g, '-')}`}>{item.status}</span>
            </div>
            <p className="muted">Mode: {item.mode}</p>
            <p>{item.note}</p>
            <div className="form-grid top-space-sm">
              <label>
                <span>API Username</span>
                <input placeholder={`${item.name} username`} />
              </label>
              <label>
                <span>API Key / Password</span>
                <input placeholder={`${item.name} credential`} />
              </label>
              <button className="primary-btn" type="button">Save Connection</button>
            </div>
          </div>
        ))}
      </div>

      <div className="table-card top-space">
        <div className="section-title-row">
          <h3>Imported Load Queue</h3>
          <p className="muted no-margin">Starter UI included. Live broker sync requires your DAT and Truckstop credentials.</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th>External Load #</th>
              <th>Lane</th>
              <th>Rate</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>DAT</td>
              <td>DAT-887302</td>
              <td>Atlanta, GA → Dallas, TX</td>
              <td>$2,850</td>
              <td><span className="status ready">Ready</span></td>
            </tr>
            <tr>
              <td>Truckstop</td>
              <td>TS-590118</td>
              <td>Birmingham, AL → Houston, TX</td>
              <td>$3,250</td>
              <td><span className="status pending">Pending</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </Layout>
  )
}
