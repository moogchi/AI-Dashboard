import { Calendar as CalendarIcon, Clock, Users, Plus } from "lucide-react";
import { useState } from "react";
import { Calendar } from "../ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { mockCalendarEvents } from "../../lib/mockData";

export function CalendarTab() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return "Tomorrow";
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    }
  };

  // Filter events for selected date
  const selectedDateStr = selectedDate?.toISOString().split('T')[0];
  const eventsForSelectedDate = mockCalendarEvents.filter(
    event => event.date === selectedDateStr
  );

  // Get upcoming events
  const today = new Date().toISOString().split('T')[0];
  const upcomingEvents = mockCalendarEvents.filter(
    event => event.date >= today
  ).slice(0, 5);

  return (
    <div className="flex gap-6 h-full">
      {/* Left Side - Calendar */}
      <div className="w-80 space-y-4">
        <div className="flex items-center justify-between">
          <h2>Calendar</h2>
          <Button size="sm">
            <Plus className="w-4 h-4 mr-2" />
            New
          </Button>
        </div>

        {/* Calendar Widget */}
        <Card>
          <CardContent className="pt-6">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md"
            />
          </CardContent>
        </Card>

        {/* Mini Upcoming Events */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Upcoming</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-48">
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-2 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => setSelectedDate(new Date(event.date))}
                  >
                    <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{event.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatDate(event.date)} · {event.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Right Side - Event Details */}
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2>{selectedDate ? formatDate(selectedDate.toISOString().split('T')[0]) : 'Select a date'}</h2>
            <p className="text-muted-foreground text-sm mt-1">
              {eventsForSelectedDate.length} event{eventsForSelectedDate.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Event
          </Button>
        </div>

        {/* Events for Selected Date */}
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="space-y-3 pr-4">
            {eventsForSelectedDate.length > 0 ? (
              eventsForSelectedDate.map((event) => (
                <Card key={event.id} className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-1 h-12 bg-primary rounded-full" />
                          <div>
                            <h3>{event.title}</h3>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                              <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {event.time}
                              </div>
                              <Badge variant="secondary">{event.duration}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-7">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <div className="text-sm text-muted-foreground">
                            {event.attendees.join(", ")}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm">
                          Join
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No events scheduled for this day</p>
                    <Button variant="outline" size="sm" className="mt-4">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Event
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
