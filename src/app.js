require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const path    = require("path");
const connectDB      = require("./config/db");
const productRoutes  = require("./routes/products");
const authRoutes     = require("./routes/auth");
const taskRoutes     = require("./routes/tasks");

const app  = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static UI from /public
app.use(express.static(path.join(__dirname, "../public")));

// API Routes
app.use("/api/products", productRoutes);
app.use("/api/auth",     authRoutes);
app.use("/api/tasks",    taskRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Connect to MongoDB then start server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
