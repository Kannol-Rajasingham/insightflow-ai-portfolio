function InsightCard({ title, children }) {
  return (
    <div className="bg-gray-900 p-4 rounded-lg flex flex-col items-center text-center">
      <div className="text-sm text-gray-400">{title}</div>
      <div className="mt-2 text-lg font-semibold">{children}</div>
    </div>
  )
}

function ExecutiveInsights({ analytics }) {

  const topProduct = (analytics.topProducts && analytics.topProducts[0]) || null

  // best category
  const bestCategory = analytics.topCategory || "—"

  // demand alert: find product with largest forecast change (if available)
  let demandAlert = null
  if (analytics.topProducts && analytics.topProducts.length > 0) {
    const withChange = analytics.topProducts.filter(p => p.forecast_change_pct || p.forecast_change || p.change_pct || p.change)
    if (withChange.length > 0) {
      withChange.sort((a, b) => {
        const aVal = Number(a.forecast_change_pct ?? a.forecast_change ?? a.change_pct ?? a.change ?? 0)
        const bVal = Number(b.forecast_change_pct ?? b.forecast_change ?? b.change_pct ?? b.change ?? 0)
        return bVal - aVal
      })
      demandAlert = withChange[0]
    }
  }

  // recommendation: prefer analytics.insights[0] if provided, else generic
  const recommendation = (analytics.insights && analytics.insights[0]) || "Consider targeted promotions for high-margin SKUs."

  const formatCurrency = (v) => {
    if (v == null) return "—"
    const n = Number(v) || 0
    return n >= 1000000 ? `$${(n/1000000).toFixed(2)}M` : n >= 1000 ? `$${(n/1000).toFixed(1)}K` : `$${n.toFixed(2)}`
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <InsightCard title="Revenue Leader">
        {topProduct ? (
          <div className="flex flex-col">
            <div className="truncate">{topProduct.product_name || topProduct.product || "—"}</div>
            <div className="text-sm text-gray-400">{formatCurrency(topProduct.revenue)}</div>
          </div>
        ) : (
          "—"
        )}
      </InsightCard>

      <InsightCard title="Best Category">
        <div className="truncate">{bestCategory}</div>
      </InsightCard>

      <InsightCard title="Demand Alert">
        {demandAlert ? (
          <div className="flex flex-col">
            <div className="truncate">{demandAlert.product_name || demandAlert.product}</div>
            <div className="text-sm text-gray-400">{Number((demandAlert.forecast_change_pct ?? demandAlert.forecast_change ?? demandAlert.change_pct ?? demandAlert.change) ?? 0).toFixed(1)}%</div>
          </div>
        ) : (
          <div className="text-sm text-gray-400">No alerts</div>
        )}
      </InsightCard>

      <InsightCard title="Recommendation">
        <div className="text-sm text-gray-300 truncate">{recommendation}</div>
      </InsightCard>
    </div>
  )
}

export default ExecutiveInsights
