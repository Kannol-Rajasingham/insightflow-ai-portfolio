import { useMemo } from "react"

function Navbar({ title = "Sales Overview" }) {
  const userName = useMemo(() => {
    const raw = localStorage.getItem("insightflow_user")
    if (!raw) return "Retail Team"
    try {
      return JSON.parse(raw).name || JSON.parse(raw).email || "Retail Team"
    } catch {
      return "Retail Team"
    }
  }, [])

  return (
    <header className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm shadow-slate-950/30 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Overview</p>
        <h2 className="mt-1 text-2xl font-semibold text-white">{title}</h2>
      </div>

      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-200">
        Welcome, {userName}
      </div>
    </header>
  )
}

export default Navbar

