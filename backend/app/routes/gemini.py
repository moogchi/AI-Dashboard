# routes/gemini.py
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.utils.ai import generate_chat_response
from app.utils.db import add_message, get_messages, add_to_watchlist, remove_from_watchlist
import os
import re
import requests
import json
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

class GeminiRequest(BaseModel):
    prompt: str

class GeminiResponse(BaseModel):
    response: str
    target_tab: str = "main"  # default tab

@router.post("/ask", response_model=GeminiResponse)
def ask_gemini(request: GeminiRequest, req: Request):
    """
    Process a user prompt with Gemini 2.5 Flash Lite Preview AI, 
    maintain conversation history, detect stock actions, and determine which tab the prompt belongs to.
    """
    user_id = req.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Get conversation history for context
    history = get_messages(user_id, limit=20)
    
    try:
        # Check for stock management commands
        stock_action_result = handle_stock_actions(request.prompt, user_id)
        
        # Check for calendar management commands  
        calendar_action_result = handle_calendar_actions(request.prompt, req)
        
        # Create enhanced prompt for AI that includes action context
        enhanced_prompt = request.prompt
        if stock_action_result:
            enhanced_prompt = f"{request.prompt}\n\n[Stock action executed: {stock_action_result}]"
        if calendar_action_result:
            enhanced_prompt = f"{request.prompt}\n\n[Calendar action executed: {calendar_action_result}]"
        
        # Use the improved chat response with conversation context
        reply = generate_chat_response(history, enhanced_prompt)
        
        # If actions were executed, modify the reply to confirm it
        if stock_action_result:
            reply = f"✅ {stock_action_result}"
        if calendar_action_result:
            reply = f"✅ {calendar_action_result}"
        
        # Save conversation to database
        add_message(user_id, "user", request.prompt)
        add_message(user_id, "assistant", reply)
        
        # Determine target tab based on user prompt
        target_tab = determine_target_tab(request.prompt)
        
        return GeminiResponse(response=reply, target_tab=target_tab)
        
    except Exception as e:
        print(f"Gemini API error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

def handle_stock_actions(prompt: str, user_id: str) -> str:
    """
    Detect and execute stock management actions from user prompts
    """
    prompt_lower = prompt.lower()
    
    # Pattern to detect "add [stock symbol]" commands
    add_patterns = [
        r"add\s+([a-z]{1,10})\s*(?:to\s+(?:my\s+)?(?:watchlist|portfolio))?",  # "add tesla", "add aapl"
        r"buy\s+(\d+(?:\.\d+)?)\s+(?:shares?\s+of\s+)?([a-z]{1,10})",  # "buy 5 shares of tesla"
        r"purchase\s+(\d+(?:\.\d+)?)\s+([a-z]{1,10})",  # "purchase 5 tesla"
        r"(?:track|watch|monitor)\s+([a-z]{1,10})",  # "track tesla"
        # Natural language patterns
        r"add\s+(\w+)\s+(?:shares?\s+of\s+|stocks?\s+of\s+)(\w+)",  # "add two stocks of apple"
        r"(?:add|buy)\s+(\d+)\s+(?:shares?\s+of\s+|stocks?\s+of\s+)?(?:apple|aapl|tesla|tsla)",  # specific stocks
        r"(?:add|buy)\s+(\w+)\s+(?:shares?\s+of\s+|stocks?\s+of\s+)?(?:apple|aapl|tesla|tsla)",  # "add two apple"
    ]
    
    # Pattern to detect stock removal
    remove_patterns = [
        r"remove\s+([A-Z]{1,5})\s+(?:from\s+(?:my\s+)?(?:watchlist|portfolio))?",
        r"delete\s+([A-Z]{1,5})",
        r"(?:stop\s+tracking|unwatch)\s+([A-Z]{1,5})",
    ]
    
    # Check for add commands
    for pattern in add_patterns:
        match = re.search(pattern, prompt.lower())
        if match:
            # Handle specific company names (Apple, Tesla, etc.)
            if any(word in prompt_lower for word in ["apple", "tesla", "google", "microsoft", "amazon"]):
                groups = match.groups()
                
                # Determine company and symbol
                company_symbols = {
                    "apple": "AAPL", "aapl": "AAPL",
                    "google": "GOOGL", "googl": "GOOGL", 
                    "microsoft": "MSFT", "msft": "MSFT",
                    "tesla": "TSLA", "tsla": "TSLA",
                    "amazon": "AMZN", "amzn": "AMZN"
                }
                
                # Find the company name in the prompt
                symbol = None
                for company, ticker in company_symbols.items():
                    if company in prompt_lower:
                        symbol = ticker
                        break
                
                if not symbol:
                    continue
                
                # Get quantity if specified
                quantity = 1  # default
                if groups and len(groups) >= 1:
                    quantity_str = groups[0]
                    
                    # Convert text numbers to digits
                    number_words = {
                        "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
                        "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10
                    }
                    
                    if quantity_str.lower() in number_words:
                        quantity = number_words[quantity_str.lower()]
                    else:
                        try:
                            quantity = float(quantity_str)
                        except:
                            quantity = 1
                
                try:
                    # Get current stock price to use as purchase price
                    import yfinance as yf
                    ticker = yf.Ticker(symbol)
                    current_price = ticker.history(period="1d")['Close'].iloc[-1]
                    add_to_watchlist(user_id, symbol, quantity, float(current_price))
                    return f"Added {quantity} shares of {symbol}"
                except Exception as e:
                    return f"Failed to add {symbol}: {str(e)}"
                    
            elif "buy" in pattern or "purchase" in pattern:
                # Handle quantity-based additions with specific symbols
                groups = match.groups()
                if len(groups) >= 2:
                    try:
                        quantity = float(groups[0])
                        symbol = groups[1].upper()
                        
                        # Get current stock price
                        import yfinance as yf
                        ticker = yf.Ticker(symbol)
                        current_price = ticker.history(period="1d")['Close'].iloc[-1]
                        add_to_watchlist(user_id, symbol, quantity, float(current_price))
                        return f"Added {quantity} shares of {symbol}"
                    except Exception as e:
                        return f"Failed to add stock: {str(e)}"
            else:
                # Simple add to watchlist - try to extract symbol
                groups = match.groups()
                if groups:
                    symbol_text = groups[0].lower()
                    
                    # Map common names to symbols
                    company_symbols = {
                        "apple": "AAPL", "aapl": "AAPL",
                        "google": "GOOGL", "googl": "GOOGL", 
                        "microsoft": "MSFT", "msft": "MSFT",
                        "tesla": "TSLA", "tsla": "TSLA",
                        "amazon": "AMZN", "amzn": "AMZN"
                    }
                    
                    symbol = company_symbols.get(symbol_text, symbol_text.upper())
                    
                    try:
                        add_to_watchlist(user_id, symbol, 0, 0)  # Just tracking, no position
                        return f"Added {symbol} to your watchlist"
                    except Exception as e:
                        return f"Failed to add {symbol}: {str(e)}"
    
    # Check for remove commands
    for pattern in remove_patterns:
        match = re.search(pattern, prompt.upper())
        if match:
            symbol = match.group(1)
            try:
                remove_from_watchlist(user_id, symbol)
                return f"Removed {symbol} from your watchlist"
            except Exception as e:
                return f"Failed to remove {symbol}: {str(e)}"
    
    # Check for more complex commands with quantities and prices
    complex_add_pattern = r"(?:add|buy)\s+(\d+(?:\.\d+)?)\s+(?:shares?\s+of\s+)?([A-Z]{1,5})\s+(?:at|for)\s+\$?(\d+(?:\.\d+)?)"
    match = re.search(complex_add_pattern, prompt.upper())
    if match:
        quantity = float(match.group(1))
        symbol = match.group(2)
        price = float(match.group(3))
        try:
            add_to_watchlist(user_id, symbol, quantity, price)
            return f"Added {quantity} shares of {symbol} at ${price} to your portfolio"
        except Exception as e:
            return f"Failed to add {symbol}: {str(e)}"
    
    return None  # No stock action detected

def handle_calendar_actions(prompt: str, req: Request) -> str:
    """
    Detect and execute calendar management actions from user prompts
    """
    prompt_lower = prompt.lower()
    
    # Patterns to detect calendar actions
    meeting_patterns = [
        r"(?:add|create|schedule)\s+(?:a\s+)?meeting\s+(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+(?:on\s+)?(tomorrow|today|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2})?(?:\s+with\s+(.+?))?(?:\s+(?:about|for|on)\s+(.+?))?",
        r"(?:add|create|schedule)\s+(?:a\s+)?(?:meeting|event)\s+(?:called|titled|named)?\s*['\"]?([^'\"]+)['\"]?\s+(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+(?:on\s+)?(tomorrow|today|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2})?",
        r"(?:book|set up)\s+(?:a\s+)?(?:meeting|appointment)\s+(?:for\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+(?:on\s+)?(tomorrow|today)?(?:\s+with\s+(.+?))?",
    ]
    
    for pattern in meeting_patterns:
        match = re.search(pattern, prompt_lower)
        if match:
            try:
                groups = match.groups()
                
                # Extract time (always first group in our patterns)
                time_str = groups[0] if groups[0] else "2pm"
                
                # Extract date (second group when present)
                date_str = "tomorrow"  # default
                title = "Meeting"  # default
                
                if len(groups) > 1 and groups[1]:
                    date_str = groups[1]
                
                # Extract title from context
                if "team" in prompt_lower:
                    title = "Team Meeting"
                elif "client" in prompt_lower:
                    title = "Client Meeting"
                elif len(groups) > 2 and groups[2]:
                    title = groups[2].strip()
                elif len(groups) > 3 and groups[3]:
                    title = groups[3].strip()
                
                # Call the calendar API
                api_url = "http://localhost:8000/calendar/add_event"
                event_data = {
                    "title": title,
                    "date": date_str,
                    "time": time_str,
                    "duration": 60
                }
                
                # Use the session from the request
                session_cookies = req.cookies
                response = requests.post(
                    api_url,
                    json=event_data,
                    cookies=session_cookies,
                    headers={"Content-Type": "application/json"}
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result.get("message", f"Added meeting '{title}'")
                else:
                    return f"Failed to add meeting: {response.text}"
                    
            except Exception as e:
                return f"Failed to add meeting: {str(e)}"
    
    return None  # No calendar action detected

def determine_target_tab(prompt: str) -> str:
    """
    Determine which tab the user's prompt is most relevant to
    """
    keywords = {
        "email": ["email", "gmail", "inbox", "send email", "compose", "reply", "message"],
        "calendar": ["meeting", "calendar", "schedule", "event", "appointment", "book", "time"],
        "writing": ["write", "document", "draft", "note", "essay", "letter", "memo"],
        "reminders": ["task", "reminder", "todo", "list", "remind me", "remember"],
        "stock": ["stock", "price", "ticker", "market", "shares", "investment", "portfolio"],
        "web": ["search", "look up", "google", "find information", "research", "browse"]
    }
    
    lower_prompt = prompt.lower()
    target_tab = "main"  # default
    
    for tab, keys in keywords.items():
        if any(keyword in lower_prompt for keyword in keys):
            target_tab = tab
            break
    
    return target_tab

    return target_tab


@router.get("/history")
def get_conversation_history(req: Request):
    """
    Get conversation history for the authenticated user
    """
    user_id = req.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        messages = get_messages(user_id, limit=50)
        return messages
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get conversation history: {str(e)}")
