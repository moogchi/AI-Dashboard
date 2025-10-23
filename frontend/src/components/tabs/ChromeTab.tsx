import { Search, ExternalLink, Sparkles } from "lucide-react";
import { useState } from "react";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { mockSearchResults } from "../../lib/mockData";

export function ChromeTab() {
  const [searchQuery, setSearchQuery] = useState("personal AI dashboard");
  const [results, setResults] = useState(mockSearchResults);

  const handleSearch = () => {
    // Simulate search - in a real app, this would call Google Search API
    console.log("Searching for:", searchQuery);
  };

  const aiSummary = "Based on your search, a personal AI dashboard typically combines productivity tools with AI assistance. Key components include calendar integration, email management, task tracking, and intelligent automation. Popular technologies include React, Google APIs, and AI models like Gemini or GPT.";

  return (
    <div className="space-y-6 py-8">
      <div>
        <h1>Chrome / Web</h1>
        <p className="text-muted-foreground mt-1">
          Search the web with AI-powered insights
        </p>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search the web..."
                className="pl-11"
              />
            </div>
            <Button onClick={handleSearch}>
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Summary */}
      <Card className="bg-accent">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
            <div>
              <h4 className="mb-2">AI Summary</h4>
              <p className="text-muted-foreground">
                {aiSummary}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      <div>
        <div className="text-muted-foreground text-sm mb-4">
          About {results.length} results
        </div>
        <div className="space-y-4">
          {results.map((result) => (
            <Card key={result.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-2 group"
                      >
                        <h4>{result.title}</h4>
                        <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                      <div className="text-sm text-muted-foreground mt-1">
                        {result.url}
                      </div>
                    </div>
                  </div>
                  <p className="text-muted-foreground">
                    {result.snippet}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Related Searches */}
      <Card>
        <CardContent className="pt-6">
          <h4 className="mb-3">Related Searches</h4>
          <div className="flex flex-wrap gap-2">
            {[
              "AI productivity tools",
              "Google Calendar API integration",
              "Notion-style UI design",
              "Personal dashboard templates",
              "AI assistant applications"
            ].map((term) => (
              <Button
                key={term}
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery(term);
                  handleSearch();
                }}
              >
                {term}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
