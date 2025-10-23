# routes/web.py
import requests
from fastapi import APIRouter
from app.utils.ai import generate_summary
import os
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
CSE_ID = os.getenv("CSE_ID")

router = APIRouter()

@router.get("/search")
def search(query: str):
    url = f"https://www.googleapis.com/customsearch/v1?q={query}&key={GOOGLE_API_KEY}&cx={CSE_ID}"
    response = requests.get(url)
    response.raise_for_status()  # optional: raises error if request fails
    results = response.json().get("items", [])
    summary = generate_summary("\n".join([f"{r['title']}: {r['snippet']}" for r in results[:5]]))
    return {"results": results, "summary": summary}
