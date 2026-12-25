import { useEffect, useState } from "react"
import axios from "axios"
import Layout from "../components/Layout"
import { API_BASE, getApiErrorMessage } from "../api/client"

function InventoryRecommendations() {
  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`${API_BASE}/executive/recommendations`)
        setRecs(res.data.recommendations ?? [])
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function generate() {
    setGenerating(true)
    setError("")
    try {
      await axios.post(`${API_BASE}/executive/recommendations/generate`)
      const { data } = await axios.get(`${API_BASE}/executive/recommendations`)
      setRecs(data.recommendations ?? [])
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Inventory Recommendations</h1>
      <p className="mb-4 text-gray-400">Review demand signals from the latest forecast for the active dataset.</p>
      <button onClick={generate} disabled={generating || loading} className="mb-4 rounded-lg bg-cyan-700 px-4 py-2 disabled:opacity-60">
        {generating ? "Generating…" : "Generate Recommendations"}
      </button>
      {error && <p role="alert" className="mb-4 text-red-400">{error}</p>}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : recs.length === 0 ? (
        <p className="text-gray-400">Generate a forecast to get inventory recommendations.</p>
      ) : (
        <div className="space-y-4">
          {recs.map((r) => (
            <div key={r.id} className="bg-gray-900 p-4 rounded">
              <div className="text-sm text-gray-400">Generated: {new Date(r.generated_at).toLocaleString()}</div>
              <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <h4 className="font-semibold">High Forecast Demand</h4>
                  <ul>{(r.recommendations.reorder_immediately || []).map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold">Moderate Forecast Demand</h4>
                  <ul>{(r.recommendations.reorder_soon || []).map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold">Low Forecast Demand</h4>
                  <ul>{(r.recommendations.inventory_reduction_candidate || []).map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  )
}

export default InventoryRecommendations
