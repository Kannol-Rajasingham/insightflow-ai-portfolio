import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import axios from "axios"

import { API_BASE, clearAuthToken, getApiErrorMessage, setAuthToken } from "../api/client"

function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  if (localStorage.getItem("insightflow_token")) {
    return <Navigate to="/" replace />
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
      await axios.post(`${API_BASE}/auth/register`, form)
      const { email, password } = form
      const loginResponse = await axios.post(`${API_BASE}/auth/login`, { email, password })
      setAuthToken(loginResponse.data.access_token, loginResponse.data.user)
      navigate("/", { replace: true })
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
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-violet-400">Create account</p>
          <h1 className="mt-3 text-3xl font-bold text-white">Start with InsightFlow</h1>
          <p className="mt-2 text-sm text-slate-400">Set up your workspace and upload your sales data.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="register-name" className="mb-2 block text-sm text-slate-300">Full name</label>
            <input
              name="name"
              id="register-name"
              autoComplete="name"
              maxLength={100}
              type="text"
              required
              value={form.name}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none transition focus:border-violet-500"
              placeholder="Jordan Smith"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="mb-2 block text-sm text-slate-300">Email</label>
            <input
              name="email"
              id="register-email"
              autoComplete="email"
              maxLength={254}
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none transition focus:border-violet-500"
              placeholder="name@company.com"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="mb-2 block text-sm text-slate-300">Password</label>
            <input
              name="password"
              id="register-password"
              autoComplete="new-password"
              maxLength={128}
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none transition focus:border-violet-500"
              placeholder="Minimum 8 characters"
            />
          </div>

          {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-violet-500 px-4 py-3 font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account? <Link to="/login" className="font-medium text-violet-400 hover:text-violet-300">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

export default RegisterPage
