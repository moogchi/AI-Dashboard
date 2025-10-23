# weather.py
from fastapi import APIRouter, HTTPException, Request
import os
import requests
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

def get_user_location_from_ip(ip_address: str = None):
    """
    Get user location from IP address using ipapi.co
    """
    try:
        # Always get public IP for better accuracy, even for local development
        response = requests.get("https://ipapi.co/json/", timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            print(f"IP Location Data: {data}")  # Debug logging
            
            # Check if we got valid location data
            if data.get("city") and data.get("city") != "Unknown":
                return {
                    "city": data.get("city", "Unknown"),
                    "region": data.get("region", ""),
                    "country": data.get("country_name", ""),
                    "latitude": data.get("latitude"),
                    "longitude": data.get("longitude")
                }
    except Exception as e:
        print(f"Error getting location from IP: {str(e)}")
    
    # Fallback to New York if location detection fails
    print("Using fallback location: New York")
    return {
        "city": "New York",
        "region": "NY", 
        "country": "United States",
        "latitude": 40.7128,
        "longitude": -74.0060
    }

def get_weather_from_api(lat: float, lon: float):
    """
    Get weather data from OpenWeatherMap API
    """
    api_key = os.getenv("OPENWEATHER_API_KEY")
    if not api_key:
        # Return mock data if no API key
        return {
            "temperature": 72,
            "condition": "Partly Cloudy",
            "description": "Partly cloudy skies"
        }
    
    try:
        url = f"https://api.openweathermap.org/data/2.5/weather"
        params = {
            "lat": lat,
            "lon": lon,
            "appid": api_key,
            "units": "imperial"  # Fahrenheit
        }
        
        response = requests.get(url, params=params, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            
            # Map OpenWeather conditions to our icons
            weather_main = data["weather"][0]["main"]
            condition_map = {
                "Clear": "Sunny",
                "Clouds": "Cloudy" if data["clouds"]["all"] > 75 else "Partly Cloudy",
                "Rain": "Rainy",
                "Drizzle": "Rainy", 
                "Thunderstorm": "Thunder",
                "Snow": "Snowy",
                "Mist": "Cloudy",
                "Fog": "Cloudy"
            }
            
            return {
                "temperature": round(data["main"]["temp"]),
                "condition": condition_map.get(weather_main, "Partly Cloudy"),
                "description": data["weather"][0]["description"].title()
            }
    except Exception as e:
        print(f"Error getting weather from API: {str(e)}")
    
    # Fallback to mock data
    return {
        "temperature": 72,
        "condition": "Partly Cloudy",
        "description": "Partly cloudy skies"
    }

@router.get("/current")
def get_current_weather(request: Request):
    """
    Get current weather data based on user's location
    """
    try:
        # Get client IP address
        client_ip = request.client.host
        if hasattr(request, 'headers'):
            # Check for forwarded IP (useful if behind a proxy)
            forwarded_for = request.headers.get("X-Forwarded-For")
            if forwarded_for:
                client_ip = forwarded_for.split(",")[0].strip()
        
        print(f"Client IP: {client_ip}")  # Debug logging
        
        # Get user location
        location = get_user_location_from_ip(client_ip)
        print(f"Detected location: {location}")  # Debug logging
        
        # Get weather data
        weather = get_weather_from_api(location["latitude"], location["longitude"])
        
        # Get current time information (simplified without pytz)
        from datetime import datetime, timedelta
        
        # Simple timezone estimation based on longitude
        utc_offset = int(location["longitude"] / 15)  # 15 degrees per hour
        utc_offset = max(-12, min(12, utc_offset))  # Clamp to valid range
        
        # Get local time by adding offset to UTC
        utc_now = datetime.utcnow()
        local_time = utc_now + timedelta(hours=utc_offset)
        
        # Determine if it's day or night (6 AM - 6 PM is day)
        current_hour = local_time.hour
        is_day = 6 <= current_hour < 18
        time_period = "day" if is_day else "night"
        
        # Format time string
        time_string = local_time.strftime("%I:%M %p")
        date_string = local_time.strftime("%A, %B %d")
        
        # Format location string
        location_str = f"{location['city']}"
        if location['region']:
            location_str += f", {location['region']}"
        if location['country'] and location['country'] != "United States":
            location_str += f", {location['country']}"
        
        weather_data = {
            "temperature": weather["temperature"],
            "condition": weather["condition"],
            "location": location_str,
            "description": weather.get("description", weather["condition"]),
            "time": time_string,
            "date": date_string,
            "is_day": is_day,
            "time_period": time_period
        }
        
        return weather_data
        
    except Exception as e:
        print(f"Weather API error: {str(e)}")
        # Return fallback data with time
        from datetime import datetime
        current_time = datetime.now()
        current_hour = current_time.hour
        is_day = 6 <= current_hour < 18
        
        return {
            "temperature": 72,
            "condition": "Partly Cloudy", 
            "location": "San Francisco, CA",
            "description": "Partly cloudy skies",
            "time": current_time.strftime("%I:%M %p"),
            "date": current_time.strftime("%A, %B %d"),
            "is_day": is_day,
            "time_period": "day" if is_day else "night"
        }