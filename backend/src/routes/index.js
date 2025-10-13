const router = require("express").Router();

router.use("/auth", require("./auth.routes"));
router.use("/users", require("./users.routes"));
router.use("/dashboard", require("./dashboard.routes"));
router.use("/clients", require("./clients.routes"));
router.use("/client", require("./client.routes")); // Client portal routes
router.use("/tasks", require("./tasks.routes"));
router.use("/leads", require("./leads.routes"));
router.use("/departments", require("./departments.routes"));
router.use("/reports", require("./reports.routes"));
router.use("/attendance", require("./attendance.routes"));
router.use("/leaves", require("./leaves.routes"));
router.use("/payroll", require("./payroll.routes"));
router.use("/notifications", require("./notifications.routes"));
router.use("/whatsapp", require("./whatsapp.routes"));
router.use("/recent-activities", require("./recentActivity.routes"));
router.use("/permissions", require("./permissions.routes"));
router.use("/roles", require("./roles.routes"));
router.use("/audit", require("./audit.routes"));
router.use("/cache", require("./cache.routes"));
router.use("/database", require("./database.routes"));

module.exports = router;
