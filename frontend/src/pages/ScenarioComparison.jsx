import { useEffect, useState } from "react"
import axios from "axios"
import { useLocation } from "react-router-dom"
import { Link } from "react-router-dom"
import Layout from "../components/Layout"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { API_BASE, getApiErrorMessage } from "../api/client"

function useQuery() {
  return new URLSearchParams(useLocation().search)
}

function ScenarioComparison() {
  const query = useQuery()
  const runA = query.get("run_a")
  const runB = query.get("run_b")
  const [aDetail, setADetail] = useState(null)
  const [bDetail, setBDetail] = useState(null)
  const [topChanged, setTopChanged] = useState([])
  const [productsMap, setProductsMap] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    async function load() {
      if (!runA || !runB) return
      setLoading(true)
      setError("")
      try {
        const [aRes, bRes, compRes] = await Promise.all([
          axios.get(`${API_BASE}/forecast/history/${runA}`),
          axios.get(`${API_BASE}/forecast/history/${runB}`),
          axios.get(`${API_BASE}/forecast/compare`, { params: { run_a: runA, run_b: runB } }),
        ])

        setADetail(aRes.data.run)
        setBDetail(bRes.data.run)
        setTopChanged(compRes.data.top_changed ?? [])
        const rows = [...(aRes.data.run?.results ?? []), ...(bRes.data.run?.results ?? [])]
        setProductsMap(Object.fromEntries(rows.filter((row) => row.product_name).map((row) => [row.product_id, row.product_name])))
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [runA, runB])

  if (!runA || !runB) {
    return (
      <Layout>
        <div className="rounded-3xl border border-slate-800 bg-[#101d2e]/90 p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">Planning workspace</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Compare forecast scenarios</h1>
          <p className="mt-3 max-w-xl text-slate-400">
            Select a baseline forecast and model a promotion scenario to see demand and revenue differences.
          </p>
          <Link
            to="/planning/builder"
            className="mt-6 inline-flex rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-[#07111f] hover:bg-cyan-200"
          >
            Open scenario builder
          </Link>
        </div>
      </Layout>
    )
  }

  const scenarioProducts = Array.isArray(bDetail?.promotion_summary)
    ? bDetail.promotion_summary
    : []
  const scenarioProductIds = new Set(
    scenarioProducts.map((promotion) => String(promotion.product_id))
  )
  const isScenarioProduct = (row) =>
    scenarioProductIds.size === 0 || scenarioProductIds.has(String(row.product_id))

  const formatTrendData = () => {
    const byDateA = {}
    const byDateB = {}

    const aResults = (aDetail?.results ?? []).filter(isScenarioProduct)
    for (const r of aResults) {
      const d = String(r.date).slice(0, 10)
      const v = Number(r.forecast_units || 0)
      byDateA[d] = (byDateA[d] || 0) + v
    }

    const bResults = (bDetail?.results ?? []).filter(isScenarioProduct)
    for (const r2 of bResults) {
      const d2 = String(r2.date).slice(0, 10)
      const v2 = Number(r2.forecast_units || 0)
      byDateB[d2] = (byDateB[d2] || 0) + v2
    }

    return [...new Set([...Object.keys(byDateA), ...Object.keys(byDateB)])]
      .sort()
      .map((date) => ({
        date,
        baseline: Number(byDateA[date] || 0),
        scenario: Number(byDateB[date] || 0),
      }))
  }

  const trendData = formatTrendData()
  const targetedBaselineUnits = trendData.reduce((sum, row) => sum + row.baseline, 0)
  const targetedScenarioUnits = trendData.reduce((sum, row) => sum + row.scenario, 0)
  const targetedDelta = targetedScenarioUnits - targetedBaselineUnits
  const targetedChange = targetedBaselineUnits
    ? (targetedDelta / targetedBaselineUnits) * 100
    : null
  const scenarioProductNames = scenarioProducts
    .map((promotion) => promotion.product_name || productsMap[promotion.product_id])
    .filter(Boolean)
  const scenarioLabel = scenarioProductNames.length > 0
    ? scenarioProductNames.join(", ")
    : "All products"
  const scopedTopChanged = topChanged.filter((item) => isScenarioProduct(item))
  const peakDate = (field) => trendData.reduce(
    (peak, row) => !peak || row[field] > peak[field] ? row : peak, null,
  )?.date ?? "—"
  const scopedTopProduct = scopedTopChanged[0]?.product_id

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Scenario Comparison</h1>

      {error && <p className="text-red-400">{error}</p>}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <>
          {aDetail && bDetail && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-900 p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-2">Baseline</h3>
                <div className="text-2xl font-bold">{targetedBaselineUnits.toLocaleString()}</div>
                <div className="text-sm text-gray-400">{scenarioLabel} · forecast units</div>
                <div className="mt-3">Peak Day: {peakDate("baseline")}</div>
                <div>Product: {scenarioLabel}</div>
              </div>

              <div className="bg-gray-800 p-6 rounded-xl flex flex-col justify-center items-center text-center">
                <h3 className="text-lg font-semibold mb-2">Delta</h3>
                {(() => {
                  return (
                    <div>
                      <div className="text-2xl font-bold">{targetedDelta.toLocaleString()}</div>
                      <div className="text-sm text-gray-400">Change Units</div>
                      <div className={`text-2xl font-bold mt-2 ${targetedChange >= 0 ? "text-green-400" : "text-red-400"}`}>{targetedChange === null ? "—" : `${targetedChange.toFixed(2)}%`}</div>
                      <div className="text-sm text-gray-400">Change %</div>
                      <div className="mt-2 text-xs text-slate-500">Model estimate based on the selected products</div>
                    </div>
                  )
                })()}
              </div>

              <div className="bg-gray-900 p-6 rounded-xl">
                <h3 className="text-xl font-semibold mb-2">Scenario</h3>
                <div className="text-2xl font-bold">{targetedScenarioUnits.toLocaleString()}</div>
                <div className="text-sm text-gray-400">{scenarioLabel} · forecast units</div>
                <div className="mt-3">Peak Day: {peakDate("scenario")}</div>
                <div>Product: {scopedTopProduct ? (productsMap[scopedTopProduct] ?? scenarioLabel) : scenarioLabel}</div>
              </div>
            </div>
          )}

          {!error && aDetail && bDetail && <div className="mt-6">
            <div className="bg-gray-900 p-6 rounded-xl">
              <h3 className="text-xl font-semibold mb-1">Daily Demand Comparison</h3>
              <p className="mb-4 text-sm text-slate-400">Products included: {scenarioLabel}</p>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                    <XAxis dataKey="date" tickFormatter={(date) => date.slice(5)} />
                    <YAxis allowDecimals={false} />
                    <Tooltip labelFormatter={(date) => `Date: ${date}`} />
                    <Legend />
                    <Line type="monotone" dataKey="baseline" name="Baseline units" stroke="#67e8f9" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="scenario" name="Scenario units" stroke="#34d399" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-6 bg-gray-900 p-6 rounded-xl">
              <h3 className="text-xl font-semibold mb-3">Top Changed Products</h3>
              <ul>
                {scopedTopChanged
                  .map((t) => ({ product_id: t.product_id, change_pct: t.change_pct, a: Number(t.a || 0), b: Number(t.b || 0) }))
                  .filter((t) => t.a !== t.b)
                  .slice(0, 10)
                  .map((t) => (
                    <li key={t.product_id} className="mb-2">
                      <strong>{productsMap[t.product_id] ?? t.product_id}</strong> — Change: {t.change_pct === null ? "No baseline units" : `${t.change_pct.toFixed(2)}%`} (from {t.a} to {t.b})
                    </li>
                  ))}
              </ul>
            </div>
          </div>}
        </>
      )}
    </Layout>
  )
}

export default ScenarioComparison
