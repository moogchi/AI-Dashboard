# auth.py
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from google_auth_oauthlib.flow import Flow
from google.oauth2 import id_token
from google.auth.transport import requests
import os
from dotenv import load_dotenv
from app.utils.db import save_user_tokens  # your DB helper

load_dotenv()

router = APIRouter()

# -----------------------------
# OAuth setup
# -----------------------------
SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar",  # Full calendar access (read/write)
    "https://www.googleapis.com/auth/tasks",     # Full tasks access (read/write)
]

REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/callback")
CREDENTIALS_FILE = os.getenv("GOOGLE_CREDENTIALS_FILE", "credentials/credentials.json")

# -----------------------------
# Step 1: Redirect user to Google login
# -----------------------------
@router.get("/login")
def login():
    try:
        flow = Flow.from_client_secrets_file(
            CREDENTIALS_FILE,
            scopes=SCOPES,
            redirect_uri=REDIRECT_URI
        )
        auth_url, state = flow.authorization_url(
            access_type="offline",  # ensures we get a refresh token
            include_granted_scopes="true"
        )
        return {"url": auth_url, "state": state}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start OAuth flow: {str(e)}")

# -----------------------------
# Step 2: Google redirects back here
# -----------------------------
@router.get("/callback")
def callback(request: Request):
    try:
        code = request.query_params.get("code")
        if not code:
            raise HTTPException(status_code=400, detail="Missing 'code' parameter")

        flow = Flow.from_client_secrets_file(
            CREDENTIALS_FILE,
            scopes=SCOPES,
            redirect_uri=REDIRECT_URI
        )
        flow.fetch_token(code=code)
        credentials = flow.credentials

        # Decode the user's Google identity (who they are)
        id_info = id_token.verify_oauth2_token(
            credentials.id_token,
            requests.Request(),
            os.getenv("GOOGLE_CLIENT_ID")
        )

        user_id = id_info["sub"]  # unique Google account ID
        email = id_info.get("email")
        name = id_info.get("name")
        picture = id_info.get("picture")

        # Save the tokens securely in your DB
        save_user_tokens(
            user_id=user_id,
            access_token=credentials.token,
            refresh_token=credentials.refresh_token,
            email=email,
            name=name,
            picture=picture
        )

        # Store user session
        request.session["user_id"] = user_id
        request.session["access_token"] = credentials.token
        request.session["refresh_token"] = credentials.refresh_token

        # Redirect to frontend (e.g., your React dashboard)
        frontend_url = os.getenv("FRONTEND_REDIRECT_AFTER_AUTH", "http://localhost:3001")
        redirect_url = f"{frontend_url}?auth=success"
        print(f"Redirecting to: {redirect_url}")  # Debug log
        return RedirectResponse(url=redirect_url, status_code=302)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OAuth callback failed: {str(e)}")

# -----------------------------
# Step 3: Get current user info
# -----------------------------
@router.get("/me")
def get_current_user(request: Request):
    try:
        # In a real app, you'd check session/JWT token
        # For now, let's get user from session or database
        user_id = request.session.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Not authenticated")
        
        # Get user data from database
        from app.utils.db import get_user_by_id
        user = get_user_by_id(user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return {
            "name": user.get("name"),
            "email": user.get("email"),
            "avatar": user.get("picture", f"https://ui-avatars.com/api/?name={user.get('name', 'User')}&background=random")
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail="Authentication required")

# -----------------------------
# Step 4: Logout
# -----------------------------
@router.post("/logout")
def logout(request: Request):
    try:
        request.session.clear()
        return {"message": "Logged out successfully"}
    except Exception as e:
        return {"message": "Logged out"}
