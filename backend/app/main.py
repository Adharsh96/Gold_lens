from pathlib import Path

import pandas as pd
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai_agent import ask_ai
from app.analytics import build_analytics, monthly_summary, process_transactions
from app.database import get_db, init_db
from app.models import Transaction
from app.tools import transactions_to_df


UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="GoldLens AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AskRequest(BaseModel):
    question: str


@app.on_event("startup")
def on_startup():
    init_db()


def read_upload(file_path, suffix):
    if suffix == ".csv":
        return pd.read_csv(file_path)
    if suffix in {".xlsx", ".xls"}:
        return pd.read_excel(file_path)
    raise HTTPException(status_code=400, detail="Only CSV and Excel files are supported.")


def serialize_transaction(row):
    return {
        "id": row.id,
        "date": row.date.isoformat() if row.date else None,
        "merchant": row.merchant,
        "amount": row.amount,
        "category": row.category,
        "is_gold": row.is_gold,
        "gst": row.gst,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "GoldLens AI"}


@app.post("/upload")
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    suffix = Path(file.filename).suffix.lower()
    if suffix not in {".csv", ".xlsx", ".xls"}:
        raise HTTPException(status_code=400, detail="Upload a .csv, .xlsx, or .xls file.")

    safe_name = Path(file.filename).name
    file_path = UPLOAD_DIR / safe_name
    file_path.write_bytes(await file.read())

    try:
        raw_df = read_upload(file_path, suffix)
        df = process_transactions(raw_df)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    db.query(Transaction).delete()
    for _, row in df.iterrows():
        db.add(
            Transaction(
                date=row["date"],
                merchant=row["merchant"],
                amount=float(row["amount"]),
                category=row["category"],
                is_gold=bool(row["is_gold"]),
                gst=float(row["gst"]),
            )
        )
    db.commit()

    return {
        "message": "File processed successfully.",
        "rows": int(len(df)),
        "columns": list(df.columns),
        "analytics": build_analytics(df),
        "preview": df.head(8).to_dict(orient="records"),
    }


@app.get("/analytics")
def analytics():
    return build_analytics(transactions_to_df())


@app.get("/transactions")
def transactions(db: Session = Depends(get_db)):
    rows = db.query(Transaction).order_by(Transaction.date.desc().nullslast()).all()
    return [serialize_transaction(row) for row in rows]


@app.get("/monthly-summary")
def monthly():
    return monthly_summary(transactions_to_df())


@app.post("/ask-ai")
def ask(request: AskRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question is required.")
    return ask_ai(request.question)

