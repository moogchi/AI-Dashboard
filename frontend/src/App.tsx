import { useState, useEffect, useRef } from "react";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { CopilotPanel } from "./components/CopilotPanel";
import { SettingsDialog } from "./components/SettingsDialog";
import { MainTab } from "./components/tabs/MainTab";
import { CalendarTab } from "./components/tabs/CalendarTab";
import { EmailTab } from "./components/tabs/EmailTab";
import { ChromeTab } from "./components/tabs/ChromeTab";
import { WritingTab } from "./components/tabs/WritingTab";
import { RemindersTab } from "./components/tabs/RemindersTab";
import { StockTab } from "./components/tabs/StockTab";
import { toast } from "sonner";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface UserData {
  name: string;
  email: string;
  avatar: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("main");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [stockRefreshTrigger, setStockRefreshTrigger] = useState(0);
  const [copilotReceiver, setCopilotReceiver] = useState<((data: any, source: string) => void) | null>(null);
  
  // Real user data from Google OAuth
  const [userData, setUserData] = useState<UserData | null>(null);

  // Check for authentication on page load
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('auth') === 'success') {
      checkAuthStatus();
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      checkAuthStatus();
    }
  }, []);

  // Check if user is already authenticated
  const checkAuthStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        credentials: 'include'
      });
      if (response.ok) {
        const user = await response.json();
        setUserData(user);
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
  };

  // Apply dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogin = async () => {
    setIsLoading(true);
    try {
      toast.success('Redirecting to Google Sign-in...');
      // Get the auth URL from your backend
      const response = await fetch(`${API_BASE_URL}/auth/login`);
      const data = await response.json();
      
      if (data.url) {
        // Redirect to Google OAuth
        window.location.href = data.url;
      } else {
        throw new Error('Failed to get authentication URL');
      }
    } catch (error) {
      console.error('Login failed:', error);
      toast.error('Failed to start login process');
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      setIsLoggedIn(false);
      setUserData(null);
      setSettingsOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const refreshStockData = () => {
    // Trigger a refresh of stock data
    setStockRefreshTrigger(prev => prev + 1);
  };

  // Function for tabs to push context to Copilot
  const pushToCopilot = (data: any, source: string) => {
    if (copilotReceiver) {
      copilotReceiver(data, source);
      toast.success(`Data sent to AI Assistant from ${source}`);
    } else {
      toast.error("AI Assistant not available");
    }
  };

  // Handle AI message and auto-switch tabs
  const handleAIMessage = (message: string) => {
    if (!isLoggedIn) {
      toast.error('Please sign in to use AI features');
      return;
    }

    const lowerMessage = message.toLowerCase();
    
    // Auto-switch to relevant tab based on message content
    if (lowerMessage.includes('calendar') || lowerMessage.includes('schedule') || lowerMessage.includes('meeting')) {
      setActiveTab('calendar');
      toast.success('Switching to Calendar');
    } else if (lowerMessage.includes('email') || lowerMessage.includes('mail') || lowerMessage.includes('inbox')) {
      setActiveTab('email');
      toast.success('Switching to Email');
    } else if (lowerMessage.includes('search') || lowerMessage.includes('google') || lowerMessage.includes('web')) {
      setActiveTab('chrome');
      toast.success('Switching to Web Search');
    } else if (lowerMessage.includes('write') || lowerMessage.includes('document') || lowerMessage.includes('doc')) {
      setActiveTab('writing');
      toast.success('Switching to Writing');
    } else if (lowerMessage.includes('task') || lowerMessage.includes('todo') || lowerMessage.includes('reminder')) {
      setActiveTab('reminders');
      toast.success('Switching to Tasks');
    } else if (lowerMessage.includes('stock') || lowerMessage.includes('market') || lowerMessage.includes('portfolio')) {
      setActiveTab('stock');
      toast.success('Switching to Stocks');
    } else {
      toast.success('AI is processing your request...');
    }

    // Simulate AI response
    setTimeout(() => {
      toast.info('Response generated');
    }, 1500);
  };

  const renderTabContent = () => {
    // Show login prompt if not logged in
    if (!isLoggedIn) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4 max-w-md">
            <div className="w-20 h-20 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">AI</span>
            </div>
            <h1>Welcome to AI Dashboard</h1>
            <p className="text-muted-foreground">
              Sign in with your Google account to access your personalized AI productivity hub with calendar, email, tasks, and more.
            </p>
            <button
              onClick={handleLogin}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Sign in with Google
            </button>
            <p className="text-xs text-muted-foreground">
              By signing in, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'main':
        return <MainTab onMessage={handleAIMessage} onTabSwitch={setActiveTab} onStockAction={refreshStockData} user={userData || undefined} />;
      case 'calendar':
        return <CalendarTab />;
      case 'email':
        return <EmailTab />;
      case 'chrome':
        return <ChromeTab />;
      case 'writing':
        return <WritingTab />;
      case 'reminders':
        return <RemindersTab />;
      case 'stock':
        return <StockTab key={stockRefreshTrigger} onPushToCopilot={pushToCopilot} />;
      default:
        return <MainTab onMessage={handleAIMessage} onTabSwitch={setActiveTab} onStockAction={refreshStockData} user={userData || undefined} />;
    }
  };

  const showCopilot = activeTab !== 'main' && isLoggedIn;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          isLoggedIn={isLoggedIn}
          onLogin={handleLogin}
          onOpenSettings={() => setSettingsOpen(true)}
          userName={userData?.name || ''}
          userEmail={userData?.email || ''}
          userAvatar={userData?.avatar || ''}
        />

        {/* Content Area with Copilot */}
        <div className="flex-1 flex overflow-hidden">
          {/* Tab Content */}
          <div className={`flex-1 overflow-auto ${isLoggedIn ? 'px-8' : ''}`}>
            {renderTabContent()}
          </div>

          {/* Copilot Panel - Only show for non-main tabs when logged in */}
          {showCopilot && (
            <CopilotPanel 
              activeTab={activeTab} 
              onReceiveContext={setCopilotReceiver}
            />
          )}
        </div>
      </div>

      {/* Settings Dialog */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        onLogout={handleLogout}
        userName={userData?.name || ''}
        userEmail={userData?.email || ''}
      />
    </div>
  );
}
