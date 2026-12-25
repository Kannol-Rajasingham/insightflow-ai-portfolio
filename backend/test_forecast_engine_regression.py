from pathlib import Path

import pandas as pd

from forecasting.forecast_engine import ForecastEngine


def test_forecast_engine_generates_rows_with_promotions():
    data_path = (
        Path(__file__).resolve().parents[1]
        / "ml"
        / "data"
        / "raw_data"
        / "retail_sales_synthetic.csv"
    )
    df = pd.read_csv(data_path)
    forecast_start = pd.to_datetime(df["date"]).max() + pd.Timedelta(days=1)
    promo_day = (forecast_start + pd.Timedelta(days=1)).date().isoformat()

    engine = ForecastEngine()
    forecast_df = engine.generate_forecast(
        historical_df=df,
        forecast_horizon=3,
        promotions=[
            {
                "product_id": "P001",
                "start_date": promo_day,
                "end_date": promo_day,
                "discount_percentage": 15,
            }
        ],
    )

    assert "units_sold" in forecast_df.columns
    assert not forecast_df.empty
    assert forecast_df["units_sold"].ge(0).all()
    promoted = forecast_df.loc[forecast_df["promotion"].eq(1)]
    assert not promoted.empty
    assert promoted["product_id"].eq("P001").all()
    assert promoted["date"].dt.date.astype(str).eq(promo_day).all()
    assert promoted["discount_percentage"].eq(15).all()
