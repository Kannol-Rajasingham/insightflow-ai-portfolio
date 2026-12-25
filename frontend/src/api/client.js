import axios from "axios"

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000"
const AUTH_TOKEN_KEY = "insightflow_token"
const AUTH_USER_KEY = "insightflow_user"

axios.defaults.baseURL = API_BASE
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = getAuthToken()
    if (error?.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      clearAuthToken()
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        window.location.href = "/login"
      }
    }
    return Promise.reject(error)
  }
)

export function getApiErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (Array.isArray(detail)) {
    return detail.map((issue) => `${issue.loc?.at(-1) ?? "Input"}: ${issue.msg}`).join(". ")
  }

  if (typeof detail === "object" && detail?.message) {
    return detail.message
  }

  if (typeof detail === "string") {
    return detail
  }

  return error?.response?.data?.error ?? error?.message ?? "Request failed."
}

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export function getCurrentUser() {
  const raw = localStorage.getItem(AUTH_USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setAuthToken(token, user = null) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
    if (user) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    }
  } else {
    clearAuthToken()
  }
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export { API_BASE }
export default axios
