const { body, validationResult } = require("express-validator");

// Validation rules for creating a lead
const validateCreateLead = [
  body("companyName")
    .trim()
    .notEmpty()
    .withMessage("Company name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Company name must be between 2 and 100 characters"),

  body("contactPerson")
    .trim()
    .notEmpty()
    .withMessage("Contact person is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Contact person name must be between 2 and 50 characters"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .isMobilePhone()
    .withMessage("Please provide a valid phone number"),

  body("source")
    .optional()
    .isIn([
      "website",
      "referral",
      "social_media",
      "cold_call",
      "email_campaign",
      "other",
    ])
    .withMessage("Invalid lead source"),

  body("assignedTo")
    .notEmpty()
    .withMessage("Assigned user is required")
    .isMongoId()
    .withMessage("Invalid user ID"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"])
    .withMessage("Priority must be low, medium, or high"),

  body("followUpDate")
    .optional()
    .isISO8601()
    .withMessage("Follow-up date must be a valid date")
    .custom((value) => {
      if (value && new Date(value) < new Date()) {
        throw new Error("Follow-up date cannot be in the past");
      }
      return true;
    }),

  body("estimatedValue")
    .optional()
    .isNumeric()
    .withMessage("Estimated value must be a number")
    .custom((value) => {
      if (value && value < 0) {
        throw new Error("Estimated value cannot be negative");
      }
      return true;
    }),

  body("notes")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Notes cannot exceed 1000 characters"),
];

// Validation rules for updating a lead
const validateUpdateLead = [
  body("companyName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Company name must be between 2 and 100 characters"),

  body("contactPerson")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Contact person name must be between 2 and 50 characters"),

  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("phone")
    .optional()
    .trim()
    .isMobilePhone()
    .withMessage("Please provide a valid phone number"),

  body("source")
    .optional()
    .isIn([
      "website",
      "referral",
      "social_media",
      "cold_call",
      "email_campaign",
      "other",
    ])
    .withMessage("Invalid lead source"),

  body("assignedTo").optional().isMongoId().withMessage("Invalid user ID"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"])
    .withMessage("Priority must be low, medium, or high"),

  body("status")
    .optional()
    .isIn(["new", "contacted", "inprogress", "converted", "lost"])
    .withMessage("Invalid status"),

  body("followUpDate")
    .optional()
    .isISO8601()
    .withMessage("Follow-up date must be a valid date"),

  body("estimatedValue")
    .optional()
    .isNumeric()
    .withMessage("Estimated value must be a number")
    .custom((value) => {
      if (value && value < 0) {
        throw new Error("Estimated value cannot be negative");
      }
      return true;
    }),

  body("lostReason")
    .optional()
    .isIn([
      "budget",
      "timeline",
      "competitor",
      "no_response",
      "not_interested",
      "other",
    ])
    .withMessage("Invalid lost reason"),
];

// Validation rules for adding a note
const validateAddNote = [
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Note content is required")
    .isLength({ min: 1, max: 1000 })
    .withMessage("Note content must be between 1 and 1000 characters"),
];

// Validation rules for converting lead
const validateConvertLead = [
  body("clientData.companyName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Company name must be between 2 and 100 characters"),

  body("clientData.contactPerson")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Contact person name must be between 2 and 50 characters"),

  body("clientData.email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("clientData.mobile")
    .optional()
    .trim()
    .isMobilePhone()
    .withMessage("Please provide a valid mobile number"),

  body("clientData.plan")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Plan is required for client conversion"),

  body("clientData.startDate")
    .optional()
    .isISO8601()
    .withMessage("Start date must be a valid date"),

  body("clientData.expiryDate")
    .optional()
    .isISO8601()
    .withMessage("Expiry date must be a valid date")
    .custom((value, { req }) => {
      const startDate = req.body.clientData?.startDate;
      if (value && startDate && new Date(value) <= new Date(startDate)) {
        throw new Error("Expiry date must be after start date");
      }
      return true;
    }),

  body("clientData.price")
    .optional()
    .isNumeric()
    .withMessage("Price must be a number")
    .custom((value) => {
      if (value && value < 0) {
        throw new Error("Price cannot be negative");
      }
      return true;
    }),
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((error) => ({
      field: error.path,
      message: error.msg,
      value: error.value,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errorMessages,
    });
  }

  next();
};

// Business logic validation
const validateBusinessRules = (req, res, next) => {
  const { status, lostReason } = req.body;

  // If status is being set to 'lost', lostReason is required
  if (status === "lost" && !lostReason) {
    return res.status(400).json({
      success: false,
      message: "Lost reason is required when marking lead as lost",
    });
  }

  // If status is not 'lost', lostReason should not be provided
  if (status && status !== "lost" && lostReason) {
    return res.status(400).json({
      success: false,
      message: "Lost reason can only be provided when status is lost",
    });
  }

  next();
};

module.exports = {
  validateCreateLead,
  validateUpdateLead,
  validateAddNote,
  validateConvertLead,
  handleValidationErrors,
  validateBusinessRules,
};
