import { useEffect, useState } from "react"
import axios from "axios"

import Layout from "../components/Layout"
import { API_BASE, getApiErrorMessage } from "../api/client"

function ForecastHistory() {
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError("")
      try {
        const res = await axios.get(`${API_BASE}/forecast/history`)
        setRuns(res.data.runs ?? [])
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Forecast History</h1>

      {error && <p className="text-red-400">{error}</p>}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : !error && runs.length === 0 ? (
        <p className="text-gray-400">Generate a forecast to see it here.</p>
      ) : !error && (
        <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-2 py-2">Date</th>
                <th className="px-2 py-2">Dataset</th>
                <th className="px-2 py-2">Horizon</th>
                <th className="px-2 py-2">Total Units</th>
                <th className="px-2 py-2">Peak Day</th>
                <th className="px-2 py-2">Top Product</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id} className="border-t border-gray-800">
                  <td className="px-2 py-3">{new Date(run.generated_at).toLocaleString()}</td>
                  <td className="px-2 py-3">{run.dataset_name ?? "Previous dataset"}</td>
                  <td className="px-2 py-3">{run.forecast_horizon} days</td>
                  <td className="px-2 py-3">{run.total_forecast_units}</td>
                  <td className="px-2 py-3">{run.peak_day?.slice(0, 10) ?? "-"}</td>
                  <td className="px-2 py-3">{run.top_product?.product_name ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  )
}

export default ForecastHistory
