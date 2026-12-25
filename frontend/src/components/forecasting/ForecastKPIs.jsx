function ForecastKPIs({

    totalForecastUnits,

    topProduct,

    peakDemandDay,

    forecastHorizon

}) {

    return (

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

            <div className="bg-gray-900 p-5 rounded-xl">

                <p className="text-gray-400 text-sm">
                    Total Forecast Demand
                </p>

                <h2 className="text-3xl font-bold mt-2">

                    {
                        Math.round(
                            totalForecastUnits
                        ).toLocaleString()
                    }

                </h2>

                <p className="text-sm text-gray-400 mt-1">
                    Units
                </p>

            </div>

            <div className="bg-gray-900 p-5 rounded-xl">

                <p className="text-gray-400 text-sm">
                    Top Product
                </p>

                <h2 className="text-xl font-bold mt-2">
                    {
                        topProduct?.product_name
                    }
                </h2>

            </div>

            <div className="bg-gray-900 p-5 rounded-xl">

                <p className="text-gray-400 text-sm">
                    Peak Demand Day
                </p>

                <h2 className="text-xl font-bold mt-2">

                    {
                        peakDemandDay

                            ? new Date(
                                peakDemandDay.date
                            ).toLocaleDateString()

                            : "-"
                    }

                </h2>

            </div>

            <div className="bg-gray-900 p-5 rounded-xl">

                <p className="text-gray-400 text-sm">
                    Forecast Horizon
                </p>

                <h2 className="text-3xl font-bold mt-2">
                    {forecastHorizon}
                </h2>

                <p className="text-sm text-gray-400 mt-1">
                    Days
                </p>

            </div>

        </div>

    );
}

export default ForecastKPIs;

