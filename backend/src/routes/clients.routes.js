const router = require("express").Router();
const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  createClient,
  listClients,
  getClient,
  updateClient,
  deleteClient,
  checkClientDependencies,
  getClientStats,
  getMonthlyReport,
  getClientLifecycleReport,
  getPlanAnalytics,
} = require("../controllers/clients.controller");

router.use(authenticate);

router.get("/", allowRoles("employee+"), listClients);
router.get("/stats", allowRoles("manager+"), getClientStats);
router.get("/reports/monthly", allowRoles("manager+"), getMonthlyReport);
router.get(
  "/reports/lifecycle",
  allowRoles("manager+"),
  getClientLifecycleReport
);
router.get("/reports/analytics", allowRoles("manager+"), getPlanAnalytics);
router.get("/:id", allowRoles("employee+"), getClient);
router.get("/:id/dependencies", allowRoles("admin"), checkClientDependencies);

router.post(
  "/",
  allowRoles("admin"),
  [
    body("companyName")
      .isString()
      .notEmpty()
      .withMessage("Company name is required"),
    body("contactPerson")
      .isString()
      .notEmpty()
      .withMessage("Contact person is required"),
    body("mobile")
      .isString()
      .notEmpty()
      .withMessage("Mobile number is required"),
    body("email").isEmail().withMessage("Valid email is required"),
    body("plan").isString().notEmpty().withMessage("Plan is required"),
    body("startDate").isISO8601().withMessage("Valid start date is required"),
    body("expiryDate").isISO8601().withMessage("Valid expiry date is required"),
    body("price").optional().isNumeric().withMessage("Price must be a number"),
    body("address").optional().isString(),
  ],
  validate,
  createClient
);
router.patch(
  "/:id",
  allowRoles("admin"),
  [
    param("id").isString().notEmpty().withMessage("Client ID is required"),
    body("companyName")
      .optional()
      .isString()
      .notEmpty()
      .withMessage("Company name cannot be empty"),
    body("contactPerson")
      .optional()
      .isString()
      .notEmpty()
      .withMessage("Contact person cannot be empty"),
    body("mobile")
      .optional()
      .isString()
      .notEmpty()
      .withMessage("Mobile number cannot be empty"),
    body("email").optional().isEmail().withMessage("Valid email is required"),
    body("plan")
      .optional()
      .isString()
      .notEmpty()
      .withMessage("Plan cannot be empty"),
    body("startDate")
      .optional()
      .isISO8601()
      .withMessage("Valid start date is required"),
    body("expiryDate")
      .optional()
      .isISO8601()
      .withMessage("Valid expiry date is required"),
    body("price").optional().isNumeric().withMessage("Price must be a number"),
    body("status")
      .optional()
      .isIn(["active", "expired", "suspended"])
      .withMessage("Invalid status"),
  ],
  validate,
  updateClient
);
router.delete(
  "/:id",
  allowRoles("admin"),
  [param("id").isString().notEmpty()],
  validate,
  deleteClient
);

module.exports = router;
