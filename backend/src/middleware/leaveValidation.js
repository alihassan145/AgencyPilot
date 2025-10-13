const { body, validationResult } = require("express-validator");
const Leave = require("../models/Leave");

// Validation rules for leave request submission
const validateLeaveSubmission = [
  body("leaveType")
    .isIn([
      "sick",
      "casual",
      "annual",
      "maternity",
      "paternity",
      "emergency",
      "other",
    ])
    .withMessage("Invalid leave type"),

  body("startDate")
    .isISO8601()
    .withMessage("Start date must be a valid date")
    .custom((value, { req }) => {
      const startDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Allow past dates only for emergency leaves
      if (!req.body.isEmergency && startDate < today) {
        throw new Error(
          "Start date must be in the future for non-emergency leaves"
        );
      }
      return true;
    }),

  body("endDate")
    .isISO8601()
    .withMessage("End date must be a valid date")
    .custom((value, { req }) => {
      const startDate = new Date(req.body.startDate);
      const endDate = new Date(value);

      if (endDate < startDate) {
        throw new Error("End date must be after start date");
      }

      // Check for reasonable leave duration (max 90 days for maternity, 30 for others)
      const diffDays =
        Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
      const maxDays = req.body.leaveType === "maternity" ? 90 : 30;

      if (diffDays > maxDays) {
        throw new Error(
          `Leave duration cannot exceed ${maxDays} days for ${req.body.leaveType} leave`
        );
      }

      return true;
    }),

  body("reason")
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage("Reason must be between 10 and 500 characters"),

  body("isEmergency")
    .optional()
    .isBoolean()
    .withMessage("isEmergency must be a boolean"),

  body("hasNotice")
    .optional()
    .isBoolean()
    .withMessage("hasNotice must be a boolean"),
];

// Validation rules for leave approval/rejection
const validateLeaveApproval = [
  body("comments")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Comments cannot exceed 500 characters"),
];

const validateLeaveRejection = [
  body("rejectionReason")
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage("Rejection reason must be between 10 and 500 characters"),
];

// Validation rules for leave update
const validateLeaveUpdate = [
  body("leaveType")
    .optional()
    .isIn([
      "sick",
      "casual",
      "annual",
      "maternity",
      "paternity",
      "emergency",
      "other",
    ])
    .withMessage("Invalid leave type"),

  body("startDate")
    .optional()
    .isISO8601()
    .withMessage("Start date must be a valid date"),

  body("endDate")
    .optional()
    .isISO8601()
    .withMessage("End date must be a valid date"),

  body("reason")
    .optional()
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage("Reason must be between 10 and 500 characters"),
];

// Validation rules for adding comments
const validateLeaveComment = [
  body("comment")
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage("Comment must be between 1 and 500 characters"),
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((error) => ({
        field: error.param,
        message: error.msg,
        value: error.value,
      })),
    });
  }
  next();
};

// Business logic validation middleware
const validateLeaveBusinessRules = async (req, res, next) => {
  try {
    const { startDate, endDate, leaveType } = req.body;
    const employeeId = req.user.id;

    // Check for overlapping leaves
    if (startDate && endDate) {
      const overlap = await Leave.checkOverlap(
        employeeId,
        new Date(startDate),
        new Date(endDate)
      );

      if (overlap) {
        return res.status(400).json({
          success: false,
          message: "Leave dates overlap with existing leave request",
          conflictingLeave: {
            id: overlap._id,
            startDate: overlap.startDate,
            endDate: overlap.endDate,
            status: overlap.status,
          },
        });
      }
    }

    // Additional business rules can be added here
    // e.g., check leave balance, company policies, etc.

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error validating leave request",
      error: error.message,
    });
  }
};

// Permission validation for leave operations
const validateLeavePermissions = (action) => {
  return (req, res, next) => {
    const userRole = req.user.role;

    switch (action) {
      case "approve":
      case "reject":
        if (!["admin", "manager"].includes(userRole)) {
          return res.status(403).json({
            success: false,
            message:
              "Only managers and admins can approve/reject leave requests",
          });
        }
        break;

      case "view_all":
        if (userRole === "employee") {
          // Employees can only view their own leaves
          // This will be handled in the controller
        }
        break;

      case "edit":
      case "cancel":
        // Will be validated in controller based on leave ownership
        break;

      default:
        break;
    }

    next();
  };
};

module.exports = {
  validateLeaveSubmission,
  validateLeaveApproval,
  validateLeaveRejection,
  validateLeaveUpdate,
  validateLeaveComment,
  handleValidationErrors,
  validateLeaveBusinessRules,
  validateLeavePermissions,
};
