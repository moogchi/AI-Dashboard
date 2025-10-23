// Mock data for the AI Dashboard

export const mockUser = {
  name: "Alex Johnson",
  email: "alex.johnson@gmail.com",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop"
};

export const mockWeather = {
  location: "San Francisco, CA",
  temperature: 68,
  condition: "Partly Cloudy",
  description: "Partly cloudy skies",
  time: "2:30 PM",
  date: "Tuesday, October 15",
  is_day: true,
  time_period: "day" as "day" | "night",
  icon: "cloud-sun"
};

export const mockCalendarEvents = [
  {
    id: "1",
    title: "Team Standup",
    date: "2025-10-14",
    time: "10:00 AM",
    duration: "30 min",
    attendees: ["team@company.com"]
  },
  {
    id: "2",
    title: "Product Review Meeting",
    date: "2025-10-14",
    time: "2:00 PM",
    duration: "1 hour",
    attendees: ["sarah@company.com", "mike@company.com"]
  },
  {
    id: "3",
    title: "Coffee with Sarah",
    date: "2025-10-15",
    time: "9:30 AM",
    duration: "45 min",
    attendees: ["sarah@company.com"]
  },
  {
    id: "4",
    title: "Project Planning",
    date: "2025-10-16",
    time: "11:00 AM",
    duration: "2 hours",
    attendees: ["team@company.com"]
  }
];

export const mockEmails = [
  {
    id: "1",
    from: "Sarah Chen",
    email: "sarah@company.com",
    subject: "Q4 Planning Documents",
    preview: "Hi Alex, I've attached the Q4 planning documents for your review. Could you take a look and share your thoughts before...",
    time: "2 hours ago",
    unread: true,
    aiSummary: "Sarah is requesting feedback on Q4 planning documents before tomorrow's meeting."
  },
  {
    id: "2",
    from: "Mike Roberts",
    email: "mike@company.com",
    subject: "RE: Product Roadmap Update",
    preview: "Thanks for sending the roadmap. I have a few questions about the timeline for the mobile app release...",
    time: "5 hours ago",
    unread: true,
    aiSummary: "Mike has questions about mobile app release timeline and wants to schedule a call."
  },
  {
    id: "3",
    from: "GitHub",
    email: "noreply@github.com",
    subject: "[Notification] New PR Review Request",
    preview: "You have been requested to review a pull request in react-dashboard repository...",
    time: "1 day ago",
    unread: false,
    aiSummary: "PR review request for dashboard updates - 3 files changed."
  }
];

export const mockDrafts = [
  {
    id: "d1",
    to: "team@company.com",
    subject: "Weekly Update",
    content: "Hi team,\n\nHere's a quick update on what I've been working on this week...",
    lastEdited: "Yesterday"
  }
];

export const mockSearchResults = [
  {
    id: "1",
    title: "How to Build a Personal AI Dashboard - Complete Guide",
    url: "https://example.com/ai-dashboard-guide",
    snippet: "Learn how to create your own AI-powered productivity dashboard using modern web technologies..."
  },
  {
    id: "2",
    title: "Best Practices for Minimalist UI Design",
    url: "https://example.com/minimalist-design",
    snippet: "Explore the principles of minimalist design and how to apply them to your web applications..."
  },
  {
    id: "3",
    title: "Integrating Google APIs with Your Application",
    url: "https://example.com/google-apis",
    snippet: "A comprehensive tutorial on integrating Gmail, Calendar, and other Google services..."
  }
];

export const mockDocument = {
  id: "doc1",
  title: "Project Proposal Draft",
  content: `Executive Summary

This proposal outlines our plan to develop a next-generation productivity platform that integrates AI assistance with everyday workflows.

Background

In today's fast-paced work environment, professionals juggle multiple tools and platforms to manage their daily tasks. This fragmentation leads to decreased productivity and increased cognitive load.

Solution

Our proposed platform will...`,
  lastEdited: "10 minutes ago"
};

export const mockAISuggestions = [
  {
    id: "s1",
    type: "addition",
    text: "Consider adding a section about competitive analysis to strengthen the proposal.",
    position: "after-background"
  },
  {
    id: "s2",
    type: "improvement",
    original: "Our proposed platform will...",
    suggested: "Our proposed platform will unify communication, scheduling, and task management into a single, AI-powered interface that learns from user behavior and proactively assists with daily workflows.",
    position: "solution-paragraph"
  }
];

export const mockTasks = [
  {
    id: "t1",
    title: "Review Q4 planning documents",
    dueDate: "Today, 5:00 PM",
    completed: false,
    priority: "high"
  },
  {
    id: "t2",
    title: "Respond to Mike's email about roadmap",
    dueDate: "Today, 6:00 PM",
    completed: false,
    priority: "medium"
  },
  {
    id: "t3",
    title: "Prepare for tomorrow's standup",
    dueDate: "Tomorrow, 9:00 AM",
    completed: false,
    priority: "medium"
  },
  {
    id: "t4",
    title: "Update project documentation",
    dueDate: "Oct 16",
    completed: false,
    priority: "low"
  },
  {
    id: "t5",
    title: "Order office supplies",
    dueDate: "This week",
    completed: true,
    priority: "low"
  }
];

export const mockStocks = [
  {
    symbol: "TSLA",
    name: "Tesla Inc.",
    price: 242.84,
    change: 3.42,
    changePercent: 1.43,
    sparklineData: [238, 239, 241, 240, 242, 241, 243, 242.84],
    aiInsight: "Stock trending upward with positive momentum following strong Q3 delivery numbers."
  },
  {
    symbol: "AAPL",
    name: "Apple Inc.",
    price: 178.25,
    change: -0.85,
    changePercent: -0.47,
    sparklineData: [180, 179, 178.5, 179.2, 178, 177.5, 178.5, 178.25],
    aiInsight: "Minor pullback after recent highs. Watch for support at $175."
  },
  {
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    price: 142.50,
    change: 2.15,
    changePercent: 1.53,
    sparklineData: [139, 140, 141, 140.5, 142, 141.8, 142.3, 142.50],
    aiInsight: "Strong performance driven by AI product announcements and cloud growth."
  },
  {
    symbol: "MSFT",
    name: "Microsoft Corp.",
    price: 378.91,
    change: 1.23,
    changePercent: 0.33,
    sparklineData: [377, 378, 377.5, 378.2, 378.5, 379, 378.8, 378.91],
    aiInsight: "Steady gains supported by enterprise cloud adoption and AI initiatives."
  }
];

export const mockConversation = [
  {
    id: "c1",
    role: "user",
    content: "What's on my schedule today?",
    timestamp: "10 minutes ago"
  },
  {
    id: "c2",
    role: "assistant",
    content: "You have 2 events scheduled for today: Team Standup at 10:00 AM (30 min) and Product Review Meeting at 2:00 PM (1 hour).",
    timestamp: "10 minutes ago"
  }
];
