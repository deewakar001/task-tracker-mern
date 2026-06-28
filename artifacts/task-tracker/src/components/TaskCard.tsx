import { useState } from "react";
import { format, isPast, isToday, differenceInDays } from "date-fns";
import {
  Task,
  TaskPriority,
  TaskStatus,
  useDeleteTask,
  getListTasksQueryKey,
  useUpdateTask,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  MoreVertical,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskForm, TaskFormValues } from "./TaskForm";
import { useToast } from "@/hooks/use-toast";

interface TaskCardProps {
  task: Task;
}

function getDueDateInfo(dueDate: string | null | undefined, status: TaskStatus) {
  if (!dueDate || status === TaskStatus.done) return null;
  const date = new Date(dueDate);
  const overdue = isPast(date) && !isToday(date);
  const dueToday = isToday(date);
  const daysLeft = differenceInDays(date, new Date());

  return { date, overdue, dueToday, daysLeft };
}

export function TaskCard({ task }: TaskCardProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const dueDateInfo = getDueDateInfo(task.dueDate, task.status);

  const deleteTaskMutation = useDeleteTask({
    mutation: {
      onSuccess: () => {
        toast({ title: "Task deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        setIsDeleteDialogOpen(false);
      },
      onError: () => {
        toast({ title: "Failed to delete task", variant: "destructive" });
      },
    },
  });

  const updateTaskMutation = useUpdateTask({
    mutation: {
      onSuccess: () => {
        toast({ title: "Task updated successfully" });
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        setIsEditDialogOpen(false);
      },
      onError: () => {
        toast({ title: "Failed to update task", variant: "destructive" });
      },
    },
  });

  const handleDelete = () => {
    deleteTaskMutation.mutate({ id: task._id });
  };

  const handleUpdate = (values: TaskFormValues) => {
    updateTaskMutation.mutate({
      id: task._id,
      data: {
        title: values.title,
        description: values.description,
        status: values.status as TaskStatus,
        priority: values.priority as TaskPriority,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
      },
    });
  };

  const handleToggleStatus = () => {
    const newStatus =
      task.status === TaskStatus.done ? TaskStatus.todo : TaskStatus.done;
    updateTaskMutation.mutate({ id: task._id, data: { status: newStatus } });
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.todo:
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800";
      case TaskStatus["in-progress"]:
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case TaskStatus.done:
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.low:
        return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
      case TaskPriority.medium:
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800";
      case TaskPriority.high:
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  const isOverdue = dueDateInfo?.overdue;
  const isDueToday = dueDateInfo?.dueToday;

  const dueDateLabel = () => {
    if (!dueDateInfo) return null;
    if (dueDateInfo.overdue) return `Overdue by ${Math.abs(dueDateInfo.daysLeft)} day(s)`;
    if (dueDateInfo.dueToday) return "Due today";
    if (dueDateInfo.daysLeft === 1) return "Due tomorrow";
    return `Due ${format(dueDateInfo.date, "MMM d, yyyy")}`;
  };

  const defaultDueDateValue = task.dueDate
    ? format(new Date(task.dueDate), "yyyy-MM-dd")
    : "";

  return (
    <>
      <Card
        className={`group relative transition-all hover:shadow-md border-border/60 ${
          isOverdue ? "border-red-400 dark:border-red-600" : ""
        } ${isDueToday ? "border-amber-400 dark:border-amber-600" : ""}`}
        data-testid={`card-task-${task._id}`}
      >
        <CardHeader className="p-4 pb-2">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                onClick={handleToggleStatus}
                className="mt-0.5 text-muted-foreground hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
                title={task.status === TaskStatus.done ? "Mark as to do" : "Mark as done"}
                data-testid={`btn-toggle-status-${task._id}`}
              >
                {task.status === TaskStatus.done ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30 group-hover:border-primary/50 transition-colors" />
                )}
              </button>
              <div>
                <h3
                  className={`font-medium leading-tight ${
                    task.status === TaskStatus.done ? "line-through text-muted-foreground" : ""
                  }`}
                >
                  {task.title}
                </h3>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 -mr-2 -mt-2"
                  data-testid={`btn-menu-${task._id}`}
                >
                  <span className="sr-only">Open menu</span>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                  <Edit2 className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setIsDeleteDialogOpen(true)}
                  className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-2 pb-3">
          {task.description && (
            <p
              className={`text-sm mt-1 mb-3 line-clamp-2 ${
                task.status === TaskStatus.done
                  ? "text-muted-foreground/70"
                  : "text-muted-foreground"
              }`}
            >
              {task.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className={`text-xs px-2 py-0.5 font-normal ${getStatusColor(task.status)}`}
            >
              {task.status.replace("-", " ")}
            </Badge>
            <Badge
              variant="outline"
              className={`text-xs px-2 py-0.5 font-normal ${getPriorityColor(task.priority)}`}
            >
              {task.priority} priority
            </Badge>
          </div>
        </CardContent>

        <CardFooter className="p-4 pt-0 flex flex-col gap-1 border-t border-border/40 bg-muted/20">
          <div className="flex items-center justify-between w-full text-xs text-muted-foreground mt-3">
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>Created {format(new Date(task.createdAt), "MMM d, yyyy")}</span>
            </div>
            {task.status === TaskStatus["in-progress"] && (
              <div className="flex items-center gap-1 text-amber-600 dark:text-amber-500">
                <Clock className="h-3 w-3" />
                <span>In Progress</span>
              </div>
            )}
          </div>

          {dueDateInfo && (
            <div
              className={`flex items-center gap-1 text-xs w-full ${
                isOverdue
                  ? "text-red-600 dark:text-red-400 font-medium"
                  : isDueToday
                  ? "text-amber-600 dark:text-amber-400 font-medium"
                  : "text-muted-foreground"
              }`}
              data-testid={`due-date-${task._id}`}
            >
              {isOverdue || isDueToday ? (
                <AlertTriangle className="h-3 w-3" />
              ) : (
                <Clock className="h-3 w-3" />
              )}
              <span>{dueDateLabel()}</span>
            </div>
          )}
        </CardFooter>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <TaskForm
            defaultValues={{
              title: task.title,
              description: task.description,
              status: task.status as TaskFormValues["status"],
              priority: task.priority as TaskFormValues["priority"],
              dueDate: defaultDueDateValue,
            }}
            onSubmit={handleUpdate}
            isPending={updateTaskMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete "{task.title}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteTaskMutation.isPending}
            >
              {deleteTaskMutation.isPending ? "Deleting..." : "Delete Task"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
