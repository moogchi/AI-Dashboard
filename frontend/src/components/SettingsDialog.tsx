import { 
  Settings, 
  Moon, 
  Sun, 
  Bell, 
  Globe, 
  Shield, 
  Database,
  Sparkles,
  LogOut,
  User,
  Mail,
  Calendar,
  FileText
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
  userName: string;
  userEmail: string;
}

export function SettingsDialog({ 
  open, 
  onOpenChange, 
  darkMode, 
  onToggleDarkMode,
  onLogout,
  userName,
  userEmail
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden p-0">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general" className="flex-1">
          <div className="flex">
            {/* Sidebar */}
            <div className="w-48 border-r border-border p-4">
              <TabsList className="flex flex-col h-auto space-y-1 bg-transparent">
                <TabsTrigger 
                  value="general" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  General
                </TabsTrigger>
                <TabsTrigger 
                  value="appearance" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Sun className="w-4 h-4 mr-2" />
                  Appearance
                </TabsTrigger>
                <TabsTrigger 
                  value="notifications" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Bell className="w-4 h-4 mr-2" />
                  Notifications
                </TabsTrigger>
                <TabsTrigger 
                  value="ai" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Assistant
                </TabsTrigger>
                <TabsTrigger 
                  value="integrations" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Database className="w-4 h-4 mr-2" />
                  Integrations
                </TabsTrigger>
                <TabsTrigger 
                  value="privacy" 
                  className="w-full justify-start data-[state=active]:bg-accent"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Privacy
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto max-h-[calc(80vh-80px)]">
              <TabsContent value="general" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">Account Information</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
                          <User className="w-8 h-8" />
                        </div>
                        <div className="flex-1">
                          <div>{userName}</div>
                          <div className="text-sm text-muted-foreground">{userEmail}</div>
                        </div>
                        <Button variant="outline" size="sm">Edit Profile</Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Language & Region</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="language">Language</Label>
                        <Select defaultValue="en">
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="es">Spanish</SelectItem>
                            <SelectItem value="fr">French</SelectItem>
                            <SelectItem value="de">German</SelectItem>
                            <SelectItem value="ja">Japanese</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label htmlFor="timezone">Timezone</Label>
                        <Select defaultValue="pst">
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select timezone" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pst">Pacific Time (PT)</SelectItem>
                            <SelectItem value="mst">Mountain Time (MT)</SelectItem>
                            <SelectItem value="cst">Central Time (CT)</SelectItem>
                            <SelectItem value="est">Eastern Time (ET)</SelectItem>
                            <SelectItem value="utc">UTC</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <Button variant="destructive" onClick={onLogout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="appearance" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">Theme</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                          <div>
                            <Label>Dark Mode</Label>
                            <p className="text-sm text-muted-foreground">
                              {darkMode ? 'Currently using dark theme' : 'Currently using light theme'}
                            </p>
                          </div>
                        </div>
                        <Switch checked={darkMode} onCheckedChange={onToggleDarkMode} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Display</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Compact Mode</Label>
                        <Switch defaultChecked={false} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label>Show Sidebar Icons Only</Label>
                        <Switch defaultChecked={false} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label>Animations</Label>
                        <Switch defaultChecked={true} />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="notifications" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">Email Notifications</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>New Email Alerts</Label>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label>Important Emails Only</Label>
                        <Switch defaultChecked={false} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Calendar Notifications</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Event Reminders</Label>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label htmlFor="reminder-time">Reminder Time</Label>
                        <Select defaultValue="15">
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 minutes</SelectItem>
                            <SelectItem value="15">15 minutes</SelectItem>
                            <SelectItem value="30">30 minutes</SelectItem>
                            <SelectItem value="60">1 hour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Task Notifications</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Task Due Reminders</Label>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label>Daily Task Summary</Label>
                        <Switch defaultChecked={true} />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="ai" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">AI Assistant Settings</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Auto-Switch Tabs</Label>
                          <p className="text-sm text-muted-foreground">
                            AI automatically switches to relevant tabs
                          </p>
                        </div>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Proactive Suggestions</Label>
                          <p className="text-sm text-muted-foreground">
                            AI provides suggestions without asking
                          </p>
                        </div>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Voice Input</Label>
                          <p className="text-sm text-muted-foreground">
                            Enable voice commands
                          </p>
                        </div>
                        <Switch defaultChecked={true} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Response Style</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="response-length">Response Length</Label>
                        <Select defaultValue="balanced">
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="concise">Concise</SelectItem>
                            <SelectItem value="balanced">Balanced</SelectItem>
                            <SelectItem value="detailed">Detailed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <Label htmlFor="formality">Formality</Label>
                        <Select defaultValue="casual">
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="casual">Casual</SelectItem>
                            <SelectItem value="professional">Professional</SelectItem>
                            <SelectItem value="formal">Formal</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="integrations" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">Connected Services</h3>
                  <div className="space-y-3">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Mail className="w-5 h-5 text-primary" />
                            <div>
                              <Label>Gmail</Label>
                              <p className="text-sm text-muted-foreground">Connected</p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm">Disconnect</Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-primary" />
                            <div>
                              <Label>Google Calendar</Label>
                              <p className="text-sm text-muted-foreground">Connected</p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm">Disconnect</Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-primary" />
                            <div>
                              <Label>Google Docs</Label>
                              <p className="text-sm text-muted-foreground">Connected</p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm">Disconnect</Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="privacy" className="p-6 mt-0 space-y-6">
                <div>
                  <h3 className="mb-4">Data & Privacy</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Save Conversation History</Label>
                          <p className="text-sm text-muted-foreground">
                            Store AI conversations for context
                          </p>
                        </div>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Personalized Suggestions</Label>
                          <p className="text-sm text-muted-foreground">
                            Use your data to improve AI responses
                          </p>
                        </div>
                        <Switch defaultChecked={true} />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Analytics & Diagnostics</Label>
                          <p className="text-sm text-muted-foreground">
                            Help improve the dashboard
                          </p>
                        </div>
                        <Switch defaultChecked={false} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="mb-4">Data Management</h3>
                  <Card>
                    <CardContent className="pt-6 space-y-3">
                      <Button variant="outline" className="w-full">
                        Download Your Data
                      </Button>
                      <Button variant="outline" className="w-full">
                        Clear Conversation History
                      </Button>
                      <Button variant="destructive" className="w-full">
                        Delete Account
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
