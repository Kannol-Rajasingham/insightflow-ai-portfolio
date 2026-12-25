import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from "recharts"

function CategoryChart({ data }) {

  if (!data || data.length === 0) {

    return (

      <div className="bg-gray-900 p-6 rounded-xl">
        No category analytics available yet.
      </div>

    )
  }

  return (

    <div className="bg-gray-900 p-6 rounded-xl">

      <h2 className="text-2xl font-bold mb-6">
        Category Revenue Analysis
      </h2>

      <div className="w-full h-[400px]">

        <ResponsiveContainer
          width="100%"
          height="100%"
        >

          <BarChart data={data}>

            <CartesianGrid stroke="#374151" />

            <XAxis
              dataKey="category"
              stroke="#ffffff"
            />

            <YAxis
              stroke="#ffffff"
            />

            <Tooltip />

            <Bar
              dataKey="revenue"
              fill="#3b82f6"
              radius={[6, 6, 0, 0]}
            />

          </BarChart>

        </ResponsiveContainer>

      </div>

    </div>
  )
}

export default CategoryChart
