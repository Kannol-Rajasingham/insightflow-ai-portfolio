import pandas as pd


def generate_future_rows(
    historical_df,
    forecast_horizon
):
    """
    Generate future rows for all
    store-product combinations.
    """

    historical_df = historical_df.copy()

    historical_df["date"] = pd.to_datetime(
        historical_df["date"]
    )

    latest_date = historical_df["date"].max()

    future_dates = pd.date_range(
        start=latest_date + pd.Timedelta(days=1),
        periods=forecast_horizon,
        freq="D"
    )

    latest_records = (
        historical_df
        .sort_values("date")
        .groupby(
            ["store_id", "product_id"],
            as_index=False
        )
        .last()
    )

    future_rows = []

    for _, row in latest_records.iterrows():

        for future_date in future_dates:

            future_rows.append({

                "date": future_date,

                "store_id": row["store_id"],
                "store_location": row["store_location"],
                "store_size": row["store_size"],

                "product_id": row["product_id"],
                "product_name": row["product_name"],
                "category": row["category"],

                "unit_price": row["unit_price"],

                "promotion": 0,
                "discount_percentage": 0
            })

    future_df = pd.DataFrame(
        future_rows
    )

    return future_df


    