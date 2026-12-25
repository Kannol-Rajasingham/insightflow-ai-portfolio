import { useState } from "react"
import axios from "axios"
import ReactMarkdown from "react-markdown"

import { API_BASE, getApiErrorMessage } from "../api/client"
import { useAnalytics } from "../context/AnalyticsContext"

function AiInsights({ insights }) {

  const { activeDataset, loading: contextLoading } = useAnalytics()

  const [question, setQuestion] = useState("")
  const [aiResponse, setAiResponse] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function askAi() {

    if (!question.trim()) return

    if (!activeDataset) {
      setError("Upload an active dataset before asking questions.")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await axios.post(
        `${API_BASE}/ask-ai`,
        { question: question.trim() }
      )

      setAiResponse(response.data.response)
    } catch (err) {
      setError(getApiErrorMessage(err))
      setAiResponse("")
    } finally {
      setLoading(false)
    }
  }

  if (contextLoading) {
    return (
      <div className="bg-gray-900 p-6 rounded-xl">
        <p className="text-gray-400">Loading...</p>
      </div>
    )
  }

  if (!activeDataset) {
    return (
      <div className="bg-gray-900 p-6 rounded-xl">
        <h2 className="text-xl font-semibold mb-4">
          AI Assistant
        </h2>
        <p className="text-gray-400">
          No active dataset. Upload a CSV on the Datasets page to use the AI assistant.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-gray-900 p-6 rounded-xl">

      <h2 className="text-xl font-semibold mb-2">
        AI Assistant
      </h2>

      <p className="text-sm text-gray-400 mb-4">
        Using active dataset: {activeDataset.filename}
      </p>

      <div className="space-y-3 mb-6">
        {insights.map((insight, index) => (
          <div
            key={index}
            className="bg-gray-800 p-3 rounded-lg"
          >
            {insight}
          </div>
        ))}
      </div>

      <form className="flex gap-3 mb-4" onSubmit={(event) => { event.preventDefault(); askAi() }}>
        <input
          type="text"
          aria-label="Business question"
          maxLength={500}
          placeholder="Ask business questions..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="flex-1 bg-gray-800 p-3 rounded-lg outline-none"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 px-4 rounded-lg"
        >
          {loading ? "Thinking..." : "Ask AI"}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-red-400 mb-4">{error}</p>
      )}

      {aiResponse && (
        <div className="bg-gray-800 p-5 rounded-lg leading-7">
          <div className="prose prose-invert max-w-none">
            <ReactMarkdown disallowedElements={["a", "img"]} unwrapDisallowed>{aiResponse}</ReactMarkdown>
          </div>
        </div>
      )}

    </div>
  )
}

export default AiInsights
