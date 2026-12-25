import { useState, useContext } from "react"
import axios from "axios"

import { API_BASE, getApiErrorMessage } from "../api/client"
import { AnalyticsContext } from "../context/AnalyticsContext"
import { FiArrowUpCircle, FiCheckCircle, FiFileText } from "react-icons/fi"

function UploadSection() {

  const [fileName, setFileName] = useState("")
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadStatus, setUploadStatus] = useState("")
  const [uploading, setUploading] = useState(false)

  const {
    setAnalytics,
    setActiveDataset,
  } = useContext(AnalyticsContext)

  function handleFileChange(event) {

    const file = event.target.files[0]

    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        setFileName("")
        setSelectedFile(null)
        setUploadStatus("CSV files must be 50 MiB or smaller.")
        event.target.value = ""
        return
      }
      setFileName(file.name)
      setSelectedFile(file)
      setUploadStatus("")
    }
  }

  async function handleUpload() {

    if (!selectedFile) {
      setUploadStatus("Please select a file first.")
      return
    }

    const formData = new FormData()
    formData.append("file", selectedFile)

    setUploading(true)
    setUploadStatus("")

    try {
      const response = await axios.post(
        `${API_BASE}/datasets/upload`,
        formData
      )

      setUploadStatus(response.data.message)
      setAnalytics(response.data.analytics)
      setActiveDataset(response.data.dataset)

    } catch (error) {
      setUploadStatus(getApiErrorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-800 bg-[#101d2e]/90 shadow-2xl shadow-black/10">
      <div className="flex flex-col gap-2 border-b border-slate-800 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">Data workspace</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">Bring your sales data</h2>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <label className="group flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-600 bg-[#0a1524] px-6 py-10 text-center transition hover:border-cyan-300/70 hover:bg-cyan-300/[0.04]">
          <FiArrowUpCircle className="mb-4 h-10 w-10 text-cyan-300 transition group-hover:-translate-y-1" />
          <p className="text-base font-semibold text-white">Choose a CSV sales file</p>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
            CSV files up to 50 MiB. Your upload becomes the active dataset.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-bold text-[#07111f] shadow-lg shadow-cyan-300/10">
            <FiFileText className="h-4 w-4" />
            Browse files
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {fileName ? (
              <p className="flex items-center gap-2 truncate text-sm font-semibold text-emerald-300">
                <FiCheckCircle className="h-4 w-4 shrink-0" />
                {fileName}
              </p>
            ) : (
              <p className="text-sm text-slate-500">No file selected</p>
            )}
          </div>
          <button
            onClick={handleUpload}
            disabled={uploading || !selectedFile}
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload File"}
          </button>
        </div>

        {uploadStatus && (
          <p role="status" className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-sm text-cyan-200">
            {uploadStatus}
          </p>
        )}
      </div>
    </section>
  )
}

export default UploadSection
