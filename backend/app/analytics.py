import re

import pandas as pd


GOLD_MERCHANT_PATTERNS = [
    "google pay gold",
    "gpay gold",
    "mmtc gold",
    "mmtc-pamp",
    "safegold",
    "safe gold",
    "phonepe gold",
    "phone pe gold",
]

COLUMN_ALIASES = {
    "date": {"date", "txn_date", "transaction_date", "payment_date", "created_at"},
    "merchant": {"merchant", "merchant_name", "description", "narration", "payee", "vendor"},
    "amount": {"amount", "txn_amount", "transaction_amount", "value", "debit", "paid_amount"},
    "category": {"category", "type", "expense_category", "transaction_type"},
}


def normalize_column_name(column):
    normalized = str(column).strip().lower()
    normalized = re.sub(r"[^a-z0-9]+", "_", normalized)
    return normalized.strip("_")


def auto_detect_columns(df):
    renamed = {}
    normalized_lookup = {normalize_column_name(column): column for column in df.columns}

    for standard_name, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in normalized_lookup:
                renamed[normalized_lookup[alias]] = standard_name
                break

    return df.rename(columns=renamed)


def normalize_merchant(value):
    merchant = re.sub(r"\s+", " ", str(value or "").strip().lower())
    replacements = {
        "googlepay gold": "google pay gold",
        "gpay gold": "google pay gold",
        "phone pe gold": "phonepe gold",
        "safe gold": "safegold",
        "mmtc pamp": "mmtc-pamp",
    }
    return replacements.get(merchant, merchant).title()


def clean_data(df):
    df = auto_detect_columns(df.copy())
    df.columns = [normalize_column_name(column) for column in df.columns]

    required = {"date", "merchant", "amount"}
    missing = required.difference(df.columns)
    if missing:
        raise ValueError(f"Missing required column(s): {', '.join(sorted(missing))}")

    if "category" not in df.columns:
        df["category"] = "Other"

    df = df.drop_duplicates()
    df["date"] = pd.to_datetime(df["date"], errors="coerce").dt.date
    df["merchant"] = df["merchant"].fillna("").apply(normalize_merchant)
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0).abs()
    df["category"] = df["category"].fillna("Other").astype(str).str.strip().replace("", "Other")

    return df[["date", "merchant", "amount", "category"]]


def detect_gold_transactions(df):
    df = df.copy()
    merchant_text = df["merchant"].astype(str).str.lower()
    category_text = df["category"].astype(str).str.lower()
    pattern = "|".join(re.escape(item) for item in GOLD_MERCHANT_PATTERNS)
    df["is_gold"] = merchant_text.str.contains(pattern, regex=True) | category_text.str.contains("gold")
    df.loc[df["is_gold"], "category"] = "Gold"
    return df


def calculate_gst(df):
    df = df.copy()
    df["gst"] = df["amount"] * 0.03
    return df


def process_transactions(df):
    df = clean_data(df)
    df = detect_gold_transactions(df)
    df = calculate_gst(df)
    return df


def build_analytics(df):
    if df.empty:
        return empty_analytics()

    gold_df = df[df["is_gold"] == True].copy()
    total_investment = float(gold_df["amount"].sum())
    total_gst = float(gold_df["gst"].sum())
    average_investment = float(gold_df["amount"].mean()) if not gold_df.empty else 0

    monthly = monthly_summary(df)
    highest = max(monthly, key=lambda item: item["gold_amount"], default=None)

    gold_total = float(df[df["is_gold"] == True]["amount"].sum())
    other_total = float(df[df["is_gold"] == False]["amount"].sum())

    return {
        "total_investment": round(total_investment, 2),
        "total_gst": round(total_gst, 2),
        "average_investment": round(average_investment, 2),
        "highest_investment_month": highest,
        "gold_vs_other": [
            {"name": "Gold", "value": round(gold_total, 2)},
            {"name": "Other", "value": round(other_total, 2)},
        ],
        "monthly_spending": monthly,
        "transaction_count": int(len(df)),
        "gold_transaction_count": int(len(gold_df)),
    }


def monthly_summary(df):
    if df.empty:
        return []

    working = df.copy()
    working["month"] = pd.to_datetime(working["date"], errors="coerce").dt.strftime("%Y-%m")
    grouped = (
        working.groupby("month", dropna=True)
        .agg(
            total_amount=("amount", "sum"),
            gold_amount=("amount", lambda values: values[working.loc[values.index, "is_gold"] == True].sum()),
            gst=("gst", "sum"),
        )
        .reset_index()
        .sort_values("month")
    )

    return [
        {
            "month": row["month"],
            "total_amount": round(float(row["total_amount"]), 2),
            "gold_amount": round(float(row["gold_amount"]), 2),
            "gst": round(float(row["gst"]), 2),
        }
        for _, row in grouped.iterrows()
    ]


def empty_analytics():
    return {
        "total_investment": 0,
        "total_gst": 0,
        "average_investment": 0,
        "highest_investment_month": None,
        "gold_vs_other": [{"name": "Gold", "value": 0}, {"name": "Other", "value": 0}],
        "monthly_spending": [],
        "transaction_count": 0,
        "gold_transaction_count": 0,
    }

