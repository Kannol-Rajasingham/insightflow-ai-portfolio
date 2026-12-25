import pandas as pd


def add_weather_features(df, historical_df):
    df = df.copy()
    observed = historical_df.dropna(subset=["weather_condition"])
    if observed.empty:
        df["weather_condition"] = pd.NA
        return df

    observed_month = pd.to_datetime(observed["date"]).dt.month
    weather_lookup = observed.groupby(observed_month)["weather_condition"].agg(
        lambda values: values.mode().iloc[0]
    )
    df["weather_condition"] = df["month"].map(weather_lookup)
    return df