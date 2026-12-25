function KpiCard({ title, value }) {
  return (
    <div className="bg-gray-900 p-5 rounded-xl text-center">
      <h3 className="text-gray-400 text-sm mb-2">
        {title}
      </h3>

      <p className="text-3xl font-bold">
        {value}
      </p>
    </div>
  )
}

export default KpiCard

