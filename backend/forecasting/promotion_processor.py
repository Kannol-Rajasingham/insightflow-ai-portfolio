from datetime import date
from math import isfinite

import pandas as pd


def apply_promotions(future_df, promotions):
    future_df = future_df.copy()
    if promotions is None:
        return future_df
    if not isinstance(promotions, list) or len(promotions) > 100:
        raise ValueError("Promotions must be a list with at most 100 entries.")

    product_ids = future_df["product_id"].astype(str)
    known_products = set(product_ids)
    dates = future_df["date"]
    first_day, last_day = dates.min().date(), dates.max().date()
    scheduled = {}
    future_df["discount_percentage"] = future_df["discount_percentage"].astype(float)

    for index, promo in enumerate(promotions, start=1):
        try:
            product_id = str(promo["product_id"])
            start_date = date.fromisoformat(promo["start_date"])
            end_date = date.fromisoformat(promo["end_date"])
            discount = float(promo["discount_percentage"])
        except (KeyError, TypeError, ValueError, OverflowError):
            raise ValueError(f"Promotion {index} requires a product, ISO dates, and a numeric discount.") from None

        if product_id not in known_products:
            raise ValueError(f"Promotion {index} refers to a product outside the forecast dataset.")
        if not isfinite(discount) or not 0 < discount <= 100:
            raise ValueError(f"Promotion {index} discount must be greater than 0 and at most 100.")
        if start_date > end_date:
            raise ValueError(f"Promotion {index} ends before it starts.")
        if end_date < first_day or start_date > last_day:
            raise ValueError(f"Promotion {index} must overlap the forecast period ({first_day} through {last_day}).")

        product_schedule = scheduled.setdefault(product_id, [])
        if any(start_date <= end and end_date >= start for start, end in product_schedule):
            raise ValueError(f"Promotion {index} overlaps an existing promotion for the same product.")
        product_schedule.append((start_date, end_date))

        mask = product_ids.eq(product_id) & dates.between(
            pd.Timestamp(max(first_day, start_date)), pd.Timestamp(min(last_day, end_date))
        )
        future_df.loc[mask, "promotion"] = 1
        future_df.loc[mask, "discount_percentage"] = discount

    return future_df
