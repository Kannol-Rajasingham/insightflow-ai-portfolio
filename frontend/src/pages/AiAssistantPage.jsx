import { useContext } from "react"

import Layout from "../components/Layout"
import AiInsights from "../components/AiInsights"
import { AnalyticsContext } from "../context/AnalyticsContext"

function AiAssistantPage() {

  const { analytics } = useContext(AnalyticsContext)

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">
        AI Business Assistant
      </h1>
      <AiInsights insights={analytics.insights} />
    </Layout>
  )
}

export default AiAssistantPage
