const router = require("express").Router();
const { body, query } = require("express-validator");
const { validate } = require("../middleware/validate");
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  getClientDashboard,
  getClientTasks,
  createTaskRequest,
  getClientCalendar,
  getClientReports,
  getClientNotifications,
  getClientProjects,
} = require("../controllers/client.controller");

// All routes require authentication and client role
router.use(authenticate);
router.use(allowRoles("client"));

// Client dashboard
router.get("/dashboard", getClientDashboard);

// Client tasks
router.get(
  "/tasks",
  [
    query("projectId").optional().isString(),
    query("status").optional().isIn(["todo", "in_progress", "done"]),
    query("approvalStatus")
      .optional()
      .isIn(["pending", "approved", "rejected"]),
  ],
  validate,
  getClientTasks
);

// Create task request
router.post(
  "/tasks",
  [
    body("title").isString().notEmpty(),
    body("description").optional().isString(),
    body("priority").optional().isIn(["low", "medium", "high"]),
    body("dueDate").optional().isISO8601(),
    body("projectId").optional().isString(),
    body("projectName").optional().isString(),
  ],
  validate,
  createTaskRequest
);

// Client calendar
router.get(
  "/calendar",
  [
    query("start").optional().isISO8601(),
    query("end").optional().isISO8601(),
    query("projectId").optional().isString(),
  ],
  validate,
  getClientCalendar
);

// Client reports
router.get(
  "/reports",
  [
    query("projectId").optional().isString(),
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
  ],
  validate,
  getClientReports
);

// Client notifications
router.get(
  "/notifications",
  [
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("skip").optional().isInt({ min: 0 }),
    query("unreadOnly").optional().isBoolean(),
  ],
  validate,
  getClientNotifications
);

// Client projects
router.get("/projects", getClientProjects);

module.exports = router;
