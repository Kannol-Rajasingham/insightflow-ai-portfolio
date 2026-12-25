from datetime import date, timedelta

import pandas as pd
from dateutil.easter import easter

FIXED_HOLIDAYS = {
    "New Year's Day", "Pre-Christmas", "Christmas Eve", "Christmas Day",
    "Boxing Day", "New Year's Eve",
}


def add_holiday_features(df, holiday_calendar):
    df = df.copy()
    dates = pd.to_datetime(df["date"])
    calendar = holiday_calendar.copy()
    calendar["date"] = pd.to_datetime(calendar["date"]).dt.date
    exact_dates = calendar.drop_duplicates("date").set_index("date")["holiday_name"].to_dict()
    fixed = {
        (day.month, day.day): name
        for day, name in exact_dates.items() if name in FIXED_HOLIDAYS
    }
    observed_names = set(exact_dates.values())
    recurring = {}
    for year in dates.dt.year.unique():
        easter_sunday = easter(int(year))
        november_start = date(int(year), 11, 1)
        thanksgiving = november_start + timedelta(days=(3 - november_start.weekday()) % 7 + 21)
        recurring.update({
            day: name
            for day, name in (
                (easter_sunday - timedelta(days=2), "Good Friday"),
                (easter_sunday, "Easter Sunday"),
                (easter_sunday + timedelta(days=1), "Easter Monday"),
                (thanksgiving, "Thanksgiving"),
            )
            if name in observed_names
        })

    df["date"] = dates
    df["holiday_name"] = dates.dt.date.map(
        lambda day: exact_dates.get(day, recurring.get(day, fixed.get((day.month, day.day))))
    )
    df["holiday"] = df["holiday_name"].notna().astype(int)
    return df
