import { FiAward, FiBarChart2, FiCalendar, FiTag } from "react-icons/fi"

const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
})
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })

function HighlightCard({ icon, title, value, detail }) {
  return (
    <div className="flex gap-3 rounded-md bg-gray-800 p-3">
      <div aria-hidden="true" className="mt-1 shrink-0 text-cyan-300">{icon}</div>
      <div className="min-w-0">
        <p className="text-sm text-gray-400">{title}</p>
        <p className="font-semibold text-white">{value ?? "—"}</p>
        {detail && <p className="text-sm text-gray-300">{detail}</p>}
      </div>
    </div>
  )
}

function BusinessHighlights({ analytics }) {
  const bestProduct = analytics.topProducts?.[0]
  const bestCategory = analytics.categoryData?.find((row) => row.category === analytics.topCategory)
  const categoryShare = bestCategory && analytics.totalRevenue
    ? Math.round((bestCategory.revenue / analytics.totalRevenue) * 100)
    : null
  const latestMonth = analytics.chartData?.at(-1)

  return (
    <div className="rounded-xl bg-gray-900 p-4">
      <h2 className="mb-3 text-xl font-semibold">Business Highlights</h2>
      <div className="flex flex-col gap-3">
        <HighlightCard
          icon={<FiAward />}
          title="Top product"
          value={bestProduct?.product_name ?? bestProduct?.product}
          detail={bestProduct && `${compactCurrency.format(bestProduct.revenue)} in revenue`}
        />
        <HighlightCard
          icon={<FiBarChart2 />}
          title="Top category"
          value={bestCategory?.category}
          detail={categoryShare !== null && `${categoryShare}% of total revenue`}
        />
        <HighlightCard
          icon={<FiTag />}
          title="Average revenue per unit"
          value={analytics.averageUnitRevenue != null ? currency.format(analytics.averageUnitRevenue) : null}
        />
        <HighlightCard
          icon={<FiCalendar />}
          title="Latest sales month"
          value={latestMonth && monthFormat.format(new Date(`${latestMonth.month}-01T00:00:00Z`))}
          detail={latestMonth && `${compactCurrency.format(latestMonth.revenue)} in revenue`}
        />
      </div>
    </div>
  )
}

export default BusinessHighlights
