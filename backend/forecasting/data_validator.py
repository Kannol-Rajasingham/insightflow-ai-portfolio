import numpy as np
import pandas as pd

TEXT_COLUMNS = ["store_id", "store_location", "store_size", "product_id", "product_name", "category"]
NUMERIC_COLUMNS = ["units_sold", "unit_price", "promotion", "discount_percentage"]


def normalize_sales_columns(df):
    if df.empty:
        raise ValueError("Uploaded dataset is empty.")

    df = df.copy()
    if "product_name" not in df and "product" in df:
        df["product_name"] = df["product"]
    required = ["date", *TEXT_COLUMNS, *NUMERIC_COLUMNS]
    missing = [column for column in required if column not in df]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}.")

    df["date"] = pd.to_datetime(df["date"], format="mixed", errors="coerce", utc=True).dt.tz_localize(None).dt.normalize()
    if df["date"].isna().any():
        raise ValueError("Column 'date' contains invalid dates. Use YYYY-MM-DD.")

    for column in TEXT_COLUMNS:
        df[column] = df[column].astype("string").str.strip()
        if df[column].isna().any() or df[column].eq("").any():
            raise ValueError(f"Column '{column}' contains missing values.")

    for column in NUMERIC_COLUMNS:
        values = pd.to_numeric(df[column], errors="coerce")
        if not np.isfinite(values.to_numpy(dtype=float)).all() or (values < 0).any():
            raise ValueError(f"Column '{column}' must contain finite, nonnegative numbers.")
        df[column] = values
    if not df["promotion"].isin([0, 1]).all():
        raise ValueError("Column 'promotion' must contain 0 or 1.")
    if not df["discount_percentage"].between(0, 100).all():
        raise ValueError("Column 'discount_percentage' must be between 0 and 100.")

    if "weather_condition" not in df:
        df["weather_condition"] = pd.NA
    return df.drop_duplicates()


def validate_dataset(df):
    df = normalize_sales_columns(df)
    history_days = (df["date"].max() - df["date"].min()).days + 1
    if history_days < 30:
        raise ValueError("Dataset must span at least 30 days for forecasting.")

    group_columns = ["store_id", "product_id", "date"]
    if df.duplicated(group_columns).any():
        daily_units = df.groupby(group_columns)["units_sold"].sum().rename("daily_units")
        df = df.drop_duplicates(group_columns, keep="last").merge(
            daily_units.reset_index(), on=group_columns, validate="one_to_one"
        )
        df["units_sold"] = df.pop("daily_units")

    df["units_sold"] = df["units_sold"].clip(upper=df["units_sold"].quantile(0.99))
    return df