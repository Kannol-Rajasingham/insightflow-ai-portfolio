function DailyForecastTable({

    selectedProduct,

    selectedProductName,

    dailyForecast,

    selectedDate,

    setSelectedDate

}) {

    if (!selectedProduct) {

        return null;
    }

    return (

        <div className="mt-8 bg-gray-900 p-6 rounded-xl">

            <h2 className="text-2xl font-semibold mb-4">

                Daily Forecast

                <span className="text-blue-400 ml-2">
                    {selectedProductName}
                </span>

            </h2>

            <table className="w-full">

                <thead>

                    <tr className="border-b border-gray-700">

                        <th className="text-left py-3">
                            Date
                        </th>

                        <th className="text-left py-3">
                            Forecast Units
                        </th>

                    </tr>

                </thead>

                <tbody>

                    {
                        dailyForecast.map(

                            day => (

                                <tr
                                    key={day.date}
                                    onClick={() =>
                                        setSelectedDate(
                                            day.date
                                        )
                                    }
                                    className={`border-b border-gray-800 cursor-pointer hover:bg-gray-800 ${
                                        selectedDate ===
                                        day.date
                                            ? "bg-gray-800"
                                            : ""
                                    }`}
                                >

                                    <td className="py-3">

                                        {
                                            new Date(
                                                day.date
                                            )
                                            .toLocaleDateString()
                                        }

                                    </td>

                                    <td className="py-3 font-semibold">

                                        {
                                            Math.round(
                                                day.units_sold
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

export default DailyForecastTable;

