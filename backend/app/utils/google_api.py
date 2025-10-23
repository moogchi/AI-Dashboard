# utils/google_api.py
import os
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials
from google.auth.exceptions import RefreshError
from dotenv import load_dotenv

load_dotenv()

CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
TOKEN_URI = "https://oauth2.googleapis.com/token"

def get_service(user: dict, api_name: str, api_version: str):
    """
    Generic helper to create a Google API service with automatic token refresh.
    
    Args:
        user: dict with 'access_token' and 'refresh_token'
        api_name: e.g., 'gmail', 'calendar', 'docs', 'tasks'
        api_version: e.g., 'v1', 'v3'
    """
    try:
        creds = Credentials(
            token=user['access_token'],
            refresh_token=user['refresh_token'],
            token_uri=TOKEN_URI,
            client_id=CLIENT_ID,
            client_secret=CLIENT_SECRET
        )
        
        # Build the service - this will automatically refresh tokens if needed
        service = build(api_name, api_version, credentials=creds)
        
        # If tokens were refreshed, update the user data
        if creds.token != user['access_token']:
            user['access_token'] = creds.token
            # You might want to save updated tokens back to session/database here
        
        return service
    except RefreshError as e:
        raise Exception(f"Token refresh failed: {str(e)}")
    except Exception as e:
        raise Exception(f"Failed to create {api_name} service: {str(e)}")

def get_gmail_service(user: dict):
    return get_service(user, "gmail", "v1")

def get_calendar_service(user: dict):
    return get_service(user, "calendar", "v3")

def get_docs_service(user: dict):
    return get_service(user, "docs", "v1")

def get_tasks_service(user: dict):
    return get_service(user, "tasks", "v1")
