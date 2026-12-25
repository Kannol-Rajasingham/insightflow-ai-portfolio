import pandas as pd


def create_calendar_features(df):

    df = df.copy()

    df["date"] = pd.to_datetime(df["date"])

    df["year"] = df["date"].dt.year

    df["month"] = df["date"].dt.month

    df["day_of_week"] = (
        df["date"]
        .dt.dayofweek
    )

    df["week_of_year"] = (
        df["date"]
        .dt.isocalendar()
        .week
        .astype(int)
    )

    df["quarter"] = (
        df["date"]
        .dt.quarter
    )

    df["is_weekend"] = (
        df["day_of_week"] >= 5
    ).astype(int)

    return df


def create_lag_features(df):

    df = df.copy()

    df = df.sort_values(
        ["store_id", "product_id", "date"]
    )

    group_cols = [
        "store_id",
        "product_id"
    ]

    df["lag_1_units"] = (
        df.groupby(group_cols)["units_sold"]
        .shift(1)
    )

    df["lag_7_units"] = (
        df.groupby(group_cols)["units_sold"]
        .shift(7)
    )

    df["lag_30_units"] = (
        df.groupby(group_cols)["units_sold"]
        .shift(30)
    )

    return df


def create_rolling_features(df):

    df = df.copy()

    group_cols = [
        "store_id",
        "product_id"
    ]

    df["rolling_mean_7_units"] = (
        df.groupby(group_cols)["units_sold"]
        .transform(
            lambda x:
            x.shift(1)
             .rolling(7)
             .mean()
        )
    )

    df["rolling_mean_30_units"] = (
        df.groupby(group_cols)["units_sold"]
        .transform(
            lambda x:
            x.shift(1)
             .rolling(30)
             .mean()
        )
    )

    df["rolling_std_7_units"] = (
        df.groupby(group_cols)["units_sold"]
        .transform(
            lambda x:
            x.shift(1)
             .rolling(7)
             .std()
        )
    )

    return df

