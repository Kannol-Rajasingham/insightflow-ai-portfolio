import pandas as pd


def prepare_model_input(df, feature_columns):
    return pd.get_dummies(df).reindex(columns=feature_columns, fill_value=0)