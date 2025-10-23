# routes/calendar.py
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from datetime import datetime, timedelta
import json
import re
from typing import Optional, List
from app.utils.google_api import get_calendar_service

router = APIRouter()

class AddEventRequest(BaseModel):
    title: str
    date: str  # e.g., "2025-10-19" or "tomorrow"
    time: str  # e.g., "2pm" or "14:00"
    duration: Optional[int] = 60  # minutes, default 1 hour

class AddTaskRequest(BaseModel):
    title: str
    due_date: Optional[str] = None  # e.g., "2025-10-19" or "today"
    due_time: Optional[str] = None  # e.g., "14:00" or "2:00 PM"
    priority: Optional[str] = "medium"  # low, medium, high

class UpdateTaskRequest(BaseModel):
    title: Optional[str] = None
    due_date: Optional[str] = None
    due_time: Optional[str] = None
    priority: Optional[str] = None
    completed: Optional[bool] = None

@router.post("/add_event")
def add_event(request: Request, event_data: AddEventRequest):
    """
    Add a new event to the user's calendar (simulated for now)
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        # Parse the date
        if event_data.date.lower() == "tomorrow":
            event_date = datetime.now() + timedelta(days=1)
        elif event_data.date.lower() == "today":
            event_date = datetime.now()
        else:
            # Try to parse date like "2025-10-19" or "october 19"
            try:
                event_date = datetime.strptime(event_data.date, "%Y-%m-%d")
            except ValueError:
                # For now, default to tomorrow if we can't parse
                event_date = datetime.now() + timedelta(days=1)

        # Parse the time
        time_str = event_data.time.lower().replace(" ", "")
        if "pm" in time_str or "am" in time_str:
            # Parse 12-hour format
            time_str = time_str.replace("pm", " PM").replace("am", " AM")
            try:
                time_obj = datetime.strptime(time_str.strip(), "%I %p").time()
            except ValueError:
                try:
                    time_obj = datetime.strptime(time_str.strip(), "%I:%M %p").time()
                except ValueError:
                    time_obj = datetime.strptime("2:00 PM", "%I:%M %p").time()  # default
        else:
            # Parse 24-hour format
            try:
                if ":" not in time_str:
                    time_str = time_str + ":00"
                time_obj = datetime.strptime(time_str, "%H:%M").time()
            except ValueError:
                time_obj = datetime.strptime("14:00", "%H:%M").time()  # default

        # Combine date and time
        start_datetime = datetime.combine(event_date.date(), time_obj)
        end_datetime = start_datetime + timedelta(minutes=event_data.duration)

        # For now, we'll simulate adding to calendar (store in session or database)
        # In a real implementation, you'd integrate with Google Calendar API
        
        # Store the event (simplified - you could use the database)
        if "calendar_events" not in request.session:
            request.session["calendar_events"] = []
        
        new_event = {
            "title": event_data.title,
            "start": start_datetime.isoformat(),
            "end": end_datetime.isoformat(),
            "created_at": datetime.now().isoformat()
        }
        
        request.session["calendar_events"].append(new_event)

        return {
            "status": "success",
            "message": f"Added '{event_data.title}' on {start_datetime.strftime('%B %d, %Y')} at {start_datetime.strftime('%I:%M %p')}",
            "event": new_event
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add event: {str(e)}")

@router.post("/add_task")
def add_task(request: Request, task_data: AddTaskRequest):
    """
    Add a new task/reminder to Google Calendar
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        # Get user tokens from session
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if not user_data['access_token']:
            # Fallback to session storage
            if "tasks" not in request.session:
                request.session["tasks"] = []
            
            new_task = {
                "id": f"task_{datetime.now().timestamp()}",
                "title": task_data.title,
                "due_date": task_data.due_date or "Today",
                "priority": task_data.priority,
                "completed": False,
                "created_at": datetime.now().isoformat()
            }
            
            request.session["tasks"].append(new_task)
            return {"status": "success", "message": f"Added task '{task_data.title}'", "task": new_task}
        
        # Get calendar service
        service = get_calendar_service(user_data)
        
        # Parse due date
        if task_data.due_date:
            if task_data.due_date.lower() == "today":
                due_date = datetime.now().date()
            elif task_data.due_date.lower() == "tomorrow":
                due_date = (datetime.now() + timedelta(days=1)).date()
            else:
                try:
                    due_date = datetime.strptime(task_data.due_date, "%Y-%m-%d").date()
                except ValueError:
                    due_date = datetime.now().date()
        else:
            due_date = datetime.now().date()
        
        # Create event for the task (timed or all-day)
        if task_data.due_time:
            # Parse time
            try:
                if ":" in task_data.due_time:
                    time_obj = datetime.strptime(task_data.due_time, "%H:%M").time()
                else:
                    time_obj = datetime.strptime(f"{task_data.due_time}:00", "%H:%M").time()
                
                start_datetime = datetime.combine(due_date, time_obj)
                end_datetime = start_datetime + timedelta(hours=1)  # 1 hour duration
                
                event = {
                    'summary': f"📋 {task_data.title}",
                    'start': {
                        'dateTime': start_datetime.isoformat(),
                        'timeZone': 'America/New_York',  # You can make this configurable
                    },
                    'end': {
                        'dateTime': end_datetime.isoformat(),
                        'timeZone': 'America/New_York',
                    },
                    'description': f"Priority: {task_data.priority}\nCreated as task/reminder",
                }
            except ValueError:
                # Fall back to all-day if time parsing fails
                event = {
                    'summary': f"📋 {task_data.title}",
                    'start': {'date': due_date.isoformat()},
                    'end': {'date': due_date.isoformat()},
                    'description': f"Priority: {task_data.priority}\nCreated as task/reminder",
                }
        else:
            # All-day event
            event = {
                'summary': f"📋 {task_data.title}",
                'start': {'date': due_date.isoformat()},
                'end': {'date': due_date.isoformat()},
                'description': f"Priority: {task_data.priority}\nCreated as task/reminder",
            }
        
        # Add to Google Calendar
        event = service.events().insert(calendarId='primary', body=event).execute()
        
        return {
            "status": "success", 
            "message": f"Added task '{task_data.title}' to Google Calendar",
            "task": {
                "id": event['id'],
                "title": task_data.title,
                "due_date": due_date.isoformat(),
                "priority": task_data.priority,
                "completed": False
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add task: {str(e)}")

@router.put("/update_task/{task_id}")
def update_task(task_id: str, request: Request, task_data: UpdateTaskRequest):
    """
    Update an existing task in Google Calendar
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
        
        service = get_calendar_service(user_data)
        
        # Get the existing event
        event = service.events().get(calendarId='primary', eventId=task_id).execute()
        
        # Update fields if provided
        if task_data.title:
            event['summary'] = f"📋 {task_data.title}"
        
        if task_data.due_date or task_data.due_time:
            # Parse new date/time
            if task_data.due_date:
                if task_data.due_date.lower() == "today":
                    due_date = datetime.now().date()
                elif task_data.due_date.lower() == "tomorrow":
                    due_date = (datetime.now() + timedelta(days=1)).date()
                else:
                    try:
                        due_date = datetime.strptime(task_data.due_date, "%Y-%m-%d").date()
                    except ValueError:
                        due_date = datetime.now().date()
            else:
                # Keep existing date
                existing_start = event['start']
                if 'date' in existing_start:
                    due_date = datetime.fromisoformat(existing_start['date']).date()
                else:
                    due_date = datetime.fromisoformat(existing_start['dateTime']).date()
            
            if task_data.due_time:
                # Convert to timed event
                try:
                    if ":" in task_data.due_time:
                        time_obj = datetime.strptime(task_data.due_time, "%H:%M").time()
                    else:
                        time_obj = datetime.strptime(f"{task_data.due_time}:00", "%H:%M").time()
                    
                    start_datetime = datetime.combine(due_date, time_obj)
                    end_datetime = start_datetime + timedelta(hours=1)
                    
                    event['start'] = {
                        'dateTime': start_datetime.isoformat(),
                        'timeZone': 'America/New_York',
                    }
                    event['end'] = {
                        'dateTime': end_datetime.isoformat(),
                        'timeZone': 'America/New_York',
                    }
                except ValueError:
                    # Keep as all-day if time parsing fails
                    event['start'] = {'date': due_date.isoformat()}
                    event['end'] = {'date': due_date.isoformat()}
            else:
                # Keep or convert to all-day
                event['start'] = {'date': due_date.isoformat()}
                event['end'] = {'date': due_date.isoformat()}
        
        if task_data.priority:
            # Update description with new priority
            description = event.get('description', '')
            if 'Priority:' in description:
                description = re.sub(r'Priority: \w+', f'Priority: {task_data.priority}', description)
            else:
                description += f"\nPriority: {task_data.priority}"
            event['description'] = description
        
        # Update the event in Google Calendar
        updated_event = service.events().update(
            calendarId='primary',
            eventId=task_id,
            body=event
        ).execute()
        
        return {
            "status": "success",
            "message": f"Updated task '{event['summary'].replace('📋 ', '')}'",
            "task": updated_event
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update task: {str(e)}")

@router.delete("/delete_task/{task_id}")
def delete_task(task_id: str, request: Request):
    """
    Delete a task from Google Calendar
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
        
        service = get_calendar_service(user_data)
        
        # Delete the event
        service.events().delete(calendarId='primary', eventId=task_id).execute()
        
        return {"status": "success", "message": "Task deleted successfully"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete task: {str(e)}")

@router.get("/tasks")
def get_tasks(request: Request):
    """
    Get user's tasks from Google Calendar (events with task emoji) and session
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        tasks = []
        
        # Get from Google Calendar first
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if user_data['access_token']:
            service = get_calendar_service(user_data)
            
            # Get events from 7 days ago to 30 days in the future
            start_time = (datetime.utcnow() - timedelta(days=7)).isoformat() + 'Z'
            end_time = (datetime.utcnow() + timedelta(days=30)).isoformat() + 'Z'
            
            events_result = service.events().list(
                calendarId='primary',
                timeMin=start_time,
                timeMax=end_time,
                maxResults=50,
                singleEvents=True,
                orderBy='startTime'
            ).execute()
            
            events = events_result.get('items', [])
            
            # Filter for task-like events (those with 📋 emoji or created as tasks)
            for event in events:
                summary = event.get('summary', '')
                description = event.get('description', '')
                
                if '📋' in summary or 'Created as task/reminder' in description:
                    start_date = event['start'].get('date')
                    start_datetime = event['start'].get('dateTime')
                    
                    if start_date or start_datetime:
                        # Parse priority from description
                        priority = 'medium'
                        if 'Priority: high' in description:
                            priority = 'high'
                        elif 'Priority: low' in description:
                            priority = 'low'
                        
                        # Determine if it's a timed event
                        if start_datetime:
                            dt = datetime.fromisoformat(start_datetime.replace('Z', '+00:00'))
                            due_date = dt.date().isoformat()
                            due_time = dt.time().strftime('%H:%M')
                        else:
                            due_date = start_date
                            due_time = None
                        
                        task = {
                            'id': event['id'],
                            'title': summary.replace('📋 ', ''),
                            'dueDate': due_date,
                            'dueTime': due_time,
                            'completed': False,
                            'priority': priority
                        }
                        tasks.append(task)
        
        # Also get session-stored tasks as fallback
        session_tasks = request.session.get("tasks", [])
        for task in session_tasks:
            tasks.append({
                'id': task['id'],
                'title': task['title'],
                'dueDate': task.get('due_date', 'Today'),
                'completed': task.get('completed', False),
                'priority': task.get('priority', 'medium')
            })
        
        return {'tasks': tasks}
        
    except Exception as e:
        # Fallback to session tasks only
        session_tasks = request.session.get("tasks", [])
        formatted_tasks = []
        for task in session_tasks:
            formatted_tasks.append({
                'id': task['id'],
                'title': task['title'],
                'dueDate': task.get('due_date', 'Today'),
                'completed': task.get('completed', False),
                'priority': task.get('priority', 'medium')
            })
        return {'tasks': formatted_tasks}

@router.get("/events")
def get_events(request: Request):
    """
    Get user's calendar events from Google Calendar
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        # Get user tokens from session
        user_data = {
            'access_token': request.session.get("access_token"),
            'refresh_token': request.session.get("refresh_token")
        }
        
        if not user_data['access_token']:
            raise HTTPException(status_code=401, detail="No access token found")
        
        # Get calendar service
        service = get_calendar_service(user_data)
        
        # Get events from now to 30 days in the future
        now = datetime.utcnow().isoformat() + 'Z'  # 'Z' indicates UTC time
        end_time = (datetime.utcnow() + timedelta(days=30)).isoformat() + 'Z'
        
        events_result = service.events().list(
            calendarId='primary',
            timeMin=now,
            timeMax=end_time,
            maxResults=50,
            singleEvents=True,
            orderBy='startTime'
        ).execute()
        
        events = events_result.get('items', [])
        
        # Format events for our frontend
        formatted_events = []
        for event in events:
            start = event['start'].get('dateTime', event['start'].get('date'))
            end = event['end'].get('dateTime', event['end'].get('date'))
            
            formatted_event = {
                'id': event['id'],
                'title': event.get('summary', 'No title'),
                'start': start,
                'end': end,
                'description': event.get('description', ''),
                'location': event.get('location', ''),
                'completed': False,  # Calendar events aren't "completed" like tasks
                'priority': 'medium'  # Default priority for calendar events
            }
            formatted_events.append(formatted_event)
        
        return {'events': formatted_events}
        
    except Exception as e:
        # Fallback to session-stored events if Google Calendar fails
        events = request.session.get("calendar_events", [])
    
    return {
        "events": events,
        "count": len(events)
    }
