import numpy as np
import pandas as pd


def compute_analytics(df: pd.DataFrame) -> dict:
    df = df.copy()
    if "revenue" not in df:
        raise ValueError("Missing required column: revenue.")
    df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce").astype(float)
    if not np.isfinite(df["revenue"]).all() or not np.isfinite(df["revenue"].abs().sum()):
        raise ValueError("Column 'revenue' must contain finite values within the supported range.")

    total_revenue = float(df["revenue"].sum())
    total_products = float(df["units_sold"].sum()) if "units_sold" in df else len(df)
    if not np.isfinite(total_products):
        raise ValueError("Total units sold exceeds the supported numeric range.")
    if float(total_products).is_integer():
        total_products = int(total_products)

    average_revenue = round(float(df["revenue"].mean()), 2)
    unit_revenue = round(total_revenue / total_products, 2) if total_products else None
    df["date"] = pd.to_datetime(df["date"])

    monthly_sales = df.groupby(df["date"].dt.to_period("M"))["revenue"].sum().reset_index()
    monthly_sales["month"] = monthly_sales["date"].astype(str)
    chart_data = monthly_sales[["month", "revenue"]].to_dict("records")

    category_sales = df.groupby("category")["revenue"].sum().reset_index()
    top_category = category_sales.loc[category_sales["revenue"].idxmax(), "category"]

    product_column = "product_name" if "product_name" in df else "product"
    product_sales = df.groupby([product_column, "category"])["revenue"].sum().reset_index()
    top_products = product_sales.nlargest(20, "revenue").to_dict("records")

    return {
        "total_revenue": total_revenue,
        "total_products": total_products,
        "average_revenue": average_revenue,
        "average_unit_revenue": unit_revenue,
        "top_category": top_category,
        "insights": [
            f"Top category is {top_category}.",
            f"Average revenue per sales row is {average_revenue}.",
            f"Total units sold: {total_products}.",
        ],
        "chart_data": chart_data,
        "category_data": category_sales.to_dict("records"),
        "top_products": top_products,
    }


def analytics_to_camel(analytics: dict) -> dict:
    return {
        "totalRevenue": analytics["total_revenue"],
        "totalProducts": analytics["total_products"],
        "averageRevenue": analytics["average_revenue"],
        "averageUnitRevenue": analytics["average_unit_revenue"],
        "topCategory": analytics["top_category"],
        "insights": analytics["insights"],
        "chartData": analytics["chart_data"],
        "categoryData": analytics["category_data"],
        "topProducts": analytics["top_products"],
    }