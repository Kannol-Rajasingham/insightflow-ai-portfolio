import pandas as pd


def generate_recommendations(forecast_rows):
    """
    Simple rules-based recommendations based on forecast rows.
    forecast_rows: list of dicts with keys date, product_id, store_id, forecast_units
    Returns dict of recommendations.
    """
    if not forecast_rows:
        return {}

    df = pd.DataFrame(forecast_rows)

    # fast-growing products: top 5 by total units
    product_totals = df.groupby("product_id")["forecast_units"].sum().reset_index()
    fast_growing = (
        product_totals.sort_values("forecast_units", ascending=False).head(5)["product_id"].tolist()
    )

    # slow-moving: bottom 5
    slow_moving = (
        product_totals.sort_values("forecast_units", ascending=True).head(5)["product_id"].tolist()
    )

    # products at risk of stockouts: if forecast_units for any date > threshold (simple rule)
    date_product = df.groupby(["date", "product_id"])["forecast_units"].sum().reset_index()
    potential_stockouts = (
        date_product[date_product["forecast_units"] > 1000]["product_id"].unique().tolist()
    )

    # suggested promotion candidates: products that are neither top nor fastest but have moderate demand
    median = product_totals["forecast_units"].median()
    promo_candidates = (
        product_totals[
            (product_totals["forecast_units"] > median * 0.5) & (product_totals["forecast_units"] < median * 2)
        ]["product_id"].head(5).tolist()
    )

    recommendations = {
        "fast_growing_products": fast_growing,
        "slow_moving_products": slow_moving,
        "products_at_risk_of_stockout": potential_stockouts,
        "promotion_candidates": promo_candidates,
        "inventory_recommendation": "Increase safety stock for fast-growing products and review slow-moving SKUs for promotions or delisting",
    }

    return recommendations
