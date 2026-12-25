function TopProductsTable({ products }) {

  if (!products || products.length === 0) {

    return (

      <div className="bg-gray-900 p-6 rounded-xl mt-6">
        No product analytics available yet.
      </div>

    )
  }

  return (

    <div className="bg-gray-900 p-6 rounded-xl mt-6">

      <h2 className="text-2xl font-bold mb-6">
        Top Selling Products
      </h2>

      <table className="w-full">

        <thead>

          <tr className="text-left border-b border-gray-700">

            <th className="pb-3">Rank</th>

            <th className="pb-3">Product</th>

            <th className="pb-3">Revenue</th>

          </tr>

        </thead>

        <tbody>

          {products.map((product, index) => (

            <tr
              key={index}
              className="border-b border-gray-800"
            >

              <td className="py-4">
                #{index + 1}
              </td>

              <td className="py-4">
                {
                    product.product_name ||
                    product.product
                }
              </td>

              <td className="py-4">
                $
                {
                    Number(
                        product.revenue
                    ).toLocaleString(
                        undefined,
                        {
                            maximumFractionDigits: 2
                        }
                    )
                
                }

                
              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  )
}

export default TopProductsTable

