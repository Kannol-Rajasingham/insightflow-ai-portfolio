/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import axios from "axios"

import { API_BASE, getApiErrorMessage } from "../api/client"

export const AnalyticsContext = createContext()

const emptyAnalytics = {
  totalRevenue: 0,
  totalProducts: 0,
  averageRevenue: 0,
  topCategory: "",
  insights: [],
  chartData: [],
  categoryData: [],
  topProducts: [],
}

function AnalyticsProvider({ children }) {

  const [analytics, setAnalytics] = useState(emptyAnalytics)
  const [activeDataset, setActiveDataset] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const refreshActiveDataset = useCallback(async () => {

    try {
      const response = await axios.get(
        `${API_BASE}/datasets/active`
      )

      setActiveDataset(response.data.dataset)
      return response.data.dataset
    } catch (err) {

      if (err?.response?.status === 404) {
        setActiveDataset(null)
        return null
      }

      throw err
    }
  }, [])

  const refreshAnalytics = useCallback(async () => {

    try {
      const response = await axios.get(
        `${API_BASE}/datasets/active/analytics`
      )

      setAnalytics(response.data.analytics)
      return response.data.analytics
    } catch (err) {

      if (err?.response?.status === 404) {
        setAnalytics(emptyAnalytics)
        return null
      }

      throw err
    }
  }, [])

  const bootstrap = useCallback(async () => {

    setLoading(true)
    setError("")

    try {
      await refreshActiveDataset()
      await refreshAnalytics()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [refreshActiveDataset, refreshAnalytics])

  useEffect(() => {
    const timer = window.setTimeout(bootstrap, 0)
    return () => window.clearTimeout(timer)
  }, [bootstrap])

  return (
    <AnalyticsContext.Provider
      value={{
        analytics,
        setAnalytics,
        activeDataset,
        setActiveDataset,
        loading,
        error,
        refreshAnalytics,
        refreshActiveDataset,
        bootstrap,
      }}
    >
      {children}
    </AnalyticsContext.Provider>
  )
}

export function useAnalytics() {
  return useContext(AnalyticsContext)
}

export default AnalyticsProvider
