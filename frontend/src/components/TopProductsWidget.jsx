function TopProductsWidget({ products }) {
  if (!products || products.length === 0) {
    return (
      <div className="bg-gray-900 p-6 rounded-xl">
        No product data available.
      </div>
    )
  }

  const top5 = products.slice(0, 5)

  return (
    <div className="bg-gray-900 p-6 rounded-xl">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Top Products</h2>
        <a href="/datasets" className="text-sm text-blue-400">View All Products</a>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-gray-400">
            <tr>
              <th className="px-2 py-2">Rank</th>
              <th className="px-2 py-2">Product</th>
              <th className="px-2 py-2">Category</th>
              <th className="px-2 py-2">Revenue</th>
            </tr>
          </thead>
          <tbody className="text-gray-200">
            {top5.map((product, index) => (
              <tr key={index} className="border-t border-gray-800">
                <td className="px-2 py-3">{index + 1}</td>
                <td className="px-2 py-3 truncate">{product.product_name || product.product}</td>
                <td className="px-2 py-3">{product.category || product.product_category || "-"}</td>
                <td className="px-2 py-3 text-blue-400">${Number(product.revenue || 0).toLocaleString(undefined, {maximumFractionDigits:2})}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TopProductsWidget

