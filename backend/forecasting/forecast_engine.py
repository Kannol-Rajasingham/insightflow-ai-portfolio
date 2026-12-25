from functools import cached_property
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from forecasting.data_validator import validate_dataset
from forecasting.feature_engineering import create_calendar_features, create_lag_features, create_rolling_features
from forecasting.future_date_generator import generate_future_rows
from forecasting.holiday_generator import add_holiday_features
from forecasting.model_preprocessor import prepare_model_input
from forecasting.promotion_processor import apply_promotions
from forecasting.weather_generator import add_weather_features

MAX_HORIZON = 90
MAX_FORECAST_ROWS = 100_000
HISTORY_COLUMNS = ["store_id", "product_id", "date", "units_sold"]
BACKEND_DIR = Path(__file__).resolve().parents[1]


class ForecastEngine:
    @cached_property
    def model_artifacts(self):
        model_dir = BACKEND_DIR / "models"
        return (
            joblib.load(model_dir / "xgb_demand_forecaster.joblib"),
            joblib.load(model_dir / "feature_columns.pkl"),
        )

    def _predict_day(self, history_df, day_df):
        combined_df = pd.concat([history_df, day_df], ignore_index=True)
        combined_df = create_rolling_features(create_lag_features(combined_df))
        prediction_rows = combined_df[combined_df["date"] == day_df["date"].iloc[0]].copy()

        model, feature_columns = self.model_artifacts
        predictions = model.predict(prepare_model_input(prediction_rows, feature_columns))
        if not np.isfinite(predictions).all():
            raise RuntimeError("The forecast model returned non-finite output.")
        prediction_rows["units_sold"] = predictions.clip(min=0).round().astype(int)
        return prediction_rows

    def generate_forecast(self, historical_df, forecast_horizon, promotions=None):
        if not 1 <= forecast_horizon <= MAX_HORIZON:
            raise ValueError(f"Forecast horizon must be between 1 and {MAX_HORIZON} days.")
        historical_df = validate_dataset(historical_df)
        pair_count = len(historical_df[["store_id", "product_id"]].drop_duplicates())
        if pair_count * forecast_horizon > MAX_FORECAST_ROWS:
            raise ValueError("This dataset and horizon exceed 100,000 forecast rows. Choose a shorter horizon.")

        future = create_calendar_features(generate_future_rows(historical_df, forecast_horizon))
        holiday_calendar = pd.read_csv(BACKEND_DIR / "data" / "holiday_calendar.csv")
        future = add_holiday_features(future, holiday_calendar)
        future = add_weather_features(future, historical_df)
        future = apply_promotions(future, promotions)

        group_columns = ["store_id", "product_id"]
        history = historical_df[HISTORY_COLUMNS].sort_values("date").groupby(group_columns).tail(30)
        results = []
        for _, day in future.groupby("date", sort=True):
            predicted = self._predict_day(history, day)
            results.append(predicted)
            history = pd.concat([history, predicted[HISTORY_COLUMNS]], ignore_index=True)
            history = history.groupby(group_columns).tail(30)

        return pd.concat(results, ignore_index=True)
