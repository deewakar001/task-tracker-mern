import { Router } from "express";
import Task from "../models/Task";

const router = Router();

router.get("/tasks", async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter: Record<string, string> = {};
    if (status && typeof status === "string") filter.status = status;
    if (priority && typeof priority === "string") filter.priority = priority;

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch tasks");
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

router.get("/tasks/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }
    res.json(task);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch task");
    res.status(500).json({ message: "Failed to fetch task" });
  }
});

router.post("/tasks", async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;
    if (!title || typeof title !== "string" || title.trim() === "") {
      res.status(400).json({ message: "Title is required" });
      return;
    }
    const task = await Task.create({ title, description, status, priority, dueDate: dueDate || null });
    res.status(201).json(task);
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to create task");
    if (
      err &&
      typeof err === "object" &&
      "name" in err &&
      err.name === "ValidationError"
    ) {
      res.status(400).json({ message: (err as Error).message });
      return;
    }
    res.status(500).json({ message: "Failed to create task" });
  }
});

router.put("/tasks/:id", async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, status, priority, dueDate: dueDate !== undefined ? dueDate || null : undefined },
      { new: true, runValidators: true },
    );
    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }
    res.json(task);
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to update task");
    if (
      err &&
      typeof err === "object" &&
      "name" in err &&
      err.name === "ValidationError"
    ) {
      res.status(400).json({ message: (err as Error).message });
      return;
    }
    res.status(500).json({ message: "Failed to update task" });
  }
});

router.delete("/tasks/:id", async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }
    res.json({ message: "Task deleted successfully" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete task");
    res.status(500).json({ message: "Failed to delete task" });
  }
});

export default router;
