const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");
const {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentStats,
  assignUsersToDepartment,
} = require("../controllers/departments.controller");

// All department endpoints require authentication
router.use(authenticate);

// Get department statistics (admin only)
router.get("/stats", allowRoles("admin"), getDepartmentStats);

// Get all departments (admin and managers can view)
router.get("/", allowRoles("admin", "manager"), getDepartments);

// Get single department (admin and managers can view)
router.get(
  "/:id",
  [param("id").isMongoId()],
  validate,
  allowRoles("admin", "manager"),
  getDepartment
);

// Create department (admin only)
router.post(
  "/",
  [
    body("name").isString().trim().notEmpty().isLength({ min: 2, max: 100 }),
    body("description").optional().isString().trim().isLength({ max: 500 }),
    body("manager").optional().isMongoId(),
  ],
  validate,
  allowRoles("admin"),
  createDepartment
);

// Update department (admin only)
router.patch(
  "/:id",
  [
    param("id").isMongoId(),
    body("name")
      .optional()
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 2, max: 100 }),
    body("description").optional().isString().trim().isLength({ max: 500 }),
    body("manager").optional().isMongoId(),
    body("isActive").optional().isBoolean(),
  ],
  validate,
  allowRoles("admin"),
  updateDepartment
);

// Assign users to department (admin only)
router.post(
  "/:id/assign-users",
  [
    param("id").isMongoId(),
    body("userIds").isArray().notEmpty(),
    body("userIds.*").isMongoId(),
  ],
  validate,
  allowRoles("admin"),
  assignUsersToDepartment
);

// Delete department (admin only)
router.delete(
  "/:id",
  [param("id").isMongoId()],
  validate,
  allowRoles("admin"),
  deleteDepartment
);

module.exports = router;
