import { useState, useMemo } from "react";
import {
  useListTasks,
  useCreateTask,
  getListTasksQueryKey,
  TaskStatus,
  TaskPriority,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, ListTodo, ClipboardList, ActivitySquare, CheckCircle } from "lucide-react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm, TaskFormValues } from "@/components/TaskForm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

type SortOption = "newest" | "oldest" | "due-date" | "priority";

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

export default function Home() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryParams = {
    ...(statusFilter !== "all" && { status: statusFilter as TaskStatus }),
    ...(priorityFilter !== "all" && { priority: priorityFilter as TaskPriority }),
  };

  const { data: tasks, isLoading } = useListTasks(queryParams, {
    query: { queryKey: getListTasksQueryKey(queryParams) },
  });

  const { data: allTasks } = useListTasks({}, {
    query: { queryKey: getListTasksQueryKey({}) },
  });

  const createTaskMutation = useCreateTask({
    mutation: {
      onSuccess: () => {
        toast({ title: "Task created successfully" });
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        setIsAddDialogOpen(false);
      },
      onError: () => {
        toast({ title: "Failed to create task", variant: "destructive" });
      },
    },
  });

  const handleCreateTask = (values: TaskFormValues) => {
    createTaskMutation.mutate({
      data: {
        title: values.title,
        description: values.description,
        status: values.status as TaskStatus,
        priority: values.priority as TaskPriority,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
      },
    });
  };

  const sortedTasks = useMemo(() => {
    if (!tasks) return [];
    return [...tasks].sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "priority") {
        return (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
      }
      if (sortBy === "due-date") {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return 0;
    });
  }, [tasks, sortBy]);

  const totalCount = allTasks?.length ?? 0;
  const todoCount = allTasks?.filter((t) => t.status === TaskStatus.todo).length ?? 0;
  const inProgressCount = allTasks?.filter((t) => t.status === TaskStatus["in-progress"]).length ?? 0;
  const doneCount = allTasks?.filter((t) => t.status === TaskStatus.done).length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 p-2 rounded-lg">
              <ListTodo className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Task Tracker</h1>
          </div>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-task">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <TaskForm onSubmit={handleCreateTask} isPending={createTaskMutation.isPending} />
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card rounded-xl p-4 border shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <ClipboardList className="h-4 w-4" />
              <h3 className="text-sm font-medium">Total</h3>
            </div>
            <p className="text-2xl font-bold" data-testid="stat-total">{totalCount}</p>
          </div>
          <div className="bg-card rounded-xl p-4 border shadow-sm">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
              <div className="h-4 w-4 rounded-full border-2 border-current opacity-70" />
              <h3 className="text-sm font-medium">To Do</h3>
            </div>
            <p className="text-2xl font-bold" data-testid="stat-todo">{todoCount}</p>
          </div>
          <div className="bg-card rounded-xl p-4 border shadow-sm">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-2">
              <ActivitySquare className="h-4 w-4" />
              <h3 className="text-sm font-medium">In Progress</h3>
            </div>
            <p className="text-2xl font-bold" data-testid="stat-in-progress">{inProgressCount}</p>
          </div>
          <div className="bg-card rounded-xl p-4 border shadow-sm">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-2">
              <CheckCircle className="h-4 w-4" />
              <h3 className="text-sm font-medium">Done</h3>
            </div>
            <p className="text-2xl font-bold" data-testid="stat-done">{doneCount}</p>
          </div>
        </div>

        {/* Filters + Sort */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <span className="text-sm font-medium text-muted-foreground">Filter:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]" data-testid="filter-status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value={TaskStatus.todo}>To Do</SelectItem>
              <SelectItem value={TaskStatus["in-progress"]}>In Progress</SelectItem>
              <SelectItem value={TaskStatus.done}>Done</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[140px]" data-testid="filter-priority">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value={TaskPriority.low}>Low</SelectItem>
              <SelectItem value={TaskPriority.medium}>Medium</SelectItem>
              <SelectItem value={TaskPriority.high}>High</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-sm font-medium text-muted-foreground ml-2">Sort:</span>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger className="w-[160px]" data-testid="sort-tasks">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="due-date">Due Date (soonest)</SelectItem>
              <SelectItem value="priority">Priority (highest)</SelectItem>
            </SelectContent>
          </Select>

          {(statusFilter !== "all" || priorityFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatusFilter("all");
                setPriorityFilter("all");
              }}
              className="text-muted-foreground hover:text-foreground ml-auto"
            >
              Clear filters
            </Button>
          )}
        </div>

        {/* Task Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-card rounded-xl border h-40 animate-pulse" />
            ))}
          </div>
        ) : sortedTasks.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-xl border border-dashed">
            <div className="bg-muted h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-4">
              <ClipboardList className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No tasks found</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mb-6">
              {statusFilter !== "all" || priorityFilter !== "all"
                ? "No tasks match your current filters. Try adjusting them."
                : "You don't have any tasks yet. Create one to get started."}
            </p>
            {statusFilter === "all" && priorityFilter === "all" && (
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Task
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedTasks.map((task) => (
              <TaskCard key={task._id} task={task} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
