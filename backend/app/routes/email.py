# routes/email.py
from fastapi import APIRouter, HTTPException
from app.utils.google_api import get_gmail_service
from app.utils.ai import generate_summary
from app.utils.db import get_user  # assumes you have a function to fetch user from DB
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

@router.get("/unread")
def get_unread_emails(user_id: str):
    """
    Fetch unread emails for a user and generate AI summaries.
    """
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        service = get_gmail_service(user)
        results = service.users().messages().list(
            userId='me', labelIds=['INBOX', 'UNREAD'], maxResults=10
        ).execute()
        summaries = []

        for msg in results.get('messages', []):
            msg_detail = service.users().messages().get(userId='me', id=msg['id']).execute()
            snippet = msg_detail.get('snippet', '')
            subject = ""
            for header in msg_detail['payload']['headers']:
                if header['name'] == 'Subject':
                    subject = header['value']
                    break
            summaries.append({
                "subject": subject,
                "snippet": snippet,
                "summary": generate_summary(snippet)
            })

        return {"emails": summaries}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
