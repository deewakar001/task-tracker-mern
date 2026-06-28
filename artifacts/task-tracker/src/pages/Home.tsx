import { useState, useMemo } from "react";
import {
  useListTasks,
  useCreateTask,
  getListTasksQueryKey,
  TaskStatus,
  TaskPriority,
} from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  ListTodo,
  ClipboardList,
  ActivitySquare,
  CheckCircle,
  Moon,
  Sun,
  Search,
  X,
  LogOut,
} from "lucide-react";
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
import { useTheme } from "@/components/ThemeProvider";

type SortOption = "newest" | "oldest" | "due-date" | "priority";

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

export default function Home() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [search, setSearch] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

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

  const sortedAndFilteredTasks = useMemo(() => {
    if (!tasks) return [];
    const q = search.toLowerCase().trim();
    const filtered = q
      ? tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.description ?? "").toLowerCase().includes(q),
        )
      : tasks;

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest")
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === "oldest")
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === "priority")
        return (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
      if (sortBy === "due-date") {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return 0;
    });
  }, [tasks, sortBy, search]);

  const totalCount = allTasks?.length ?? 0;
  const todoCount = allTasks?.filter((t) => t.status === TaskStatus.todo).length ?? 0;
  const inProgressCount =
    allTasks?.filter((t) => t.status === TaskStatus["in-progress"]).length ?? 0;
  const doneCount = allTasks?.filter((t) => t.status === TaskStatus.done).length ?? 0;

  const hasActiveFilters = statusFilter !== "all" || priorityFilter !== "all" || search !== "";

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-primary/10 p-2 rounded-lg">
              <ListTodo className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Task Tracker</h1>
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-xs hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 h-9"
              data-testid="input-search"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                data-testid="btn-clear-search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dark mode toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9"
              data-testid="btn-toggle-theme"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  <Avatar className="h-8 w-8 cursor-pointer">
                    <AvatarImage src={user?.profileImageUrl ?? undefined} alt={user?.firstName ?? "User"} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                      {user?.firstName?.[0] ?? user?.email?.[0]?.toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {(user?.firstName || user?.email) && (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground truncate border-b mb-1">
                    {user.firstName ? `Hi, ${user.firstName}` : user.email}
                  </div>
                )}
                <DropdownMenuItem onClick={logout} className="text-red-600 dark:text-red-400 cursor-pointer">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="btn-add-task">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add Task
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create New Task</DialogTitle>
                </DialogHeader>
                <TaskForm
                  onSubmit={handleCreateTask}
                  isPending={createTaskMutation.isPending}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Mobile search */}
        <div className="sm:hidden border-t px-4 py-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 h-9"
              data-testid="input-search-mobile"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "Total",
              count: totalCount,
              icon: <ClipboardList className="h-4 w-4" />,
              color: "text-muted-foreground",
              testId: "stat-total",
            },
            {
              label: "To Do",
              count: todoCount,
              icon: <div className="h-4 w-4 rounded-full border-2 border-current opacity-70" />,
              color: "text-blue-600 dark:text-blue-400",
              testId: "stat-todo",
            },
            {
              label: "In Progress",
              count: inProgressCount,
              icon: <ActivitySquare className="h-4 w-4" />,
              color: "text-amber-600 dark:text-amber-400",
              testId: "stat-in-progress",
            },
            {
              label: "Done",
              count: doneCount,
              icon: <CheckCircle className="h-4 w-4" />,
              color: "text-green-600 dark:text-green-400",
              testId: "stat-done",
            },
          ].map(({ label, count, icon, color, testId }) => (
            <div key={label} className="bg-card rounded-xl p-4 border shadow-sm">
              <div className={`flex items-center gap-2 mb-2 ${color}`}>
                {icon}
                <h3 className="text-sm font-medium">{label}</h3>
              </div>
              <p className="text-2xl font-bold" data-testid={testId}>
                {count}
              </p>
            </div>
          ))}
        </div>

        {/* Filters + Sort */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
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

          <span className="text-sm font-medium text-muted-foreground">Sort:</span>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger className="w-[165px]" data-testid="sort-tasks">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="due-date">Due Date (soonest)</SelectItem>
              <SelectItem value="priority">Priority (highest)</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatusFilter("all");
                setPriorityFilter("all");
                setSearch("");
              }}
              className="text-muted-foreground hover:text-foreground ml-auto"
              data-testid="btn-clear-filters"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Clear all
            </Button>
          )}
        </div>

        {/* Result count */}
        {!isLoading && (
          <p className="text-sm text-muted-foreground mb-4" data-testid="result-count">
            {sortedAndFilteredTasks.length === 0
              ? "No tasks"
              : `${sortedAndFilteredTasks.length} task${sortedAndFilteredTasks.length !== 1 ? "s" : ""}${hasActiveFilters ? " found" : ""}`}
          </p>
        )}

        {/* Task Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-card rounded-xl border h-44 animate-pulse" />
            ))}
          </div>
        ) : sortedAndFilteredTasks.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-xl border border-dashed">
            <div className="bg-muted h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-4">
              <ClipboardList className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No tasks found</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mb-6 text-sm">
              {hasActiveFilters
                ? "Nothing matches your current search or filters. Try adjusting them."
                : "You don't have any tasks yet. Create one to get started."}
            </p>
            {!hasActiveFilters && (
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="btn-add-first-task">
                <Plus className="h-4 w-4 mr-2" />
                Add First Task
              </Button>
            )}
            {hasActiveFilters && (
              <Button
                variant="outline"
                onClick={() => {
                  setStatusFilter("all");
                  setPriorityFilter("all");
                  setSearch("");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedAndFilteredTasks.map((task) => (
              <TaskCard key={task._id} task={task} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
