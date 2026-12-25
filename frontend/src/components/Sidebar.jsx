import { NavLink, useNavigate } from "react-router-dom"
import {
  FiBarChart2,
  FiCompass,
  FiDatabase,
  FiGrid,
  FiLogOut,
  FiMessageSquare,
  FiSliders,
} from "react-icons/fi"

import { clearAuthToken } from "../api/client"

const navItems = [
  { label: "Overview", to: "/", icon: FiGrid },
  { label: "Analytics", to: "/insights", icon: FiBarChart2 },
  { label: "Forecasting", to: "/forecast", icon: FiCompass },
  { label: "Planning", to: "/planning", icon: FiSliders },
  { label: "AI Advisor", to: "/ai-advisor", icon: FiMessageSquare },
  { label: "Datasets", to: "/datasets", icon: FiDatabase },
]

function Sidebar() {
  const navigate = useNavigate()

  const handleLogout = () => {
    clearAuthToken()
    navigate("/login", { replace: true })
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-slate-800 bg-[#0d1726] px-4 py-4 md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r md:px-5 md:py-6">
      <div className="mb-5 flex items-center gap-3 md:mb-10">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-300 text-lg font-black text-[#07111f] shadow-lg shadow-cyan-300/10">IF</div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">InsightFlow</p>
          <h1 className="mt-1 text-lg font-bold tracking-tight text-white">Retail command</h1>
        </div>
      </div>

      <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:block md:space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition md:text-sm ${
                isActive
                  ? "bg-cyan-300 text-[#07111f] shadow-md shadow-cyan-300/10"
                  : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
              }`
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-5 border-t border-slate-800 pt-4 md:mt-auto">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
        >
          <FiLogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
