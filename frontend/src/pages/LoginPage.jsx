import { useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import axios from "axios"

import { API_BASE, clearAuthToken, getApiErrorMessage, setAuthToken } from "../api/client"

function LoginPage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const from = state?.from
  const destination = typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/"
  const [form, setForm] = useState({ email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  if (localStorage.getItem("insightflow_token")) {
    return <Navigate to={destination} replace />
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError("")

    try {
      const response = await axios.post(`${API_BASE}/auth/login`, form)
      setAuthToken(response.data.access_token, response.data.user)
      navigate(destination, { replace: true })
    } catch (err) {
      clearAuthToken()
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/50 backdrop-blur">
        <div className="mb-8 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-cyan-400">InsightFlow AI</p>
          <h1 className="mt-3 text-3xl font-bold text-white">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-400">Sign in to your retail intelligence workspace.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="mb-2 block text-sm text-slate-300">Email</label>
            <input
              name="email"
              id="login-email"
              autoComplete="username"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none transition focus:border-cyan-500"
              placeholder="name@company.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm text-slate-300">Password</label>
            <input
              name="password"
              id="login-password"
              autoComplete="current-password"
              type="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none transition focus:border-cyan-500"
              placeholder="********"
            />
          </div>

          {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Need an account? <Link to="/register" className="font-medium text-cyan-400 hover:text-cyan-300">Create one</Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
