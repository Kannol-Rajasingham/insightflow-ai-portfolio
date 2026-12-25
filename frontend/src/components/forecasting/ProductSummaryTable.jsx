function ProductSummaryTable({

    productSummary,

    selectedProduct,

    setSelectedProduct

}) {

    return (

        <div className="mt-8 bg-gray-900 p-6 rounded-xl">

            <h2 className="text-2xl font-semibold mb-4">
                Forecast Summary
            </h2>

            <p className="text-gray-400 mb-4">
                Click a product to view
                daily demand forecast.
            </p>

            <table className="w-full">

                <thead>

                    <tr className="border-b border-gray-700">

                        <th className="text-left py-3">
                            Product
                        </th>

                        <th className="text-left py-3">
                            Category
                        </th>

                        <th className="text-left py-3">
                            Forecast Units
                        </th>

                    </tr>

                </thead>

                <tbody>

                    {
                        productSummary.map(

                            product => (

                                <tr
                                    key={
                                        product.product_id
                                    }
                                    onClick={() =>
                                        setSelectedProduct(
                                            product.product_id
                                        )
                                    }
                                    className={`border-b border-gray-800 cursor-pointer hover:bg-gray-800 ${
                                        selectedProduct ===
                                        product.product_id
                                            ? "bg-gray-800"
                                            : ""
                                    }`}
                                >

                                    <td className="py-3">
                                        {
                                            product.product_name
                                        }
                                    </td>

                                    <td className="py-3">
                                        {
                                            product.category
                                        }
                                    </td>

                                    <td className="py-3 font-semibold">
                                        {
                                            Math.round(
                                                product.total_units
                                            )
                                        }
                                    </td>

                                </tr>

                            )

                        )
                    }

                </tbody>

            </table>

        </div>

    );

}

export default ProductSummaryTable;

