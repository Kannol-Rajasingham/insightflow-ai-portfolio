import { useEffect, useState } from "react"
import axios from "axios"

import Layout from "../components/Layout"
import ForecastKPIs from "../components/forecasting/ForecastKPIs"
import ProductSummaryTable from "../components/forecasting/ProductSummaryTable"
import DailyForecastTable from "../components/forecasting/DailyForecastTable"
import StoreBreakdownTable from "../components/forecasting/StoreBreakdownTable"
import ForecastControls from "../components/forecasting/ForecastControls"
import PromotionPlanner from "../components/forecasting/PromotionPlanner"

import { API_BASE, getApiErrorMessage } from "../api/client"
import { useAnalytics } from "../context/AnalyticsContext"

function mapForecastRows(run, products) {
  const namesById = new Map(products.map((product) => [String(product.product_id), product.product_name]))
  return (run?.results ?? []).map((row) => ({
    ...row,
    units_sold: row.forecast_units,
    product_name: row.product_name ?? namesById.get(String(row.product_id)) ?? String(row.product_id),
  }))
}

function ForecastPage() {

  const { activeDataset, loading: contextLoading } = useAnalytics()

  const [forecastHorizon, setForecastHorizon] = useState(7)
  const [forecastResults, setForecastResults] = useState([])
  const [resultHorizon, setResultHorizon] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [promotions, setPromotions] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [error, setError] = useState("")
  const [productsLoading, setProductsLoading] = useState(false)

  const datasetId = activeDataset?.id

  useEffect(() => {
    if (contextLoading) return

    let cancelled = false
    async function load() {
      setForecastResults([])
      setProducts([])
      setPromotions([])
      setSelectedProduct(null)
      setSelectedDate(null)
      setError("")
      if (!datasetId) return

      setProductsLoading(true)
      try {
        const [productResponse, historyResponse] = await Promise.all([
          axios.get(`${API_BASE}/datasets/active/products`),
          axios.get(`${API_BASE}/forecast/history`, { params: { limit: 1, dataset_id: datasetId } }),
        ])
        const productList = productResponse.data.products ?? []
        const latestRun = historyResponse.data.runs?.[0]
        const run = latestRun
          ? (await axios.get(`${API_BASE}/forecast/history/${latestRun.id}`)).data.run
          : null
        if (!cancelled) {
          setProducts(productList)
          setForecastResults(mapForecastRows(run, productList))
          setResultHorizon(run?.forecast_horizon)
        }
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err))
      } finally {
        if (!cancelled) setProductsLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [contextLoading, datasetId])

  const generateForecast = async () => {

    if (!activeDataset) {
      setError("No active dataset. Upload one on the Datasets page.")
      return
    }

    try {
      setLoading(true)
      setError("")

      const formData = new FormData()

      formData.append("forecast_horizon", forecastHorizon)
      formData.append("promotions", JSON.stringify(promotions))

      const response = await axios.post(`${API_BASE}/forecast/generate`, formData)
      const runId = response.data.forecast_run_id
      const { data } = await axios.get(`${API_BASE}/forecast/history/${runId}`)
      setForecastResults(mapForecastRows(data.run, products))
      setResultHorizon(data.run.forecast_horizon)
      setSelectedProduct(null)
      setSelectedDate(null)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const productSummary = Object.values(
    forecastResults.reduce((acc, row) => {
      if (!acc[row.product_id]) {
        acc[row.product_id] = {
          product_id: row.product_id,
          product_name: row.product_name,
          category: row.category,
          total_units: 0,
        }
      }

      acc[row.product_id].total_units += row.units_sold
      return acc
    }, Object.create(null))
  ).sort((a, b) => b.total_units - a.total_units)

  const dailyForecast = selectedProduct
    ? Object.values(
        forecastResults
          .filter((row) => row.product_id === selectedProduct)
          .reduce((acc, row) => {
            if (!acc[row.date]) {
              acc[row.date] = {
                date: row.date,
                units_sold: 0,
              }
            }

            acc[row.date].units_sold += row.units_sold
            return acc
          }, Object.create(null))
      )
    : []

  const selectedProductName = productSummary.find(
    (product) => product.product_id === selectedProduct
  )?.product_name

  const totalForecastUnits = forecastResults.reduce(
    (sum, row) => sum + row.units_sold,
    0
  )

  const topProduct =
    productSummary.length > 0 ? productSummary[0] : null

  const dailyTotals = Object.values(
    forecastResults.reduce((acc, row) => {
      if (!acc[row.date]) {
        acc[row.date] = { date: row.date, units_sold: 0 }
      }

      acc[row.date].units_sold += row.units_sold
      return acc
    }, Object.create(null))
  )

  const peakDemandDay =
    dailyTotals.length > 0
      ? dailyTotals.reduce((max, day) =>
          day.units_sold > max.units_sold ? day : max
        )
      : null

  const storeBreakdown =
    selectedProduct && selectedDate
      ? Object.values(
          forecastResults
            .filter(
              (row) =>
                row.product_id === selectedProduct &&
                row.date === selectedDate
            )
            .reduce((acc, row) => {
              if (!acc[row.store_id]) {
                acc[row.store_id] = {
                  store_id: row.store_id,
                  units_sold: 0,
                }
              }

              acc[row.store_id].units_sold += row.units_sold
              return acc
            }, Object.create(null))
        )
      : []

  if (contextLoading) {
    return (
      <Layout>
        <p className="text-gray-400">Loading...</p>
      </Layout>
    )
  }

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">
        Demand Forecasting
      </h1>

      {!activeDataset && (
        <div className="bg-gray-900 p-6 rounded-xl mb-6">
          <p className="text-gray-400">
            No active dataset. Upload a CSV on the Datasets page to generate forecasts.
          </p>
        </div>
      )}

      {error && (
        <p className="text-red-400 mb-4">{error}</p>
      )}

      {forecastResults.length > 0 && (
        <ForecastKPIs
          totalForecastUnits={totalForecastUnits}
          topProduct={topProduct}
          peakDemandDay={peakDemandDay}
          forecastHorizon={resultHorizon}
        />
      )}

      <ForecastControls
        activeDataset={activeDataset}
        forecastHorizon={forecastHorizon}
        setForecastHorizon={setForecastHorizon}
      />

      {productsLoading && (
        <p className="text-gray-400 mt-4">
          Loading products...
        </p>
      )}

      <PromotionPlanner
        products={products}
        promotions={promotions}
        setPromotions={setPromotions}
      />

      <div className="mt-6">
        <button
          onClick={generateForecast}
          disabled={loading || productsLoading || !activeDataset}
          className="bg-blue-600 disabled:opacity-50 px-6 py-3 rounded-lg font-semibold"
        >
          {loading ? "Generating Forecast..." : "Generate Forecast"}
        </button>
      </div>

      {productSummary.length > 0 && (
        <ProductSummaryTable
          productSummary={productSummary}
          selectedProduct={selectedProduct}
          setSelectedProduct={setSelectedProduct}
        />
      )}

      <DailyForecastTable
        selectedProduct={selectedProduct}
        selectedProductName={selectedProductName}
        dailyForecast={dailyForecast}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
      />

      <StoreBreakdownTable
        selectedDate={selectedDate}
        selectedProductName={selectedProductName}
        storeBreakdown={storeBreakdown}
      />
    </Layout>
  )
}

export default ForecastPage
