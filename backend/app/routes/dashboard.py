# dashboard.py
from fastapi import APIRouter, Request, HTTPException
from app.utils.db import get_user_by_id
import sqlite3

router = APIRouter()

@router.get("/stats")
def get_dashboard_stats(request: Request):
    """
    Get dashboard statistics for the authenticated user
    """
    try:
        user_id = request.session.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        # Get basic stats - you can expand this based on your actual data
        # For now, return mock data that matches the frontend expectations
        stats = {
            "emails": 2,  # You can integrate with Gmail API to get real count
            "tasks": 4,   # You can get from your tasks system
            "meetings": 1, # You can get from Google Calendar API
            "stocks": "Portfolio overview"
        }
        
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get dashboard stats: {str(e)}")