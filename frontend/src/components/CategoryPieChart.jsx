import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from "recharts"

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6"
]

function CategoryPieChart({ data }) {

  if (!data || data.length === 0) {

    return (

      <div className="bg-gray-900 p-6 rounded-xl">
        No category data available.
      </div>

    )
  }

  return (

    <div className="bg-gray-900 p-6 rounded-xl">

      <h2 className="text-xl font-semibold mb-6">
        Revenue by Category
      </h2>

      <div className="w-full h-[300px]">

        <ResponsiveContainer width="100%" height="100%">

          <PieChart>

            <Pie
              data={data}
              dataKey="revenue"
              nameKey="category"
              outerRadius={100}
              label={({ percent }) =>
                `${(percent * 100).toFixed(0)}%`
              }
            >

              {data.map((entry, index) => (

                <Cell
                  key={index}
                  fill={
                    COLORS[
                      index % COLORS.length
                    ]
                  }
                />

              ))}

            </Pie>

            <Tooltip
              formatter={(value) => `$${value}`}
            />

            <Legend />

          </PieChart>

        </ResponsiveContainer>

      </div>

    </div>
  )
}

export default CategoryPieChart
