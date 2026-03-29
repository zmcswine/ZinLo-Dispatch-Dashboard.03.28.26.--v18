import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import { calculateLoadMetrics, formatCurrency, formatPercent, summarizeLoads } from '../data/dispatchData'
import { fetchLiveLoads } from '../liveData'
import { firebaseEnabled } from '../firebase'

export default function FinancePage() {
  const [loads, setLoads] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        const items = await fetchLiveLoads()
        if (active) setLoads(items)
      } catch {
        if (active) setMessage('Could not load Firestore financial data. Showing fallback data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [])

  const calculatedLoads = useMemo(() => loads.map(calculateLoadMetrics), [loads])
  const summary = useMemo(() => summarizeLoads(loads), [loads])
  const sampleLoad = calculatedLoads[0]

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Finance & Profit Dashboard</h1>
          <p className="muted">Invoice generation, rate confirmation review, EIA-based fuel estimating, profitability, and factoring readiness from live load data.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Finance KPIs are reading from the Firestore loads collection.'
            : 'Finance KPIs are reading from local browser loads until Firebase is connected.'}
        </p>
      </div>

      {message && <div className="card top-space-sm"><p className="muted no-margin">{message}</p></div>}

      <div className="card-grid top-space">
        <div className="card"><h3>Total Revenue</h3><p>{loading ? 'Loading...' : formatCurrency(summary.totalRate)}</p></div>
        <div className="card"><h3>Total Fuel Cost</h3><p>{loading ? 'Loading...' : formatCurrency(summary.totalFuelCost)}</p></div>
        <div className="card"><h3>Gross Profit</h3><p>{loading ? 'Loading...' : formatCurrency(summary.totalProfit)}</p></div>
        <div className="card"><h3>Avg Margin</h3><p>{loading ? 'Loading...' : formatPercent(summary.averageMargin)}</p></div>
      </div>

      <div className="card-grid top-space">
        <div className="card"><h3>Total Gallons</h3><p>{loading ? 'Loading...' : summary.totalGallons.toFixed(1)}</p></div>
        <div className="card"><h3>Avg Diesel Price</h3><p>{loading ? 'Loading...' : formatCurrency(summary.averageDieselPrice)}</p></div>
        <div className="card"><h3>Avg CPM Loaded</h3><p>{loading ? 'Loading...' : summary.averageCpmLoaded.toFixed(2)}</p></div>
        <div className="card"><h3>Avg CPM w/ DH</h3><p>{loading ? 'Loading...' : summary.averageCpmWithDh.toFixed(2)}</p></div>
      </div>

      <div className="card-grid two-col top-space">
        <div className="card">
          <h3>Invoice Generator</h3>
          {sampleLoad ? (
            <div className="invoice-sheet top-space-sm">
              <div className="section-title-row"><strong>Zinfinite Logistics LLC</strong><strong>Invoice #INV-{sampleLoad.id}</strong></div>
              <p className="muted">Bill to: {sampleLoad.broker || '—'}</p>
              <table className="simple-table">
                <tbody>
                  <tr><td>Load ID</td><td>{sampleLoad.id}</td></tr>
                  <tr><td>Lane</td><td>{sampleLoad.pickup} → {sampleLoad.delivery}</td></tr>
                  <tr><td>Linehaul</td><td>{formatCurrency(sampleLoad.rate)}</td></tr>
                  <tr><td>Estimated Fuel</td><td>{formatCurrency(sampleLoad.fuelCost)}</td></tr>
                  <tr><td>Terms</td><td>Net 30</td></tr>
                </tbody>
              </table>
              <div className="invoice-total">Amount Due: {formatCurrency(sampleLoad.rate)}</div>
              <button className="primary-btn top-space-sm">Generate Invoice PDF</button>
            </div>
          ) : <p className="muted top-space-sm">{loading ? 'Loading sample invoice...' : 'No loads available yet.'}</p>}
        </div>

        <div className="card">
          <h3>EIA Weekly Diesel Estimator</h3>
          {sampleLoad ? (
            <>
              <p className="muted">Nearest weekly regional price is selected from the pickup week and pickup state.</p>
              <div className="mini-grid top-space-sm">
                <div><span className="label">Pickup Week</span><strong>{sampleLoad.dieselWeeklyDate}</strong></div>
                <div><span className="label">Region</span><strong>{sampleLoad.pickupDieselRegion}</strong></div>
                <div><span className="label">Truck MPG</span><strong>{sampleLoad.truckMpg.toFixed(1)}</strong></div>
                <div><span className="label">Diesel</span><strong>{formatCurrency(sampleLoad.dieselPricePerGallon)}</strong></div>
                <div><span className="label">All Miles</span><strong>{sampleLoad.allMiles}</strong></div>
                <div><span className="label">Est. Gallons</span><strong>{sampleLoad.estimatedGallons.toFixed(1)}</strong></div>
              </div>
            </>
          ) : <p className="muted top-space-sm">{loading ? 'Loading fuel estimator...' : 'No loads available yet.'}</p>}
        </div>
      </div>

      <div className="table-card top-space">
        <div className="section-title-row">
          <h3>Profit by Load</h3>
          <p className="muted no-margin">Fuel uses weekly EIA regional diesel pricing matched to the pickup state.</p>
        </div>
        <div className="table-wrap top-space-sm">
          <table>
            <thead>
              <tr>
                <th>Load ID</th>
                <th>Broker</th>
                <th>Pickup Date</th>
                <th>Truck MPG</th>
                <th>Diesel $/Gal</th>
                <th>Gallons</th>
                <th>Fuel Cost</th>
                <th>Total Cost</th>
                <th>Profit</th>
                <th>Margin</th>
                <th>Factor Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="11">Loading financial loads...</td></tr>
              ) : calculatedLoads.length ? calculatedLoads.map((load) => (
                <tr key={load.firestoreId || load.localId || load.id}>
                  <td>{load.id}</td>
                  <td>{load.broker}</td>
                  <td>{load.pickupDate}</td>
                  <td>{load.truckMpg.toFixed(1)}</td>
                  <td>{formatCurrency(load.dieselPricePerGallon)}</td>
                  <td>{load.estimatedGallons.toFixed(1)}</td>
                  <td>{formatCurrency(load.fuelCost)}</td>
                  <td>{formatCurrency(load.totalCost)}</td>
                  <td>{formatCurrency(load.grossProfit)}</td>
                  <td>{formatPercent(load.marginPercent)}</td>
                  <td>{load.factorStatus || 'Draft'}</td>
                </tr>
              )) : (
                <tr><td colSpan="11">No loads saved yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
