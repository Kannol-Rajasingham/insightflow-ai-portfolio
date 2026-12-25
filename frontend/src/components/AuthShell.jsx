import { Outlet, Navigate, useLocation } from "react-router-dom"
import { useEffect, useState } from "react"
import AnalyticsProvider from "../context/AnalyticsContext"
import { getAuthToken } from "../api/client"

function AuthShell() {
  const location = useLocation()
  const [authenticated, setAuthenticated] = useState(Boolean(getAuthToken()))

  useEffect(() => {
    const syncAuth = () => setAuthenticated(Boolean(getAuthToken()))
    window.addEventListener("storage", syncAuth)
    syncAuth()
    return () => window.removeEventListener("storage", syncAuth)
  }, [])

  if (!authenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return (
    <AnalyticsProvider>
      <Outlet />
    </AnalyticsProvider>
  )
}

export default AuthShell
