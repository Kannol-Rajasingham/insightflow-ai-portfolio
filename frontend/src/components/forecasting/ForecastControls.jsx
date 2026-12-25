function ForecastControls({

  activeDataset,

  forecastHorizon,

  setForecastHorizon,

}) {

  return (
    <div className="bg-gray-900 p-6 rounded-xl">

      <h2 className="text-xl font-semibold mb-4">
        Generate Forecast
      </h2>

      {activeDataset ? (
        <div className="mb-4 p-3 bg-gray-800 rounded-lg">
          <p className="text-sm text-gray-400">
            Active Dataset
          </p>
          <p className="font-semibold">
            {activeDataset.filename}
          </p>
        </div>
      ) : (
        <p className="text-gray-400 mb-4">
          No active dataset. Upload one on the Datasets page.
        </p>
      )}

      <div className="mb-4">

        <label className="mr-4">

          <input
            type="radio"
            checked={forecastHorizon === 7}
            onChange={() => setForecastHorizon(7)}
          />

          <span className="ml-2">
            7 Days
          </span>

        </label>

        <label>

          <input
            type="radio"
            checked={forecastHorizon === 30}
            onChange={() => setForecastHorizon(30)}
          />

          <span className="ml-2">
            30 Days
          </span>

        </label>

      </div>

    </div>
  )
}

export default ForecastControls
