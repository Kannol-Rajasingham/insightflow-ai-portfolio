function TrendInsights({ chartData }) {

  if (!chartData || chartData.length === 0) {

    return (

      <div className="bg-gray-900 p-6 rounded-xl">
        No trend data available.
      </div>

    )
  }

  const highestMonth =
    [...chartData].sort(
      (a, b) => b.revenue - a.revenue
    )[0]

  const lowestMonth =
    [...chartData].sort(
      (a, b) => a.revenue - b.revenue
    )[0]

  return (

    <div className="bg-gray-900 p-6 rounded-xl">

      <h2 className="text-2xl font-bold mb-6">
        Trend Insights
      </h2>

      <div className="space-y-4 text-gray-300">

        <div>
          • Highest sales were recorded in{" "}
          <span className="text-white font-semibold">
            {highestMonth.month}
          </span>{" "}
          with revenue of{" "}
          <span className="text-blue-400">
            ${highestMonth.revenue}
          </span>.
        </div>

        <div>
          • Lowest sales occurred in{" "}
          <span className="text-white font-semibold">
            {lowestMonth.month}
          </span>.
        </div>

        <div>
          • Revenue trends suggest the business is
          maintaining healthy sales momentum.
        </div>

        <div>
          • Monitoring monthly fluctuations can help
          improve inventory planning and promotions.
        </div>

      </div>

    </div>
  )
}

export default TrendInsights


