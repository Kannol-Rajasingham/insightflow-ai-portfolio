import { useEffect, useState } from "react"
import axios from "axios"
import Layout from "../components/Layout"
import { API_BASE, getApiErrorMessage } from "../api/client"

function PromotionInsights() {
  const [insights, setInsights] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`${API_BASE}/executive/promotion-insights`)
        setInsights(res.data)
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
      <h1 className="text-3xl font-bold mb-6">Promotion Insights</h1>
      {loading ? <p className="text-gray-400">Loading...</p> : error ? <p className="text-red-400">{error}</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gray-900 p-6 rounded-xl">
            <h3 className="text-xl font-semibold mb-2">Best Promotion</h3>
            <div>{insights.best_promotion?.scenario_name ?? "-"}</div>
            <div className="text-sm text-gray-400">Revenue Impact: {insights.best_promotion?.revenue_impact}</div>
          </div>
          <div className="bg-gray-900 p-6 rounded-xl">
            <h3 className="text-xl font-semibold mb-2">Worst Promotion</h3>
            <div>{insights.worst_promotion?.scenario_name ?? "-"}</div>
            <div className="text-sm text-gray-400">Revenue Impact: {insights.worst_promotion?.revenue_impact}</div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default PromotionInsights
