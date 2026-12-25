function StoreBreakdownTable({

    selectedDate,

    selectedProductName,

    storeBreakdown

}) {

    if (!selectedDate) {

        return null;
    }

    return (

        <div className="mt-8 bg-gray-900 p-6 rounded-xl">

            <h2 className="text-2xl font-semibold mb-4">

                Store Breakdown

            </h2>

            <p className="mb-4 text-gray-400">

                {selectedProductName}

                {" • "}

                {
                    new Date(
                        selectedDate
                    ).toLocaleDateString()
                }

            </p>

            <table className="w-full">

                <thead>

                    <tr className="border-b border-gray-700">

                        <th className="text-left py-3">
                            Store
                        </th>

                        <th className="text-left py-3">
                            Forecast Units
                        </th>

                    </tr>

                </thead>

                <tbody>

                    {
                        storeBreakdown.map(

                            store => (

                                <tr
                                    key={
                                        store.store_id
                                    }
                                    className="border-b border-gray-800"
                                >

                                    <td className="py-3">
                                        {
                                            store.store_id
                                        }
                                    </td>

                                    <td className="py-3 font-semibold">
                                        {
                                            Math.round(
                                                store.units_sold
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

export default StoreBreakdownTable;

