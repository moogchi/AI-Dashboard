import { useState, useEffect } from "react";
import { Cloud, CloudRain, Sun, CloudSun, CloudSnow, CloudLightning, Moon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { AIInput } from "../AIInput";
import { mockWeather } from "../../lib/mockData";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface WeatherData {
  location: string;
  temperature: number;
  condition: string;
  description?: string;
  time?: string;
  date?: string;
  is_day?: boolean;
  time_period?: "day" | "night";
  icon?: string;
}

interface MainTabProps {
  onMessage: (message: string) => void;
  onTabSwitch?: (tab: string) => void;
  onStockAction?: () => void; // Callback to refresh stock data
  user?: {
    name: string;
    email: string;
    avatar: string;
  };
}

const getWeatherIcon = (condition: string, is_day?: boolean) => {
  const icons: { [key: string]: any } = {
    "Partly Cloudy": is_day === false ? Cloud : CloudSun,
    "Cloudy": Cloud,
    "Rainy": CloudRain,
    "Sunny": is_day === false ? Moon : Sun,
    "Clear": is_day === false ? Moon : Sun,
    "Snowy": CloudSnow,
    "Thunder": CloudLightning
  };
  return icons[condition] || (is_day === false ? Cloud : CloudSun);
};

export function MainTab({ onMessage, onTabSwitch, onStockAction, user }: MainTabProps) {
  const [conversation, setConversation] = useState<
    { id: number; role: string; content: string; timestamp: string }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherData>(mockWeather);
  
  // Get weather icon based on current weather data and time of day
  const WeatherIcon = getWeatherIcon(weatherData.condition, weatherData.is_day);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Extract user name safely
  const userName = user?.name?.split(" ")[0] || "User";

  // Load weather data when component mounts
  useEffect(() => {
    loadWeatherData();
    loadQuickStats();
  }, []);

  const [quickStats, setQuickStats] = useState({
    emails: 2,
    tasks: 4,
    meetings: 0,
    stocks: 'Portfolio'
  });

  const loadQuickStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const stats = await response.json();
        setQuickStats(stats);
      }
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
      // Keep using default stats
    }
  };

  const loadWeatherData = async () => {
    try {
      // Try to get weather data from your backend
      const response = await fetch(`${API_BASE_URL}/weather/current`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const weather = await response.json();
        setWeatherData(weather);
      }
      // If it fails, keep using mock data
    } catch (error) {
      console.error('Failed to load weather data:', error);
      // Keep using mock data
    }
  };

  // Load conversation history when user is available
  useEffect(() => {
    if (user) {
      loadConversationHistory();
    }
  }, [user]);

  const loadConversationHistory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/gemini/history`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const history = await response.json();
        if (history && Array.isArray(history)) {
          const formattedHistory = history.map((msg: any, index: number) => ({
            id: Date.now() - (history.length - index), // Ensure chronological order
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp || new Date(msg.created_at || Date.now()).toLocaleTimeString()
          }));
          setConversation(formattedHistory);
        }
      }
    } catch (error) {
      console.error('Failed to load conversation history:', error);
    }
  };

  const handleAIMessage = async (message: string) => {
    if (isLoading) return; // prevent multiple requests
    setIsLoading(true);

    onMessage(message); // optional callback to parent
    const timestamp = new Date().toLocaleTimeString();

    setConversation((prev) => [
      ...prev,
      { id: Date.now(), role: "user", content: message, timestamp },
    ]);

    try {
      const res = await fetch(`${API_BASE_URL}/gemini/ask`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json"
        },
        credentials: 'include', // Include session cookies for authentication
        body: JSON.stringify({ prompt: message }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Please sign in to use AI features");
        }
        throw new Error(`AI request failed: ${res.status}`);
      }
      
      const data = await res.json();

      setConversation((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: data.response || data.message || "No response received.",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);

      // Check if response contains stock action confirmation and refresh stock data
      if (data.response && (
        data.response.includes("Added") && (data.response.includes("watchlist") || data.response.includes("portfolio")) ||
        data.response.includes("Removed") && (data.response.includes("watchlist") || data.response.includes("portfolio")) ||
        data.response.includes("✅")
      )) {
        if (onStockAction) {
          onStockAction();
        }
      }

      // Handle tab switching if suggested by AI
      if (data.target_tab && onTabSwitch) {
        onTabSwitch(data.target_tab);
      }
    } catch (error) {
      console.error('AI request error:', error);
      const errorMessage = error instanceof Error ? error.message : "Failed to contact AI server.";
      
      setConversation((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          role: "assistant",
          content: `⚠️ ${errorMessage}`,
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Welcome Message */}
      <div className="pt-8">
        <h1>{greeting()}, {userName}!</h1>
        <p className="text-muted-foreground mt-2">How can I assist you today?</p>
      </div>

      {/* Weather Card */}
      <Card className={`transition-all duration-300 ${
        weatherData.is_day === false 
          ? 'bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700' 
          : 'bg-gradient-to-br from-blue-50 to-sky-100 border-blue-200'
      }`}>
        <CardHeader>
          <CardTitle className={`flex items-center gap-2 ${
            weatherData.is_day === false ? 'text-slate-100' : 'text-slate-800'
          }`}>
            <WeatherIcon className="w-5 h-5" />
            Current Weather
            {weatherData.time_period && (
              <span className={`text-xs px-2 py-1 rounded-full ${
                weatherData.is_day === false 
                  ? 'bg-slate-700 text-slate-300' 
                  : 'bg-sky-200 text-sky-800'
              }`}>
                {weatherData.time_period === 'night' ? '🌙 Night' : '☀️ Day'}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-3xl font-bold ${
                weatherData.is_day === false ? 'text-slate-100' : 'text-slate-800'
              }`}>
                {weatherData.temperature}°F
              </div>
              <div className={`${
                weatherData.is_day === false ? 'text-slate-300' : 'text-slate-600'
              }`}>
                {weatherData.condition}
              </div>
              {weatherData.description && (
                <div className={`text-sm capitalize ${
                  weatherData.is_day === false ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  {weatherData.description}
                </div>
              )}
            </div>
            <div className={`text-right ${
              weatherData.is_day === false ? 'text-slate-300' : 'text-slate-600'
            }`}>
              <div className="font-medium">
                {weatherData.location || "Loading location..."}
              </div>
              {weatherData.time && (
                <div className={`text-lg font-semibold mt-1 ${
                  weatherData.is_day === false ? 'text-slate-200' : 'text-slate-700'
                }`}>
                  {weatherData.time}
                </div>
              )}
              {weatherData.date && (
                <div className={`text-sm ${
                  weatherData.is_day === false ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  {weatherData.date}
                </div>
              )}
              <div className={`text-xs mt-1 ${
                weatherData.is_day === false ? 'text-slate-400' : 'text-slate-500'
              }`}>
                Real-time data
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Assistant Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>AI Assistant</span>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
              Gemini 2.5 Flash Lite
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {conversation.length === 0 && (
            <div className="mb-4 p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">
                👋 Hi {userName}! I'm powered by Google's Gemini 2.5 Flash Lite Preview. I can help you with:
              </p>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Managing your calendar and schedule</li>
                <li>• Reading and composing emails</li>
                <li>• Creating and organizing tasks</li>
                <li>• Checking stock prices and market news</li>
                <li>• Web searches and research</li>
                <li>• Writing documents and notes</li>
              </ul>
              <p className="text-sm text-muted-foreground mt-2">
                Just type your request below!
              </p>
            </div>
          )}
          
          {/* Conversation Display - No auto-scroll */}
          {conversation.length > 0 && (
            <div className="mb-4 space-y-3 max-h-64 overflow-y-auto">
              {conversation.slice(-5).map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3 rounded-lg ${
                    msg.role === "user" ? "bg-accent ml-8" : "bg-muted mr-8"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          {msg.role === "user" ? "You" : "AI Assistant"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <AIInput onSubmit={handleAIMessage} disabled={isLoading} />
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 pb-8">
        {[
          { title: "Check Calendar", tab: "calendar", description: `${quickStats.meetings || 0} upcoming events` },
          { title: "Read Emails", tab: "email", description: `${quickStats.emails || 0} unread messages` },
          { title: "View Tasks", tab: "reminders", description: `${quickStats.tasks || 0} pending items` },
          { title: "Check Stocks", tab: "stock", description: quickStats.stocks || "Portfolio overview" }
        ].map((action, i) => (
          <Card
            key={i}
            className="cursor-pointer hover:bg-accent transition-colors"
            onClick={() => onTabSwitch && onTabSwitch(action.tab)}
          >
            <CardContent className="pt-6">
              <h3>{action.title}</h3>
              <p className="text-muted-foreground text-sm mt-1">
                {action.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
