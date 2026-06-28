const Task = require("../models/Task");

// ── Helper ─────────────────────────────────────────────────────────────
const userFilter = (req, extra = {}) => ({ userId: req.user._id, ...extra });

// ── GET /api/tasks ─────────────────────────────────────────────────────
const getTasks = async (req, res) => {
  try {
    const { status, priority, search, sort, label } = req.query;
    const filter = userFilter(req);

    if (status)   filter.status   = status;
    if (priority) filter.priority = priority;
    if (label)    filter["labels.name"] = label;
    if (search) {
      filter.$or = [
        { title:       { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const sortMap = {
      newest:   { createdAt: -1 },
      oldest:   { createdAt:  1 },
      dueDate:  { dueDate:    1 },
      priority: { priority:  -1 },
    };
    const sortBy = sortMap[sort] || { createdAt: -1 };

    const tasks = await Task.find(filter).sort(sortBy).lean();
    return res.json({ tasks, count: tasks.length });
  } catch (err) {
    console.error("getTasks error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// ── GET /api/tasks/stats ───────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const uid  = req.user._id;
    const now  = new Date();

    const [total, todo, inProgress, done, overdue] = await Promise.all([
      Task.countDocuments({ userId: uid }),
      Task.countDocuments({ userId: uid, status: "Todo" }),
      Task.countDocuments({ userId: uid, status: "In Progress" }),
      Task.countDocuments({ userId: uid, status: "Done" }),
      Task.countDocuments({ userId: uid, status: { $ne: "Done" }, dueDate: { $lt: now } }),
    ]);

    // Priority breakdown
    const priorityAgg = await Task.aggregate([
      { $match: { userId: uid } },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]);

    // Completion over last 7 days
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const recentDone   = await Task.find({
      userId: uid,
      status: "Done",
      updatedAt: { $gte: sevenDaysAgo },
    }).select("updatedAt").lean();

    return res.json({ total, todo, inProgress, done, overdue, priorityAgg, recentDone });
  } catch (err) {
    console.error("getStats error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// ── POST /api/tasks ────────────────────────────────────────────────────
const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, labels, subtasks, recurring } = req.body;
    if (!title) return res.status(400).json({ error: "title is required" });

    const task = await Task.create({
      userId: req.user._id,
      title, description, status, priority, dueDate, labels, subtasks, recurring,
    });
    return res.status(201).json({ task });
  } catch (err) {
    console.error("createTask error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// ── GET /api/tasks/:id ─────────────────────────────────────────────────
const getTask = async (req, res) => {
  try {
    const task = await Task.findOne(userFilter(req, { _id: req.params.id }));
    if (!task) return res.status(404).json({ error: "Task not found" });
    return res.json({ task });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
};

// ── PUT /api/tasks/:id ─────────────────────────────────────────────────
const updateTask = async (req, res) => {
  try {
    const task = await Task.findOneAndUpdate(
      userFilter(req, { _id: req.params.id }),
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: "Task not found" });
    return res.json({ task });
  } catch (err) {
    console.error("updateTask error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// ── DELETE /api/tasks/:id ──────────────────────────────────────────────
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete(userFilter(req, { _id: req.params.id }));
    if (!task) return res.status(404).json({ error: "Task not found" });
    return res.json({ message: "Task deleted" });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
};

// ── POST /api/tasks/:id/comments ───────────────────────────────────────
const addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "text is required" });

    const task = await Task.findOneAndUpdate(
      userFilter(req, { _id: req.params.id }),
      { $push: { comments: { text } } },
      { new: true }
    );
    if (!task) return res.status(404).json({ error: "Task not found" });
    return res.json({ task });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
};

// ── POST /api/tasks/bulk ───────────────────────────────────────────────
const bulkAction = async (req, res) => {
  try {
    const { ids, action, status } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0)
      return res.status(400).json({ error: "ids array required" });

    const filter = { userId: req.user._id, _id: { $in: ids } };

    if (action === "delete") {
      await Task.deleteMany(filter);
      return res.json({ message: `${ids.length} task(s) deleted` });
    }
    if (action === "updateStatus" && status) {
      await Task.updateMany(filter, { status });
      return res.json({ message: `${ids.length} task(s) updated to ${status}` });
    }
    return res.status(400).json({ error: "Invalid bulk action" });
  } catch (err) {
    console.error("bulkAction error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// ── GET /api/tasks/export ──────────────────────────────────────────────
const exportCSV = async (req, res) => {
  try {
    const tasks = await Task.find(userFilter(req)).lean();

    const header = "Title,Description,Status,Priority,Due Date,Labels,Subtasks Done,Created At\n";
    const rows   = tasks.map(t => {
      const labelNames   = (t.labels   || []).map(l => l.name).join("|");
      const subtasksDone = (t.subtasks || []).filter(s => s.completed).length;
      const due          = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "";
      const created      = new Date(t.createdAt).toLocaleDateString();
      // Escape quotes
      const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
      return [
        esc(t.title), esc(t.description), esc(t.status),
        esc(t.priority), esc(due), esc(labelNames),
        esc(subtasksDone), esc(created),
      ].join(",");
    }).join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=tasks.csv");
    return res.send(header + rows);
  } catch (err) {
    console.error("exportCSV error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

module.exports = { getTasks, getStats, createTask, getTask, updateTask, deleteTask, addComment, bulkAction, exportCSV };
