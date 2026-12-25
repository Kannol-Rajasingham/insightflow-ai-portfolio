import pandas as pd

from services.analytics_service import compute_analytics


def test_revenue_trend_keeps_years_separate_and_sorted():
    data = pd.DataFrame(
        {
            "date": ["2024-01-15", "2023-01-15", "2024-02-15"],
            "revenue": [40, 20, 30],
            "category": ["A", "A", "B"],
            "product_name": ["One", "One", "Two"],
        }
    )

    analytics = compute_analytics(data)

    assert analytics["chart_data"] == [
        {"month": "2023-01", "revenue": 20},
        {"month": "2024-01", "revenue": 40},
        {"month": "2024-02", "revenue": 30},
    ]
