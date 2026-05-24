import pandas as pd

from app.analytics import build_analytics, monthly_summary
from app.database import SessionLocal
from app.models import Transaction


def transactions_to_df():
    db = SessionLocal()
    try:
        rows = db.query(Transaction).all()
        return pd.DataFrame(
            [
                {
                    "date": row.date,
                    "merchant": row.merchant,
                    "amount": row.amount,
                    "category": row.category,
                    "is_gold": row.is_gold,
                    "gst": row.gst,
                }
                for row in rows
            ]
        )
    finally:
        db.close()


def require_data(df):
    if df.empty:
        return {"message": "No transactions have been uploaded yet."}
    return None


def get_total_investment():
    df = transactions_to_df()
    empty = require_data(df)
    if empty:
        return empty
    return {"total_investment": round(float(df[df["is_gold"] == True]["amount"].sum()), 2)}


def calculate_total_gst():
    df = transactions_to_df()
    empty = require_data(df)
    if empty:
        return empty
    return {"total_gst": round(float(df[df["is_gold"] == True]["gst"].sum()), 2)}


def monthly_spending():
    df = transactions_to_df()
    empty = require_data(df)
    if empty:
        return empty
    return {"monthly_spending": monthly_summary(df)}


def highest_purchase_month():
    df = transactions_to_df()
    empty = require_data(df)
    if empty:
        return empty
    monthly = monthly_summary(df)
    highest = max(monthly, key=lambda item: item["gold_amount"], default=None)
    return {"highest_purchase_month": highest}


def investment_summary():
    df = transactions_to_df()
    empty = require_data(df)
    if empty:
        return empty
    return build_analytics(df)


def generate_report():
    summary = investment_summary()
    if "message" in summary:
        return summary
    highest = summary.get("highest_investment_month") or {}
    return {
        "report": {
            "total_investment": summary["total_investment"],
            "total_gst": summary["total_gst"],
            "average_investment": summary["average_investment"],
            "highest_month": highest.get("month", "N/A"),
            "gold_transactions": summary["gold_transaction_count"],
            "all_transactions": summary["transaction_count"],
        }
    }


TOOL_REGISTRY = {
    "get_total_investment": get_total_investment,
    "calculate_total_gst": calculate_total_gst,
    "monthly_spending": monthly_spending,
    "highest_purchase_month": highest_purchase_month,
    "investment_summary": investment_summary,
    "generate_report": generate_report,
}


OLLAMA_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    }
    for name, description in {
        "get_total_investment": "Return total gold investment from uploaded transactions.",
        "calculate_total_gst": "Return total GST paid on gold transactions.",
        "monthly_spending": "Return monthly total, gold spending, and GST trends.",
        "highest_purchase_month": "Return the month with highest gold investment.",
        "investment_summary": "Return complete analytics summary for the dashboard.",
        "generate_report": "Return a compact portfolio-style spending report.",
    }.items()
]

