const router = require("express").Router();
const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
  approveTask,
  getPendingTasks,
  getTaskSummary,
  getTaskHistory,
  getClientDashboard,
  sendWhatsAppNotification,
} = require("../controllers/tasks.controller");

router.use(authenticate);

// Client dashboard endpoint
router.get("/client/dashboard", allowRoles("client"), getClientDashboard);

// Task summary and analytics endpoint
router.get("/summary", getTaskSummary);

// Pending tasks for approval
router.get("/pending", allowRoles("manager+"), getPendingTasks);

// Task approval endpoint
router.post(
  "/:taskId/approve",
  allowRoles("manager+"),
  [
    param("taskId").isString().notEmpty(),
    body("approved").isBoolean(),
    body("rejectionReason").optional().isString(),
  ],
  validate,
  approveTask
);

// WhatsApp notification endpoint for completed tasks
router.post(
  "/:id/whatsapp",
  allowRoles("manager+"),
  [param("id").isString().notEmpty()],
  validate,
  sendWhatsAppNotification
);

router.get("/", listTasks);
router.get("/:id", getTask);
router.get("/:id/history", getTaskHistory);
router.post(
  "/",
  allowRoles("client+"), // Allow clients to create tasks
  [
    body("title").isString().notEmpty(),
    body("assignedTo").optional().isString(),
    body("reportingManager").optional().isString(),
    body("priority").optional().isIn(["low", "medium", "high"]),
    body("status").optional().isIn(["todo", "in_progress", "done"]),
    body("projectId").optional().isString(),
    body("projectName").optional().isString(),
  ],
  validate,
  createTask
);
router.patch(
  "/:id",
  allowRoles("client+"), // Allow clients to update their tasks
  [param("id").isString().notEmpty()],
  validate,
  updateTask
);
router.delete(
  "/:id",
  allowRoles("client+"), // Allow clients to delete their pending tasks
  [param("id").isString().notEmpty()],
  validate,
  deleteTask
);

module.exports = router;
