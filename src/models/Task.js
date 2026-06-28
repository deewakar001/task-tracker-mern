const mongoose = require("mongoose");

// ── Sub-schemas ────────────────────────────────────────────────────────
const subtaskSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  completed: { type: Boolean, default: false },
}, { _id: true });

const commentSchema = new mongoose.Schema({
  text:      { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const labelSchema = new mongoose.Schema({
  name:  { type: String, required: true },
  color: { type: String, default: "#6c63ff" },
}, { _id: true });

// ── Main Task Schema ───────────────────────────────────────────────────
const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "User",
      required: true,
    },
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: {
      type:    String,
      enum:    ["Todo", "In Progress", "Done"],
      default: "Todo",
    },
    priority: {
      type:    String,
      enum:    ["Low", "Medium", "High"],
      default: "Medium",
    },
    dueDate:    { type: Date, default: null },
    labels:     [labelSchema],
    subtasks:   [subtaskSchema],
    comments:   [commentSchema],
    // Recurring task config
    recurring: {
      enabled:   { type: Boolean, default: false },
      frequency: { type: String, enum: ["daily", "weekly", "monthly"], default: "weekly" },
    },
  },
  { timestamps: true }
);

// Indexes for fast per-user queries
taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, dueDate: 1 });

module.exports = mongoose.model("Task", taskSchema);
