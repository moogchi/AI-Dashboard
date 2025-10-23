# models/stock.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class StockItem(BaseModel):
    user_id: str = Field(..., description="ID of the user who added this stock")
    ticker: str = Field(..., description="Stock ticker symbol")
    last_price: Optional[float] = Field(None, description="Most recent stock price")
    last_change_percent: Optional[float] = Field(None, description="Most recent change %")
    created_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
