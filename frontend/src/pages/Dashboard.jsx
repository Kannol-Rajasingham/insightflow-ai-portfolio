import { Link } from "react-router-dom"

import Navbar from "../components/Navbar"
import KpiCard from "../components/KpiCard"
import SalesChart from "../components/SalesChart"

import BusinessHighlights from "../components/BusinessHighlights"
import CategoryPieChart from "../components/CategoryPieChart"
import TopProductsWidget from "../components/TopProductsWidget"

import { useAnalytics } from "../context/AnalyticsContext"

const formatCurrency = (value) => {

  if (!value) return "$0";

  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}M`;
  }

  if (value >= 1000) {
    return `$${(value / 1000).toFixed(2)}K`;
  }

  return `$${Number(value).toFixed(2)}`;
};

const formatNumber = (value) => {

  if (!value) return "0";

  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }

  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }

  return value.toString();
};

function Dashboard() {

  const { analytics, activeDataset, loading, error, bootstrap } = useAnalytics()

  if (loading) return <p className="text-gray-400" role="status">Loading dashboard…</p>
  if (error) return (
    <div role="alert" className="rounded-xl bg-gray-900 p-6">
      <p className="text-rose-300">{error}</p>
      <button onClick={bootstrap} className="mt-3 text-cyan-300">Retry</button>
    </div>
  )
  if (!activeDataset) return (
    <div className="rounded-xl bg-gray-900 p-6">
      <h1 className="text-2xl font-bold">Retail Dashboard</h1>
      <p className="mt-3 text-gray-400">Upload your sales data to see revenue, products, and trends.</p>
      <Link to="/datasets" className="mt-4 inline-block text-cyan-300">Upload a dataset</Link>
    </div>
  )

  return (

    <div className="text-white">

      <div className="min-w-0 flex-1 sm:p-6">

        <Navbar />

        {/* KPI Cards */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">

          <KpiCard
            title="Total Revenue"
            value={formatCurrency(
                analytics.totalRevenue
            )}
          />

          <KpiCard
            title="Units Sold"
            value={formatNumber(analytics.totalProducts)}
          />

          <KpiCard
            title="Top Product"
            value={(analytics.topProducts && analytics.topProducts.length > 0)
              ? (analytics.topProducts[0].product_name || analytics.topProducts[0].product)
              : "-"
            }
          />

          <KpiCard
            title="Best Category"
            value={analytics.topCategory}
          />

        </div>

        {/* Main Analytics Grid */}

        <div className="grid grid-cols-1 gap-6 items-stretch xl:grid-cols-3">

          {/* Revenue Trend Chart */}

          <div className="xl:col-span-2 h-full min-h-[380px]">

            <SalesChart
              data={analytics.chartData}
            />

          </div>

          {/* Business Highlights */}

          <div className="h-full min-h-[380px]">
            <BusinessHighlights
              analytics={analytics}
            />
          </div>

        </div>

        {/* Secondary Analytics Section */}

        <div className="grid grid-cols-1 gap-6 mt-6 lg:grid-cols-2">

          {/* Category Distribution */}

          <CategoryPieChart
            data={analytics.categoryData}
          />

          {/* Top Products */}

          <TopProductsWidget
            products={analytics.topProducts}
          />

        </div>

        <section className="mt-6 rounded-xl bg-gray-900 p-4">
          <h2 className="mb-3 text-xl font-semibold">Upcoming Demand Alerts</h2>
          <p className="text-sm text-gray-400">Review high-demand products in the Executive Decision Center after generating a forecast.</p>
          <Link to="/executive" className="mt-3 inline-block text-sm font-semibold text-cyan-300">View demand alerts</Link>
        </section>

      </div>

    </div>
  )
}

export default Dashboard

