import { useEffect, useState } from "react"
import axios from "axios"
import { Link, useNavigate } from "react-router-dom"

import Layout from "../components/Layout"
import PromotionPlanner from "../components/forecasting/PromotionPlanner"
import { API_BASE, getApiErrorMessage } from "../api/client"
import { useAnalytics } from "../context/AnalyticsContext"

function ScenarioBuilder() {
  const [products, setProducts] = useState([])
  const [promotions, setPromotions] = useState([])
  const [runs, setRuns] = useState([])
  const [scenarioName, setScenarioName] = useState("")
  const [selectedRun, setSelectedRun] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [savedScenarios, setSavedScenarios] = useState([])

  const navigate = useNavigate()
  const { activeDataset, loading: datasetLoading } = useAnalytics()
  const datasetId = activeDataset?.id

  useEffect(() => {
    if (datasetLoading) return
    let cancelled = false
    async function load() {
      try {
        const [sRes, pRes, rRes] = await Promise.all([
          axios.get(`${API_BASE}/forecast/scenarios`),
          datasetId ? axios.get(`${API_BASE}/datasets/active/products`) : null,
          datasetId ? axios.get(`${API_BASE}/forecast/history`, { params: { dataset_id: datasetId } }) : null,
        ])
        if (cancelled) return
        const baselineRuns = rRes?.data.runs ?? []
        setProducts(pRes?.data.products ?? [])
        setRuns(baselineRuns)
        setSavedScenarios(sRes.data.scenarios ?? [])
        setSelectedRun(baselineRuns[0]?.id ?? "")
        setPromotions([])
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err))
      }
    }
    load()
    return () => { cancelled = true }
  }, [datasetId, datasetLoading])

  const runSavedScenario = async (id) => {
    setLoading(true)
    setError("")
    try {
      const res = await axios.post(`${API_BASE}/forecast/scenario/${id}/run`)
      const data = res.data
      const scenarioForecastRunId = data.scenario_forecast_run_id
      const scenarioObj = savedScenarios.find((s) => s.id === id)
      const baselineRun = scenarioObj?.forecast_run_id ?? selectedRun
      navigate(`/planning/comparison?run_a=${baselineRun}&run_b=${scenarioForecastRunId}`)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const deleteSavedScenario = async (id) => {
    if (!confirm("Delete this scenario?")) return
    setLoading(true)
    setError("")
    try {
      await axios.delete(`${API_BASE}/forecast/scenarios/${id}`)
      setSavedScenarios((scenarios) => scenarios.filter((scenario) => scenario.id !== id))
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const saveAndRun = async () => {
    if (!scenarioName.trim()) {
      setError("Please provide a scenario name.")
      return
    }

    if (!selectedRun) {
      setError("Select a baseline forecast run.")
      return
    }

    setLoading(true)
    setError("")

    try {
      const formData = new FormData()
      formData.append("scenario_name", scenarioName)
      formData.append("forecast_run_id", selectedRun)
      formData.append("promotion_configuration", JSON.stringify(promotions))

      const res = await axios.post(`${API_BASE}/forecast/scenario`, formData)
      const data = res.data

      const scenarioForecastRunId = data.scenario_forecast_run_id

      // navigate to comparison view
      navigate(`/planning/comparison?run_a=${selectedRun}&run_b=${scenarioForecastRunId}`)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Scenario Builder</h1>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="bg-gray-900 p-6 rounded-xl mb-6">
        <label htmlFor="scenario-name" className="block mb-2">Scenario Name</label>
        <input
          id="scenario-name"
          maxLength={100}
          value={scenarioName}
          onChange={(e) => setScenarioName(e.target.value)}
          className="w-full bg-gray-800 p-2 rounded mb-4"
          placeholder="e.g., Holiday Promo - 10% off"
        />

        <label htmlFor="baseline-run" className="block mb-2">Baseline Forecast Run</label>
        <select
          id="baseline-run"
          value={selectedRun}
          onChange={(e) => setSelectedRun(e.target.value)}
          className="w-full bg-gray-800 p-2 rounded"
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>
              {new Date(r.generated_at).toLocaleString()} · {r.forecast_horizon} days
            </option>
          ))}
        </select>

        {runs.length === 0 && (
          <p className="mt-3 text-sm text-amber-300">
            Generate a forecast first, then return here to model a promotion scenario.
          </p>
        )}
      </div>

      <PromotionPlanner products={products} promotions={promotions} setPromotions={setPromotions} />

      {savedScenarios.length > 0 && (
        <div className="mt-6 bg-gray-900 p-6 rounded-xl">
          <h2 className="text-xl font-semibold mb-3">Saved Scenarios</h2>
          <ul className="space-y-2 text-sm text-gray-300">
            {savedScenarios.map((scenario) => (
              <li key={scenario.id} className="flex justify-between items-center">
                <div>
                  <div className="font-medium">{scenario.scenario_name}</div>
                  <div className="text-xs text-gray-400">{new Date(scenario.created_at).toLocaleString()}</div>
                </div>

                <div className="space-x-2">
                  {scenario.scenario_forecast_run_id && (
                    <Link className="text-sm text-cyan-300" to={`/planning/comparison?run_a=${scenario.forecast_run_id}&run_b=${scenario.scenario_forecast_run_id}`}>
                      View comparison
                    </Link>
                  )}
                  <button
                    onClick={() => runSavedScenario(scenario.id)}
                    className="bg-green-600 hover:bg-green-500 px-3 py-1 rounded text-white text-sm"
                    disabled={loading}
                  >
                    Run
                  </button>
                  <button
                    onClick={() => deleteSavedScenario(scenario.id)}
                    className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded text-white text-sm"
                    disabled={loading}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6">
        <button
          onClick={saveAndRun}
          disabled={loading || runs.length === 0}
          className="bg-blue-600 disabled:opacity-50 px-6 py-3 rounded-lg font-semibold"
        >
          {loading ? "Running Scenario..." : "Save & Run Scenario"}
        </button>
      </div>
    </Layout>
  )
}

export default ScenarioBuilder
