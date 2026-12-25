import { useCallback, useEffect, useState } from "react"
import axios from "axios"
import { FiCheck, FiClock, FiDatabase, FiTrash2 } from "react-icons/fi"

import { API_BASE, getApiErrorMessage } from "../api/client"
import { useAnalytics } from "../context/AnalyticsContext"

function DatasetManagement({ onDatasetChange }) {
  const { activeDataset } = useAnalytics()
  const activeId = activeDataset?.id

  const [datasets, setDatasets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actionId, setActionId] = useState(null)

  const fetchDatasets = useCallback(async () => {

    setLoading(true)
    setError("")

    try {
      const response = await axios.get(
        `${API_BASE}/datasets`
      )

      setDatasets(response.data.datasets ?? [])
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchDatasets, 0)
    return () => window.clearTimeout(timer)
  }, [fetchDatasets, activeId])

  async function handleSetActive(datasetId) {

    setActionId(datasetId)
    setError("")

    try {
      await axios.post(
        `${API_BASE}/datasets/set-active/${datasetId}`
      )

      await fetchDatasets()

      if (onDatasetChange) {
        await onDatasetChange()
      }
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setActionId(null)
    }
  }

  async function handleDelete(datasetId, filename) {

    if (
      !window.confirm(
        `Delete dataset "${filename}"? This cannot be undone.`
      )
    ) {
      return
    }

    setActionId(datasetId)
    setError("")

    try {
      await axios.delete(
        `${API_BASE}/datasets/${datasetId}`
      )

      await fetchDatasets()

      if (onDatasetChange) {
        await onDatasetChange()
      }
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setActionId(null)
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-[#101d2e]/90 p-6">
        <p className="text-sm text-slate-400">Loading dataset library...</p>
      </div>
    )
  }

  if (error && datasets.length === 0) {
    return (
      <div className="rounded-3xl border border-rose-400/20 bg-rose-400/5 p-6">
        <p className="text-sm text-rose-200">{error}</p>
        <button
          onClick={fetchDatasets}
          className="mt-4 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:border-cyan-300/50"
        >
          Retry
        </button>
      </div>
    )
  }

  if (datasets.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-[#101d2e]/90 p-6">
        <div className="flex items-center gap-3">
          <FiDatabase className="h-5 w-5 text-cyan-300" />
          <h2 className="text-xl font-bold tracking-tight text-white">Dataset library</h2>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          No datasets yet. Upload a CSV file above to get started.
        </p>
      </div>
    )
  }

  return (
    <section className="rounded-3xl border border-slate-800 bg-[#101d2e]/90 p-5 shadow-2xl shadow-black/10 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FiDatabase className="h-5 w-5 text-cyan-300" />
          <h2 className="text-xl font-bold tracking-tight text-white">Dataset library</h2>
        </div>
        <span className="text-xs font-semibold text-slate-500">{datasets.length} {datasets.length === 1 ? "file" : "files"}</span>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/5 px-4 py-3 text-sm text-rose-200">{error}</p>
      )}

      <div className="space-y-3">

        {datasets.map((dataset) => {

          const isBusy = actionId === dataset.id
          const uploadedAt = dataset.uploaded_at
            ? new Date(dataset.uploaded_at).toLocaleString()
            : "—"

          return (
            <div
              key={dataset.id}
              className={`flex flex-col gap-4 rounded-2xl border p-4 transition md:flex-row md:items-center md:justify-between ${dataset.is_active ? "border-cyan-300/40 bg-cyan-300/[0.06]" : "border-slate-800 bg-[#0a1524] hover:border-slate-700"}`}
            >

              <div>

                <div className="flex items-center gap-3">
                  <span className="truncate font-semibold text-white">
                    {dataset.filename}
                  </span>

                  {dataset.is_active && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-1 text-xs font-bold text-emerald-300">
                      <FiCheck className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>

                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                  <FiClock className="h-3.5 w-3.5" />
                  Uploaded: {uploadedAt}
                </p>

              </div>

              <div className="flex gap-2">

                {!dataset.is_active && (
                  <button
                    onClick={() =>
                      handleSetActive(dataset.id)
                    }
                    disabled={isBusy}
                    className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-300/20 disabled:opacity-50"
                  >
                    {isBusy ? "Updating..." : "Set Active"}
                  </button>
                )}

                <button
                  onClick={() =>
                    handleDelete(
                      dataset.id,
                      dataset.filename
                    )
                  }
                  disabled={isBusy}
                  className="flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/5 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-400/15 disabled:opacity-50"
                >
                  <FiTrash2 className="h-4 w-4" />
                  {isBusy ? "..." : "Delete"}
                </button>

              </div>

            </div>
          )
        })}

      </div>

    </section>
  )
}

export default DatasetManagement
