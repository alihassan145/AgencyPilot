const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  listUsers,
  getMe,
  updateMe,
  createUser,
  updateUser,
  deleteUser,
  resetUserPassword,
  bulkUpdateRoles,
  getUsersByRole,
  getUserStats,
  getTeamMembers,
  assignTeamMembers,
  getTeamHierarchy,
  bulkAssignDepartments,
  importUsers,
  exportUsers,
  getAdvancedUserFiltering,
  getUserAnalytics,
} = require("../controllers/users.controller");
const { adminResetPassword } = require("../controllers/auth.controller");

router.use(authenticate);

router.get("/me", getMe);
router.patch("/me", updateMe);
router.get("/stats", allowRoles("admin"), getUserStats);
router.get("/hierarchy", allowRoles("admin", "manager"), getTeamHierarchy);
router.get("/role/:role", allowRoles("admin"), getUsersByRole);
router.get("/:managerId/team", allowRoles("admin", "manager"), getTeamMembers);
router.get("/", allowRoles("admin"), listUsers);
router.post("/", allowRoles("admin"), createUser);
router.post("/bulk-roles", allowRoles("admin"), bulkUpdateRoles);
router.post("/bulk-departments", allowRoles("admin"), bulkAssignDepartments);
router.post("/import", allowRoles("admin"), importUsers);
router.get("/export", allowRoles("admin"), exportUsers);
router.get("/filter", allowRoles("admin"), getAdvancedUserFiltering);
router.get("/analytics", allowRoles("admin"), getUserAnalytics);
router.post("/:managerId/assign-team", allowRoles("admin"), assignTeamMembers);
router.patch("/:id", allowRoles("admin"), updateUser);
router.post("/:id/reset-password", allowRoles("admin"), resetUserPassword);
router.post(
  "/:id/reset-password-legacy",
  allowRoles("admin"),
  adminResetPassword
); // Keep for backward compatibility
router.delete("/:id", allowRoles("admin"), deleteUser);

module.exports = router;
