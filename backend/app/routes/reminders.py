# routes/reminders.py
from fastapi import APIRouter
from app.utils.google_api import get_tasks_service

router = APIRouter()

@router.get("/tasks")
def get_tasks(user_id: str):
    service = get_tasks_service(user_id)
    tasks = service.tasks().list(tasklist='@default').execute()
    return tasks.get('items', [])

@router.post("/add")
def add_task(user_id: str, title: str):
    service = get_tasks_service(user_id)
    task = {"title": title}
    service.tasks().insert(tasklist='@default', body=task).execute()
    return {"status": "Task added"}
