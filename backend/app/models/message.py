# models/message.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class Message(BaseModel):
    id: Optional[int] = Field(None, description="Auto-generated message ID")
    user_id: str = Field(..., description="ID of the user who sent/received the message")
    role: str = Field(..., description="Role of the message sender: 'user' or 'ai'")
    content: str = Field(..., description="Message content")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Time the message was created")
