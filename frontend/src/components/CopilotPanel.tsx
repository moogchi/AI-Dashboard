import { Sparkles, Send, Copy, ThumbsUp, ThumbsDown, MessageCircle, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface CopilotPanelProps {
  activeTab: string;
  contextData?: any; // Data from active tab to provide context
  onReceiveContext?: (data: any) => void; // Callback to receive pushed data
}

const getTabContext = (tab: string) => {
  const contexts: { [key: string]: { title: string; suggestions: string[]; placeholder: string } } = {
    calendar: {
      title: "Calendar Assistant",
      suggestions: [
        "Add a meeting at 2pm tomorrow with the team",
        "What meetings do I have today?",
        "Find time for a 1-hour meeting next week",
        "Check my availability on Friday afternoon"
      ],
      placeholder: "Ask me to add meetings, check your schedule, or find available times..."
    },
    email: {
      title: "Email Assistant",
      suggestions: [
        "Summarize unread emails",
        "Draft a reply to Sarah's email",
        "Find emails about Q4 planning",
        "Schedule a follow-up email for tomorrow"
      ],
      placeholder: "Ask about emails, draft replies, or organize inbox..."
    },
    chrome: {
      title: "Search Assistant",
      suggestions: [
        "Summarize these search results",
        "Find more information about AI dashboards",
        "Compare top 3 results",
        "Find recent articles on this topic"
      ],
      placeholder: "Ask for summaries, comparisons, or deeper research..."
    },
    writing: {
      title: "Writing Assistant",
      suggestions: [
        "Improve this paragraph",
        "Continue writing this section",
        "Make this more concise",
        "Add a conclusion paragraph"
      ],
      placeholder: "Ask for writing improvements, suggestions, or edits..."
    },
    reminders: {
      title: "Task Assistant",
      suggestions: [
        "What should I prioritize today?",
        "Break down the project planning task",
        "Suggest a schedule for my tasks",
        "Add a task to follow up with Mike"
      ],
      placeholder: "Ask about task priorities, scheduling, or organization..."
    },
    stock: {
      title: "Market Assistant",
      suggestions: [
        "Analyze my portfolio performance",
        "What's affecting TSLA today?",
        "Should I buy or sell AAPL?",
        "Summarize market trends this week"
      ],
      placeholder: "Ask for market analysis, stock insights, or trends..."
    }
  };

  return contexts[tab] || contexts.calendar;
};

export function CopilotPanel({ activeTab, contextData, onReceiveContext }: CopilotPanelProps) {
  const [input, setInput] = useState("");
  const [conversation, setConversation] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp?: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingContext, setPendingContext] = useState<any>(null);
  const context = getTabContext(activeTab);

  // Handle context data updates from active tab
  useEffect(() => {
    if (contextData) {
      setPendingContext(contextData);
    }
  }, [contextData]);

  // Reset conversation when component mounts (fresh start every page reload)
  useEffect(() => {
    setConversation([]);
  }, []);

  const handleSend = async () => {
    if (!input.trim() && !pendingContext) return;
    
    setIsLoading(true);
    let messageContent = input.trim();
    
    // If there's pending context, use it internally but don't show it in the message
    let contextInfo = "";
    if (pendingContext) {
      contextInfo = `Additional context: ${JSON.stringify(pendingContext, null, 2)}\n\n`;
      setPendingContext(null);
    }

    const userMessage = { 
      role: 'user' as const, 
      content: input.trim() || "Analyze the provided data", // Show only what user typed
      timestamp: new Date().toLocaleTimeString()
    };
    setConversation(prev => [...prev, userMessage]);

    try {
      // Create context-aware prompt
      let contextPrompt = `You are a concise AI assistant for ${context.title}. `;
      
      switch(activeTab) {
        case 'calendar':
          contextPrompt += "When users ask to add meetings or events, simply confirm it's been added with basic details. Be brief and action-oriented. Example: 'Sure! Added Team Meeting on October 19, 2025 at 2:00 PM.'";
          break;
        case 'email':
          contextPrompt += "Help with email tasks concisely. Confirm actions briefly.";
          break;
        case 'stock':
          contextPrompt += "You are a brief Market Assistant. When users ask to add stocks, just say 'Added [X] shares of [SYMBOL]' or 'Added [SYMBOL] to watchlist'. Never mention personas or write emails. Keep all responses under 10 words.";
          break;
        case 'reminders':
          contextPrompt += "Help create tasks and reminders. Confirm actions briefly.";
          break;
        case 'chrome':
          contextPrompt += "Help with research concisely. Provide direct answers.";
          break;
        case 'writing':
          contextPrompt += "Help improve writing concisely. Be direct with suggestions.";
          break;
        default:
          contextPrompt += "Provide helpful assistance briefly.";
      }
      
      contextPrompt += " Keep responses short and actionable. Don't ask unnecessary questions.";

      const response = await fetch(`${API_BASE_URL}/gemini/ask`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json"
        },
        credentials: 'include',
        body: JSON.stringify({ 
          prompt: `${contextPrompt}\n\n${contextInfo}User: ${messageContent}`,
          context: activeTab,
          sidebar: true // Flag to indicate this is from sidebar
        }),
      });

      if (!response.ok) {
        throw new Error(`AI request failed: ${response.status}`);
      }
      
      const data = await response.json();

      const assistantMessage = {
        role: 'assistant' as const,
        content: data.response || data.message || "I'm here to help! What would you like to know?",
        timestamp: new Date().toLocaleTimeString(),
      };
      
      setConversation(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('AI request error:', error);
      const errorMessage = {
        role: 'assistant' as const,
        content: `⚠️ ${error instanceof Error ? error.message : "Failed to contact AI server."}`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setConversation(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setInput("");
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setInput(suggestion);
  };

  // Function to receive context from other tabs
  const receiveContext = (data: any, source: string) => {
    setPendingContext({
      ...data,
      source,
      timestamp: new Date().toISOString()
    });
  };

  // Expose the receiveContext function to parent components
  useEffect(() => {
    if (onReceiveContext) {
      onReceiveContext(receiveContext);
    }
  }, [onReceiveContext]);

  return (
    <div className="w-80 border-l border-border bg-background flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 bg-primary text-primary-foreground rounded-lg flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm">{context.title}</h3>
            <p className="text-xs text-muted-foreground">Powered by Gemini</p>
          </div>
        </div>
      </div>

      {/* Conversation */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {/* Pending Context Indicator */}
          {pendingContext && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-blue-800">
                  📋 Context from {activeTab} tab ready
                </span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6 text-blue-600"
                  onClick={() => setPendingContext(null)}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
              <p className="text-xs text-blue-700">
                Click send or type a message to analyze this data
              </p>
            </div>
          )}

          {conversation.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Hi! I'm your AI assistant powered by Gemini 2.5 Flash Lite. Here are some things I can help with:
              </p>
              <div className="space-y-2">
                {context.suggestions.map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start text-left h-auto py-2 px-3"
                    onClick={() => handleSuggestion(suggestion)}
                  >
                    <span className="text-xs">{suggestion}</span>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            conversation.map((msg, index) => (
              <div
                key={index}
                className={`space-y-2 ${msg.role === 'user' ? '' : ''}`}
              >
                <div className="flex items-start gap-2">
                  <div className="text-xs text-muted-foreground mt-1">
                    {msg.role === 'user' ? '👤' : '🤖'}
                  </div>
                  <div className="flex-1">
                    <div
                      className={`p-3 rounded-lg text-sm ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.timestamp && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {msg.timestamp}
                      </div>
                    )}
                  </div>
                </div>
                {msg.role === 'assistant' && (
                  <div className="flex gap-1 ml-8">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7"
                      onClick={() => navigator.clipboard.writeText(msg.content)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <ThumbsUp className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <ThumbsDown className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              Thinking...
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="relative">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={pendingContext ? "Ask me about the context data..." : context.placeholder}
            className="pr-12 resize-none text-sm min-h-[80px]"
            disabled={isLoading}
          />
          <Button
            size="icon"
            className="absolute bottom-2 right-2 h-8 w-8"
            onClick={handleSend}
            disabled={isLoading || (!input.trim() && !pendingContext)}
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        {pendingContext && (
          <div className="mt-2 text-xs text-muted-foreground">
            💡 I can analyze the data from your current tab. Just click send!
          </div>
        )}
      </div>
    </div>
  );
}
