import { useEffect, useState } from "react"
import axios from "axios"
import Layout from "../components/Layout"
import { API_BASE, getApiErrorMessage } from "../api/client"

function KpiCard({ title, value }) {
  return (
    <div className="bg-gray-900 p-6 rounded-xl">
      <div className="text-sm text-gray-400">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  )
}

function ExecutiveDashboard() {
  const [kpis, setKpis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`${API_BASE}/executive/kpis`)
        setKpis(res.data.kpis)
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <Layout><p className="text-gray-400">Loading...</p></Layout>

  if (error) return <Layout><p className="text-red-400">{error}</p></Layout>

  const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Executive Decision Center</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <KpiCard title="Historical Revenue" value={currency.format(kpis.revenue_opportunity)} />
        <KpiCard title="Estimated Forecast Revenue" value={kpis.forecasted_revenue == null ? "—" : currency.format(kpis.forecasted_revenue)} />
        <KpiCard title="Promotion Candidates" value={kpis.promotion_candidates?.length ?? 0} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-900 p-6 rounded-xl">
          <h3 className="text-xl font-semibold mb-3">Highest Forecast Demand</h3>
          <ul className="text-sm text-gray-300">
            {(kpis.fast_growing_products || []).map((p) => <li key={p}>{p}</li>)}
            {!kpis.fast_growing_products?.length && <li>Generate a forecast for the active dataset.</li>}
          </ul>
        </div>

        <div className="bg-gray-900 p-6 rounded-xl">
          <h3 className="text-xl font-semibold mb-3">Lowest Forecast Demand</h3>
          <ul className="text-sm text-gray-300">
            {(kpis.slow_moving_products || []).map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>

        <div className="bg-gray-900 p-6 rounded-xl">
          <h3 className="text-xl font-semibold mb-3">High Daily Demand Alerts</h3>
          <ul className="text-sm text-gray-300">
            {(kpis.stockout_risk || []).map((p) => <li key={p}>{p}</li>)}
            {!kpis.stockout_risk?.length && <li>No high daily demand alerts.</li>}
          </ul>
        </div>
      </div>
    </Layout>
  )
}

export default ExecutiveDashboard
