const express = require("express");
const router  = express.Router();
const { protect } = require("../middleware/auth");
const {
  getTasks, getStats, createTask, getTask,
  updateTask, deleteTask, addComment, bulkAction, exportCSV,
} = require("../controllers/taskController");

// All task routes require authentication
router.use(protect);

router.get("/export", exportCSV);           // GET  /api/tasks/export
router.get("/stats",  getStats);            // GET  /api/tasks/stats
router.post("/bulk",  bulkAction);          // POST /api/tasks/bulk

router.route("/")
  .get(getTasks)                            // GET  /api/tasks
  .post(createTask);                        // POST /api/tasks

router.route("/:id")
  .get(getTask)                             // GET  /api/tasks/:id
  .put(updateTask)                          // PUT  /api/tasks/:id
  .delete(deleteTask);                      // DELETE /api/tasks/:id

router.post("/:id/comments", addComment);  // POST /api/tasks/:id/comments

module.exports = router;
