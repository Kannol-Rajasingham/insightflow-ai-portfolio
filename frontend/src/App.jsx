import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router-dom"

import AuthShell from "./components/AuthShell"

const DashboardPage = lazy(() => import("./pages/DashboardPage"))
const DatasetsPage = lazy(() => import("./pages/DatasetsPage"))
const AiAssistantPage = lazy(() => import("./pages/AiAssistantPage"))
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"))
const ForecastPage = lazy(() => import("./pages/ForecastPage"))
const ForecastHistory = lazy(() => import("./pages/ForecastHistory"))
const ScenarioBuilder = lazy(() => import("./pages/ScenarioBuilder"))
const ScenarioComparison = lazy(() => import("./pages/ScenarioComparison"))
const ExecutiveDashboard = lazy(() => import("./pages/ExecutiveDashboard"))
const InventoryRecommendations = lazy(() => import("./pages/InventoryRecommendations"))
const PromotionInsights = lazy(() => import("./pages/PromotionInsights"))
const LoginPage = lazy(() => import("./pages/LoginPage"))
const RegisterPage = lazy(() => import("./pages/RegisterPage"))

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-slate-400">Loading InsightFlow...</div>}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<AuthShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/datasets" element={<DatasetsPage />} />
            <Route path="/ai-advisor" element={<AiAssistantPage />} />
            <Route path="/insights" element={<AnalyticsPage />} />
            <Route path="/forecast" element={<ForecastPage />} />
            <Route path="/forecast/history" element={<ForecastHistory />} />
            <Route path="/planning/builder" element={<ScenarioBuilder />} />
            <Route path="/planning" element={<ScenarioBuilder />} />
            <Route path="/planning/comparison" element={<ScenarioComparison />} />
            <Route path="/executive" element={<ExecutiveDashboard />} />
            <Route path="/executive/recommendations" element={<InventoryRecommendations />} />
            <Route path="/executive/promotion-insights" element={<PromotionInsights />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}

export default App
