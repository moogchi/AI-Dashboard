import { CheckSquare, Plus, CheckCircle2, Calendar, Sparkles, RefreshCw, Edit3, Save, X, Trash2, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Calendar as CalendarComponent } from "../ui/calendar";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface Task {
  id: string;
  title: string;
  dueDate: string;
  dueTime?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
}

export function RemindersTab() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");
  const [newTaskDate, setNewTaskDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTaskTime, setNewTaskTime] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [isLoading, setIsLoading] = useState(false);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editPriority, setEditPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/calendar/tasks`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
      }
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTask = async (taskId: string) => {
    // For now, just toggle locally - you could add a backend endpoint to mark as complete
    setTasks(tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  const addTask = async () => {
    if (!newTask.trim()) return;
    
    setIsAddingTask(true);
    try {
      const taskData: any = {
        title: newTask,
        due_date: newTaskDate || 'today',
        priority: newTaskPriority
      };
      
      if (newTaskTime) {
        taskData.due_time = newTaskTime;
      }
      
      const response = await fetch(`${API_BASE_URL}/calendar/add_task`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(taskData)
      });
      
      if (response.ok) {
        setNewTask("");
        setNewTaskDate("");
        setNewTaskTime("");
        setNewTaskPriority('medium');
        loadTasks(); // Refresh the tasks
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to add task');
      }
    } catch (error) {
      console.error('Failed to add task:', error);
      alert('Failed to add task');
    } finally {
      setIsAddingTask(false);
    }
  };

  const startEditingTask = (task: Task) => {
    setEditingTask(task.id);
    setEditTitle(task.title);
    setEditDate(task.dueDate);
    setEditTime(task.dueTime || "");
    setEditPriority(task.priority);
  };

  const cancelEditing = () => {
    setEditingTask(null);
    setEditTitle("");
    setEditDate("");
    setEditTime("");
    setEditPriority('medium');
  };

  const saveTask = async (taskId: string) => {
    try {
      const updateData: any = {
        title: editTitle,
        due_date: editDate,
        priority: editPriority
      };
      
      if (editTime) {
        updateData.due_time = editTime;
      }
      
      const response = await fetch(`${API_BASE_URL}/calendar/update_task/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updateData)
      });
      
      if (response.ok) {
        setEditingTask(null);
        loadTasks(); // Refresh the tasks
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to update task');
      }
    } catch (error) {
      console.error('Failed to update task:', error);
      alert('Failed to update task');
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/calendar/delete_task/${taskId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      
      if (response.ok) {
        loadTasks(); // Refresh the tasks
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to delete task');
      }
    } catch (error) {
      console.error('Failed to delete task:', error);
      alert('Failed to delete task');
    }
  };

  const pendingTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1>Reminders / Tasks</h1>
          <p className="text-muted-foreground mt-1">
            {pendingTasks.length} pending task{pendingTasks.length !== 1 ? 's' : ''} from Google Calendar
          </p>
        </div>
        <Button variant="outline" onClick={loadTasks} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Left column - Add Task and Calendar side by side */}
        <div className="space-y-6">
          {/* Add Task + Calendar side by side */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Add Task Form */}
            <Card className="flex-1 lg:w-1/2">
              <CardHeader>
                <CardTitle>Add New Task</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTask()}
                  placeholder="Task title..."
                  className="w-full"
                />
                <div className="space-y-3">
                  <Input
                    type="date"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    placeholder="Due date"
                  />
                  <Input
                    type="time"
                    value={newTaskTime}
                    onChange={(e) => setNewTaskTime(e.target.value)}
                    placeholder="Time (optional)"
                  />
                  <Select
                    value={newTaskPriority}
                    onValueChange={(value: 'low' | 'medium' | 'high') =>
                      setNewTaskPriority(value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low Priority</SelectItem>
                      <SelectItem value="medium">Medium Priority</SelectItem>
                      <SelectItem value="high">High Priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={addTask} disabled={isAddingTask} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  {isAddingTask ? 'Adding...' : 'Add Task'}
                </Button>
              </CardContent>
            </Card>

            {/* Calendar */}
            <Card className="flex-1 lg:w-1/2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date: Date | undefined) => {
                    setSelectedDate(date);
                    if (date) {
                      setNewTaskDate(date.toISOString().split('T')[0]);
                    }
                  }}
                  className="rounded-md border"
                />
                {selectedDate && (
                  <div className="border-t pt-4 mt-4">
                    <h4 className="font-medium mb-2 text-sm">
                      Tasks for {selectedDate.toLocaleDateString()}
                    </h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {tasks
                        .filter(
                          (task) =>
                            task.dueDate === selectedDate.toISOString().split('T')[0]
                        )
                        .map((task) => (
                          <div
                            key={task.id}
                            className="text-xs p-2 bg-muted rounded flex items-center gap-2"
                          >
                            <div
                              className={`w-2 h-2 rounded-full ${
                                task.priority === 'high'
                                  ? 'bg-red-500'
                                  : task.priority === 'medium'
                                  ? 'bg-yellow-500'
                                  : 'bg-green-500'
                              }`}
                            />
                            <span className="flex-1 truncate">{task.title}</span>
                            {task.dueTime && (
                              <Badge variant="outline" className="text-xs">
                                {task.dueTime}
                              </Badge>
                            )}
                          </div>
                        ))}
                      {tasks.filter(
                        (task) =>
                          task.dueDate === selectedDate.toISOString().split('T')[0]
                      ).length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          No tasks for this date
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* AI Summary moved to left column */}
          <Card className="bg-accent">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
                <div>
                  <p>
                    You have <strong>{pendingTasks.length} pending tasks</strong>. 
                    {pendingTasks.filter(t => t.priority === 'high').length > 0 && (
                      <> You have <strong>{pendingTasks.filter(t => t.priority === 'high').length} high priority</strong> items that need attention today.</>
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Actions */}
          <Card className="bg-muted">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <span>AI can help you manage your tasks</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    Suggest Priorities
                  </Button>
                  <Button variant="outline" size="sm">
                    Schedule Tasks
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column - Tasks List */}
        <div className="space-y-6">
          {/* Pending Tasks */}
          <div>
            <h3 className="mb-4">Pending Tasks</h3>
            {isLoading ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="w-8 h-8 animate-spin mr-2" />
                    <span>Loading tasks from Google Calendar...</span>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {pendingTasks.length === 0 ? (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center py-8 text-muted-foreground">
                        <CheckSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No pending tasks! Add one using the form on the left.</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  pendingTasks.map((task) => (
                    <Card key={task.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="pt-6">
                        {editingTask === task.id ? (
                          /* Edit Mode */
                          <div className="space-y-4">
                            <Input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Task title"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <Input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                              />
                              <Input
                                type="time"
                                value={editTime}
                                onChange={(e) => setEditTime(e.target.value)}
                                placeholder="Time (optional)"
                              />
                              <Select value={editPriority} onValueChange={(value: 'low' | 'medium' | 'high') => setEditPriority(value)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="low">Low Priority</SelectItem>
                                  <SelectItem value="medium">Medium Priority</SelectItem>
                                  <SelectItem value="high">High Priority</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex gap-2">
                              <Button onClick={() => saveTask(task.id)} className="flex-1">
                                <Save className="w-4 h-4 mr-2" />
                                Save
                              </Button>
                              <Button variant="outline" onClick={cancelEditing}>
                                <X className="w-4 h-4 mr-2" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          /* Display Mode */
                          <div className="flex items-start gap-3">
                            <Checkbox
                              checked={task.completed}
                              onCheckedChange={() => toggleTask(task.id)}
                              className="mt-1"
                            />
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <h4 className={task.completed ? 'line-through text-muted-foreground' : ''}>
                                    {task.title}
                                  </h4>
                                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                      <Calendar className="w-4 h-4" />
                                      {task.dueDate === new Date().toISOString().split('T')[0] 
                                        ? 'Today' 
                                        : new Date(task.dueDate).toLocaleDateString()
                                      }
                                    </div>
                                    {task.dueTime && (
                                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <Clock className="w-4 h-4" />
                                        {task.dueTime}
                                      </div>
                                    )}
                                    <Badge variant={getPriorityColor(task.priority)}>
                                      {task.priority}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="ghost" size="sm" onClick={() => startEditingTask(task)}>
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => deleteTask(task.id)} className="text-red-600 hover:text-red-700">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Completed Tasks */}
          {completedTasks.length > 0 && (
            <div>
              <h3 className="mb-4">Completed Tasks</h3>
              <div className="space-y-3">
                {completedTasks.map((task) => (
                  <Card key={task.id} className="opacity-60">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={task.completed}
                          onCheckedChange={() => toggleTask(task.id)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <h4 className="line-through text-muted-foreground">
                            {task.title}
                          </h4>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                            <CheckCircle2 className="w-4 h-4" />
                            Completed
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
