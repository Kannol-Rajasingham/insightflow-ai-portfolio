import { useState } from "react"
import { useNavigate } from "react-router-dom"

import Layout from "../components/Layout"

import CategoryChart from "../components/CategoryChart"

import TopProductsTable from "../components/TopProductsTable"

import TrendInsights from "../components/TrendInsights"

import SalesChart from "../components/SalesChart"

import { useAnalytics } from "../context/AnalyticsContext"

function AnalyticsPage() {

  const { analytics, loading, error, activeDataset } = useAnalytics()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] =
    useState("products")

  const [selectedCategory, setSelectedCategory] =
    useState("All")

  // Filter Products By Category

  const products = analytics?.topProducts ?? []
  const categories = analytics?.categoryData ?? []
  const chartData = analytics?.chartData ?? []

  const filteredProducts =
    selectedCategory === "All"
      ? products
      : products.filter(
          (product) =>
            product.category ===
            selectedCategory
        )

  if (loading) {
    return (
      <Layout>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-slate-400">
          Loading analytics...
        </div>
      </Layout>
    )
  }

  if (error) {
    return (
      <Layout>
        <div className="rounded-2xl border border-red-900/60 bg-red-950/30 p-8 text-red-200">
          Unable to load analytics: {error}
        </div>
      </Layout>
    )
  }

  return (

    <Layout>

      <h1 className="text-3xl font-bold mb-6">
        Analytics Dashboard
      </h1>

      {/* Analytics Tabs */}

      <div className="grid grid-cols-2 gap-2 mb-6 sm:flex sm:flex-wrap sm:gap-3">

        <button
          onClick={() =>
            setActiveTab("products")
          }
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            activeTab === "products"
              ? "bg-blue-500"
              : "bg-gray-800"
          }`}
        >
          Products
        </button>

        <button
          onClick={() =>
            setActiveTab("categories")
          }
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            activeTab === "categories"
              ? "bg-blue-500"
              : "bg-gray-800"
          }`}
        >
          Categories
        </button>

        <button
          onClick={() =>
            setActiveTab("trends")
          }
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            activeTab === "trends"
              ? "bg-blue-500"
              : "bg-gray-800"
          }`}
        >
          Trends
        </button>

        <button
          onClick={() =>
            setActiveTab("forecasting")
          }
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            activeTab === "forecasting"
              ? "bg-blue-500"
              : "bg-gray-800"
          }`}
        >
          Forecasting
        </button>

      </div>

      {/* PRODUCTS TAB */}

      {activeTab === "products" && (

        <div>

          {/* Category Filter */}

          <div className="mb-6">

            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(
                  e.target.value
                )
              }
              className="bg-gray-800 p-3 rounded-lg outline-none"
            >

              <option value="All">
                All Categories
              </option>

              {[...new Set(
                products.map(
                  (product) => product.category
                )
              )].map((category, index) => (

                <option
                  key={index}
                  value={category}
                >
                  {category}
                </option>

              ))}

            </select>

          </div>

          {/* Filtered Products Table */}

          {filteredProducts.length > 0 ? (
            <TopProductsTable products={filteredProducts} />
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-slate-400">
              No product analytics are available for this dataset.
            </div>
          )}

        </div>

      )}

      {/* CATEGORIES TAB */}

      {activeTab === "categories" && (

        categories.length > 0 ? (
          <CategoryChart data={categories} />
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-slate-400">
            No category analytics are available for this dataset.
          </div>
        )

      )}

      {/* TRENDS TAB */}

      {activeTab === "trends" && (

        <div className="space-y-6">

            {/* Revenue Trend Chart */}

            {chartData.length > 0 ? (
              <SalesChart data={chartData} />
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-slate-400">
                No revenue trend data is available yet.
              </div>
            )}

            {/* Trend Insights */}

            <TrendInsights
                 chartData={chartData}
            />

        </div>

      )}  

      {/* FORECASTING TAB */}

      {activeTab === "forecasting" && (

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">

          <h2 className="text-2xl font-bold mb-4">
            AI Forecasting
          </h2>

          <p className="text-gray-400 mb-5">
            Generate daily demand forecasts from the active dataset, then review product and store-level demand.
          </p>
          <button
            onClick={() => navigate("/forecast")}
            disabled={!activeDataset}
            className="rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeDataset ? "Open forecasting" : "Upload a dataset first"}
          </button>

        </div>

      )}

    </Layout>
  )
}

export default AnalyticsPage

