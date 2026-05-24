from sqlalchemy import Boolean, Column, Date, Float, Integer, String

from app.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=True, index=True)
    merchant = Column(String, nullable=False, default="")
    amount = Column(Float, nullable=False, default=0)
    category = Column(String, nullable=False, default="Other")
    is_gold = Column(Boolean, nullable=False, default=False)
    gst = Column(Float, nullable=False, default=0)

