import Sidebar from "./Sidebar"

function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#07111f] text-slate-100 md:flex-row">
      <Sidebar />
      <main className="relative flex-1 overflow-y-auto bg-[radial-gradient(circle_at_90%_0%,rgba(34,211,238,0.10),transparent_28%),linear-gradient(135deg,#07111f_0%,#0a1424_55%,#101827_100%)] p-4 md:p-8 xl:p-10">
        <div className="relative mx-auto max-w-[1440px]">{children}</div>
      </main>
    </div>
  )
}

export default Layout
