# routes/docs.py
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.utils.google_api import get_docs_service
from app.utils.ai import generate_summary
from typing import Optional, List
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

class CreateDocumentRequest(BaseModel):
    title: str
    content: Optional[str] = ""

class AIAssistRequest(BaseModel):
    content: str
    task: str  # 'improve', 'continue', 'summarize', 'grammar'

class DocumentUpdateRequest(BaseModel):
    content: str

@router.post("/create")
def create_document(request: Request, doc_data: CreateDocumentRequest):
    """
    Create a new Google Doc
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if not user_data['access_token']:
            raise HTTPException(status_code=401, detail="No access token found")
        
        service = get_docs_service(user_data)
        
        # Create a new document
        document = service.documents().create(body={'title': doc_data.title}).execute()
        
        # Add initial content if provided
        if doc_data.content:
            requests_body = [{
                "insertText": {
                    "location": {"index": 1},
                    "text": doc_data.content
                }
            }]
            service.documents().batchUpdate(
                documentId=document['documentId'],
                body={"requests": requests_body}
            ).execute()
        
        return {
            "status": "success",
            "document_id": document['documentId'],
            "title": doc_data.title,
            "url": f"https://docs.google.com/document/d/{document['documentId']}/edit"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create document: {str(e)}")

@router.get("/list")
def list_documents(request: Request):
    """
    List user's Google Docs
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if not user_data['access_token']:
            raise HTTPException(status_code=401, detail="No access token found")
        
        # Note: Google Docs API doesn't have a direct "list documents" endpoint
        # We'd typically use Google Drive API for this, but for now return mock data
        return {
            "documents": [
                {
                    "id": "sample_doc_1",
                    "title": "My Document",
                    "created": "2024-01-15",
                    "modified": "2024-01-16",
                    "url": "https://docs.google.com/document/d/sample_doc_1/edit"
                }
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list documents: {str(e)}")

@router.post("/ai-assist")
def ai_assist(request: Request, assist_data: AIAssistRequest):
    """
    Get AI assistance for writing tasks
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        if assist_data.task == "improve":
            prompt = f"Improve the following text for clarity, grammar, and style:\n\n{assist_data.content}"
        elif assist_data.task == "continue":
            prompt = f"Continue writing the following text in the same style and tone:\n\n{assist_data.content}"
        elif assist_data.task == "summarize":
            prompt = f"Provide a concise summary of the following text:\n\n{assist_data.content}"
        elif assist_data.task == "grammar":
            prompt = f"Fix grammar and spelling errors in the following text:\n\n{assist_data.content}"
        else:
            prompt = f"Help with the following text: {assist_data.content}"
        
        suggestion = generate_summary(prompt)
        
        return {
            "status": "success",
            "task": assist_data.task,
            "original": assist_data.content,
            "suggestion": suggestion
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI assistance failed: {str(e)}")

@router.post("/suggest")
def suggest_text(request: Request, doc_id: str, prompt: str):
    """
    Generate an AI suggestion for a Google Doc.
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        suggestion = generate_summary(prompt)
        return {"suggestion": suggestion}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

@router.post("/push/{doc_id}")
def push_text(doc_id: str, request: Request, content_data: DocumentUpdateRequest):
    """
    Push text content directly into a Google Doc at index 1.
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if not user_data['access_token']:
            raise HTTPException(status_code=401, detail="No access token found")
        
        service = get_docs_service(user_data)
        requests_body = [{
            "insertText": {
                "location": {"index": 1},
                "text": content_data.content
            }
        }]
        service.documents().batchUpdate(
            documentId=doc_id,
            body={"requests": requests_body}
        ).execute()
        return {"status": "Content pushed to Google Doc"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pushing to Google Doc failed: {str(e)}")
