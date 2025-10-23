import { Mail, Send, Sparkles, Clock, X, Minimize2, Maximize2, Paperclip, Image, Smile } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Separator } from "../ui/separator";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { mockEmails, mockDrafts } from "../../lib/mockData";

export function EmailTab() {
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeMinimized, setComposeMinimized] = useState(false);

  const unreadCount = mockEmails.filter(e => e.unread).length;

  const handleSendEmail = () => {
    // Simulate sending email
    console.log("Sending email to:", composeTo);
    setComposeOpen(false);
    setComposeTo("");
    setComposeSubject("");
    setComposeBody("");
  };

  return (
    <div className="relative h-full">
      <div className="space-y-6 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1>Email</h1>
            <p className="text-muted-foreground mt-1">
              {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
            </p>
          </div>
          <Button onClick={() => setComposeOpen(true)}>
            <Send className="w-4 h-4 mr-2" />
            Compose
          </Button>
        </div>

        <Tabs defaultValue="inbox">
          <TabsList>
            <TabsTrigger value="inbox">
              Inbox ({mockEmails.length})
            </TabsTrigger>
            <TabsTrigger value="drafts">
              Drafts ({mockDrafts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inbox" className="space-y-3 mt-6">
            {mockEmails.map((email) => (
              <Card key={email.id} className={`cursor-pointer hover:shadow-md transition-shadow ${
                email.unread ? 'border-l-4 border-l-primary' : ''
              }`}>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span className={email.unread ? 'font-medium' : ''}>
                            {email.from}
                          </span>
                          <span className="text-muted-foreground text-sm">
                            &lt;{email.email}&gt;
                          </span>
                          {email.unread && (
                            <Badge variant="default" className="ml-2">New</Badge>
                          )}
                        </div>
                        <h4 className="ml-6">{email.subject}</h4>
                        <p className="text-muted-foreground text-sm ml-6 mt-1">
                          {email.preview}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        {email.time}
                      </div>
                    </div>

                    {email.aiSummary && (
                      <>
                        <Separator />
                        <div className="bg-accent p-3 rounded-lg flex items-start gap-2">
                          <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                          <div>
                            <div className="text-sm mb-1">AI Summary</div>
                            <p className="text-sm text-muted-foreground">{email.aiSummary}</p>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setComposeOpen(true);
                          setComposeTo(email.email);
                          setComposeSubject(`Re: ${email.subject}`);
                        }}
                      >
                        Reply
                      </Button>
                      <Button variant="outline" size="sm">
                        <Sparkles className="w-4 h-4 mr-2" />
                        AI Draft Reply
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="drafts" className="space-y-3 mt-6">
            {mockDrafts.map((draft) => (
              <Card key={draft.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">To: {draft.to}</span>
                        </div>
                        <h4 className="ml-6">{draft.subject}</h4>
                        <p className="text-muted-foreground text-sm ml-6 mt-2 whitespace-pre-line">
                          {draft.content.substring(0, 150)}...
                        </p>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {draft.lastEdited}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setComposeOpen(true);
                          setComposeTo(draft.to);
                          setComposeSubject(draft.subject);
                          setComposeBody(draft.content);
                        }}
                      >
                        Continue Editing
                      </Button>
                      <Button size="sm">
                        Send
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>

      {/* Gmail-style Compose Window - floats at bottom-right, copilot remains visible */}
      {composeOpen && (
        <div className={`fixed ${composeMinimized ? 'bottom-0 right-[380px]' : 'bottom-6 right-[380px]'} w-[550px] bg-background border border-border rounded-lg shadow-2xl z-50 flex flex-col ${composeMinimized ? 'h-12' : 'h-[550px]'} transition-all`}>
          {/* Header */}
          <div className="px-4 py-3 bg-muted border-b border-border flex items-center justify-between rounded-t-lg">
            <h3 className="text-sm">New Message</h3>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setComposeMinimized(!composeMinimized)}
              >
                {composeMinimized ? (
                  <Maximize2 className="w-4 h-4" />
                ) : (
                  <Minimize2 className="w-4 h-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setComposeOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Compose Form */}
          {!composeMinimized && (
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Recipients */}
              <div className="px-4 py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground w-16">To</span>
                  <Input
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="Recipients"
                    className="border-0 focus-visible:ring-0 px-0"
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="px-4 py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground w-16">Subject</span>
                  <Input
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    placeholder="Subject"
                    className="border-0 focus-visible:ring-0 px-0"
                  />
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 p-4 overflow-auto">
                <Textarea
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Compose email..."
                  className="h-full border-0 resize-none focus-visible:ring-0 p-0 min-h-[250px]"
                />
              </div>

              {/* Footer */}
              <div className="px-4 py-3 border-t border-border flex items-center justify-between bg-background">
                <div className="flex items-center gap-2">
                  <Button onClick={handleSendEmail}>
                    <Send className="w-4 h-4 mr-2" />
                    Send
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Paperclip className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Image className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Smile className="w-4 h-4" />
                  </Button>
                </div>
                <Button variant="outline" size="sm">
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Improve
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
