import { Sparkles, ArrowRight, Save, RefreshCw, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { Input } from "../ui/input";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface Document {
  id: string;
  title: string;
  created: string;
  modified: string;
  url: string;
}

interface AISuggestion {
  task: string;
  original: string;
  suggestion: string;
}

export function WritingTab() {
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("Untitled Document");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [currentSuggestion, setCurrentSuggestion] = useState<AISuggestion | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setIsLoadingDocs(true);
    try {
      const response = await fetch(`${API_BASE_URL}/docs/list`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents || []);
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const createDocument = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Please enter a title and some content');
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch(`${API_BASE_URL}/docs/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          title: title,
          content: content
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        alert(`Document created successfully! Opening in Google Docs...`);
        window.open(data.url, '_blank');
        loadDocuments(); // Refresh the documents list
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to create document');
      }
    } catch (error) {
      console.error('Failed to create document:', error);
      alert('Failed to create document');
    } finally {
      setIsCreating(false);
    }
  };

  const getAIAssistance = async (task: string) => {
    if (!content.trim()) {
      alert('Please enter some content first');
      return;
    }

    setIsLoadingAI(true);
    try {
      const response = await fetch(`${API_BASE_URL}/docs/ai-assist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          content: content,
          task: task
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setCurrentSuggestion(data);
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to get AI assistance');
      }
    } catch (error) {
      console.error('Failed to get AI assistance:', error);
      alert('Failed to get AI assistance');
    } finally {
      setIsLoadingAI(false);
    }
  };

  const applySuggestion = () => {
    if (currentSuggestion) {
      if (currentSuggestion.task === 'continue') {
        setContent(content + '\n\n' + currentSuggestion.suggestion);
      } else {
        setContent(currentSuggestion.suggestion);
      }
      setCurrentSuggestion(null);
    }
  };

  const wordCount = content.split(/\s+/).filter(w => w.length > 0).length;
  const charCount = content.length;
  const readingTime = Math.ceil(wordCount / 200);

  return (
    <div className="space-y-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1>Writing / Docs</h1>
          <p className="text-muted-foreground mt-1">
            AI-powered document editor with Google Docs integration
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadDocuments} disabled={isLoadingDocs}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingDocs ? 'animate-spin' : ''}`} />
            Refresh Docs
          </Button>
          <Button onClick={createDocument} disabled={isCreating}>
            <Save className="w-4 h-4 mr-2" />
            {isCreating ? 'Creating...' : 'Create in Google Docs'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Editor */}
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="border-0 px-0 text-2xl h-auto"
                placeholder="Document title..."
              />
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Editing locally - save to Google Docs when ready</span>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="pt-6">
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[500px] border-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
                placeholder="Start writing your document here..."
              />
            </CardContent>
          </Card>

          {/* AI Actions */}
          <Card className="bg-accent">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-primary" />
                <div className="flex-1">
                  <h4>AI Copilot</h4>
                  <p className="text-sm text-muted-foreground">
                    Get AI assistance with your writing
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => getAIAssistance('improve')}
                    disabled={isLoadingAI}
                  >
                    Improve Writing
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => getAIAssistance('continue')}
                    disabled={isLoadingAI}
                  >
                    Continue Writing
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => getAIAssistance('summarize')}
                    disabled={isLoadingAI}
                  >
                    Summarize
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => getAIAssistance('grammar')}
                    disabled={isLoadingAI}
                  >
                    Fix Grammar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* AI Suggestion */}
          {currentSuggestion && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  AI Suggestion
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <Badge variant="secondary">{currentSuggestion.task}</Badge>
                  <div className="text-sm bg-accent p-3 rounded border border-primary/20">
                    {currentSuggestion.suggestion}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={applySuggestion} className="flex-1">
                      <ArrowRight className="w-4 h-4 mr-2" />
                      Apply
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setCurrentSuggestion(null)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {isLoadingAI && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-center py-4">
                  <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                  <span>AI is thinking...</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Documents */}
          <Card>
            <CardHeader>
              <CardTitle>Google Docs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {documents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No documents found. Create your first document!
                </p>
              ) : (
                documents.slice(0, 5).map((doc) => (
                  <div key={doc.id} className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium truncate">{doc.title}</h4>
                        <p className="text-xs text-muted-foreground">
                          Modified: {new Date(doc.modified).toLocaleDateString()}
                        </p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => window.open(doc.url, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                    <Separator />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Document Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Document Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Words:</span>
                <span>{wordCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Characters:</span>
                <span>{charCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Reading time:</span>
                <span>~{readingTime} min</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
