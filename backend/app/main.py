# main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from app.routes import gemini, calendar, email, web, docs, reminders, stock, dashboard, weather
from app.auth import router as auth_router
from app.utils.db import init_db
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

# Initialize database
init_db()

# Create FastAPI app
app = FastAPI(title="Agent AI Dashboard", version="1.0")

# Add session middleware
app.add_middleware(SessionMiddleware, secret_key=os.getenv("SECRET_KEY", "your-secret-key-here"))

# Enable CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router, prefix="/auth")
app.include_router(dashboard.router, prefix="/dashboard")
app.include_router(weather.router, prefix="/weather")
app.include_router(gemini.router, prefix="/gemini")
app.include_router(calendar.router, prefix="/calendar")
app.include_router(email.router, prefix="/email")
app.include_router(web.router, prefix="/web")
app.include_router(docs.router, prefix="/docs")
app.include_router(reminders.router, prefix="/reminders")
app.include_router(stock.router, prefix="/stock")
