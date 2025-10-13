const router = require("express").Router();
const { query, body } = require("express-validator");
const { validate } = require("../middleware/validate");
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  validateAttendancePermissions,
  validateGracePeriod,
} = require("../middleware/attendanceTracking");
const {
  checkIn,
  checkOut,
  listAttendance,
  getCurrentStatus,
  getMonthlyStats,
  getTeamStats,
  markAttendanceOverride,
  getAttendanceAlerts,
  addBreak,
} = require("../controllers/attendance.controller");

router.use(authenticate);
router.use(validateAttendancePermissions);

// Check-in/Check-out endpoints
router.post(
  "/check-in",
  allowRoles("employee+"),
  validateGracePeriod,
  [
    body("timestamp").optional().isISO8601(),
    body("location").optional().isString(),
  ],
  validate,
  checkIn
);

router.post(
  "/check-out",
  allowRoles("employee+"),
  validateGracePeriod,
  [
    body("timestamp").optional().isISO8601(),
    body("location").optional().isString(),
  ],
  validate,
  checkOut
);

// Break management
router.post(
  "/break",
  allowRoles("employee+"),
  [
    body("type").optional().isIn(["lunch", "tea", "other"]),
    body("startTime").optional().isISO8601(),
    body("endTime").optional().isISO8601(),
  ],
  validate,
  addBreak
);

// Attendance history and listing
router.get(
  "/",
  allowRoles("employee+"),
  [
    query("employee").optional().isString(),
    query("from").optional().isISO8601(),
    query("to").optional().isISO8601(),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  listAttendance
);

// Current status
router.get("/status", allowRoles("employee+"), getCurrentStatus);

// Monthly statistics
router.get(
  "/stats/monthly",
  allowRoles("employee+"),
  [
    query("year").optional().isInt({ min: 2020, max: 2030 }),
    query("month").optional().isInt({ min: 1, max: 12 }),
    query("employee").optional().isString(),
  ],
  validate,
  getMonthlyStats
);

// Team statistics (managers and admins only)
router.get(
  "/stats/team",
  allowRoles("manager+"),
  [query("date").optional().isISO8601()],
  validate,
  getTeamStats
);

// Attendance alerts
router.get("/alerts", allowRoles("manager+"), getAttendanceAlerts);

// Admin override (admins only)
router.post(
  "/override",
  allowRoles("admin"),
  [
    body("userId").isString().notEmpty(),
    body("date").isISO8601(),
    body("status").isIn(["present", "absent", "half_day", "late", "on_leave"]),
    body("notes").optional().isString(),
  ],
  validate,
  markAttendanceOverride
);

module.exports = router;
