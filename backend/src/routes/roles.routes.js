const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const { requirePermission } = require("../middleware/permissions");
const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");
const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  resetRole,
  getRoleStats,
  bulkUpdatePermissions,
  createRoleTemplate,
  getRoleTemplates,
  getRoleAnalytics,
  getRoleOptimizationSuggestions,
  getComplianceReport,
} = require("../controllers/roles.controller");

// All role management endpoints require authentication
router.use(authenticate);

// Get all roles (admin only)
router.get("/", allowRoles("admin"), getRoles);

// Get role statistics (admin only)
router.get("/stats", allowRoles("admin"), getRoleStats);

// Get role templates (admin only)
router.get("/templates", allowRoles("admin"), getRoleTemplates);

// Get role analytics (admin only)
router.get("/analytics", allowRoles("admin"), getRoleAnalytics);

// Get role optimization suggestions (admin only)
router.get(
  "/optimization",
  allowRoles("admin"),
  getRoleOptimizationSuggestions
);

// Get compliance report (admin only)
router.get("/compliance", allowRoles("admin"), getComplianceReport);

// Get permissions for a specific role (admin only)
router.get(
  "/:name/permissions",
  [param("name").isString().trim().notEmpty()],
  validate,
  allowRoles("admin"),
  getRolePermissions
);

// Create a new role (admin only)
router.post(
  "/",
  [
    body("name").isString().trim().notEmpty().isLength({ min: 2, max: 50 }),
    body("displayName")
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 2, max: 100 }),
    body("description").optional().isString().trim().isLength({ max: 500 }),
    body("color")
      .optional()
      .isString()
      .trim()
      .isIn([
        "red",
        "orange",
        "yellow",
        "green",
        "blue",
        "indigo",
        "purple",
        "pink",
      ]),
    body("permissions").optional().isObject(),
  ],
  validate,
  allowRoles("admin"),
  createRole
);

// Bulk update permissions for multiple roles (admin only)
router.post("/bulk-permissions", allowRoles("admin"), bulkUpdatePermissions);

// Create role template (admin only)
router.post("/templates", allowRoles("admin"), createRoleTemplate);

// Update role permissions and metadata (admin only)
router.put(
  "/:name",
  [
    param("name").isString().trim().notEmpty(),
    body("displayName")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 100 }),
    body("description").optional().isString().trim().isLength({ max: 500 }),
    body("color")
      .optional()
      .isString()
      .trim()
      .isIn([
        "red",
        "orange",
        "yellow",
        "green",
        "blue",
        "indigo",
        "purple",
        "pink",
      ]),
    body("permissions").optional().isObject(),
    body("isActive").optional().isBoolean(),
  ],
  validate,
  allowRoles("admin"),
  updateRole
);

// Reset role to default permissions (admin only)
router.post(
  "/:name/reset",
  [param("name").isString().trim().notEmpty()],
  validate,
  allowRoles("admin"),
  resetRole
);

// Delete a custom role (admin only)
router.delete(
  "/:name",
  [param("name").isString().trim().notEmpty()],
  validate,
  allowRoles("admin"),
  deleteRole
);

module.exports = router;
