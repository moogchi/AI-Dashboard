# utils/ai.py
import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Configure Gemini API
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("Warning: GEMINI_API_KEY not found in environment variables")
else:
    genai.configure(api_key=api_key)

# Try the latest model first, fallback to stable version
def get_available_model():
    """Get the best available Gemini model"""
    models_to_try = [
        "gemini-2.5-flash-lite-preview-09-2025",
        "gemini-1.5-flash-latest", 
        "gemini-1.5-flash",
        "gemini-pro"
    ]
    
    for model_name in models_to_try:
        try:
            model = genai.GenerativeModel(model_name)
            # Test with a simple prompt
            response = model.generate_content("Hello")
            if response.text:
                print(f"Using Gemini model: {model_name}")
                return model_name
        except Exception as e:
            print(f"Model {model_name} not available: {str(e)}")
            continue
    
    raise Exception("No Gemini models available. Check your API key.")

# Get the working model
try:
    MODEL_NAME = get_available_model()
except Exception as e:
    print(f"Gemini setup error: {str(e)}")
    MODEL_NAME = "gemini-1.5-flash"  # Fallback

def generate_summary(prompt: str) -> str:
    """
    Generate a response using the best available Gemini model
    """
    try:
        if not api_key:
            return "AI service not configured. Please add GEMINI_API_KEY to environment variables."
        
        model = genai.GenerativeModel(MODEL_NAME)
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.7,
                top_p=0.8,
                top_k=40,
                max_output_tokens=2048,
            )
        )
        
        if response.text:
            return response.text
        else:
            return "No response generated from AI service."
            
    except Exception as e:
        error_msg = str(e)
        print(f"Gemini API error: {error_msg}")
        
        # Provide helpful error messages
        if "API_KEY" in error_msg.upper():
            return "AI service error: Invalid API key. Please check your Gemini API key."
        elif "QUOTA" in error_msg.upper() or "RATE" in error_msg.upper():
            return "AI service temporarily unavailable due to rate limits. Please try again later."
        elif "MODEL" in error_msg.upper():
            return "AI model temporarily unavailable. Please try again later."
        else:
            return f"AI service error: {error_msg}"

def generate_chat_response(messages: list, user_prompt: str) -> str:
    """
    Generate a chat response with conversation context using the best available Gemini model
    """
    try:
        if not api_key:
            return "AI service not configured. Please add GEMINI_API_KEY to environment variables."
        
        model = genai.GenerativeModel(MODEL_NAME)
        
        # Add system context for stock management capabilities
        system_context = """
You are a helpful AI assistant with access to stock management features. 
You can help users with:
- Adding stocks to their watchlist (e.g., "add AAPL", "track GOOGL")
- Adding stock positions with quantities (e.g., "buy 10 shares of AAPL", "add 5 TSLA")
- Adding positions with prices (e.g., "add 10 AAPL at $150")
- Removing stocks from watchlist (e.g., "remove MSFT", "stop tracking GOOGL")

When users ask about stock management, let them know you can execute these actions for them.
When a stock action is executed, you'll be notified in the prompt.
"""
        
        # Format conversation history for better context
        conversation_context = []
        
        # Add system context as first message
        conversation_context.append({
            "role": "model",
            "parts": [system_context]
        })
        
        for msg in messages[-10:]:  # Last 10 messages for context
            role = "user" if msg['role'] == "user" else "model"
            conversation_context.append({
                "role": role,
                "parts": [msg['content']]
            })
        
        # Add the current user message
        conversation_context.append({
            "role": "user", 
            "parts": [user_prompt]
        })
        
        # Generate response with conversation history
        chat = model.start_chat(history=conversation_context[:-1])
        response = chat.send_message(
            user_prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.7,
                top_p=0.8,
                top_k=40,
                max_output_tokens=2048,
            )
        )
        
        if response.text:
            return response.text
        else:
            return "No response generated from AI service."
        
    except Exception as e:
        error_msg = str(e)
        print(f"Gemini chat API error: {error_msg}")
        
        # Provide helpful error messages
        if "API_KEY" in error_msg.upper():
            return "AI service error: Invalid API key. Please check your Gemini API key."
        elif "QUOTA" in error_msg.upper() or "RATE" in error_msg.upper():
            return "AI service temporarily unavailable due to rate limits. Please try again later."
        elif "MODEL" in error_msg.upper():
            return "AI model temporarily unavailable. Please try again later."
        else:
            return f"AI service error: {error_msg}"
