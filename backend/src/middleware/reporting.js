const Report = require("../models/Report");
const { getUserPermissions } = require("./permissions");

// Middleware to validate report access permissions
const validateReportAccess = async (req, res, next) => {
  try {
    const user = req.user;
    const reportId = req.params.id;

    // For creating reports, check general reporting permissions
    if (req.method === "POST" && req.path === "/generate") {
      const permissions = await getUserPermissions(user.role);

      if (!permissions["reports-add"]) {
        return res.status(403).json({
          success: false,
          message: "Insufficient permissions to generate reports",
        });
      }

      return next();
    }

    // For accessing specific reports, check report-level permissions
    if (reportId) {
      const report = await Report.findById(reportId);

      if (!report) {
        return res.status(404).json({
          success: false,
          message: "Report not found",
        });
      }

      // Check if user can access this report
      if (!report.canUserView(user._id, user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied to this report",
        });
      }
    }

    next();
  } catch (error) {
    console.error("Report access validation error:", error);
    res.status(500).json({
      success: false,
      message: "Error validating report access",
    });
  }
};

// Middleware to validate report approval permissions
const validateApprovalPermissions = async (req, res, next) => {
  try {
    const user = req.user;

    // Only managers and admins can approve reports
    if (!["admin", "manager"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to approve reports",
      });
    }

    const permissions = await getUserPermissions(user.role);

    if (!permissions["reports-approve"]) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to approve reports",
      });
    }

    next();
  } catch (error) {
    console.error("Report approval validation error:", error);
    res.status(500).json({
      success: false,
      message: "Error validating approval permissions",
    });
  }
};

// Middleware to validate report export permissions
const validateExportPermissions = async (req, res, next) => {
  try {
    const user = req.user;
    const permissions = await getUserPermissions(user.role);

    if (!permissions["reports-export"]) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to export reports",
      });
    }

    next();
  } catch (error) {
    console.error("Report export validation error:", error);
    res.status(500).json({
      success: false,
      message: "Error validating export permissions",
    });
  }
};

// Middleware to filter report data based on user scope
const filterReportData = async (req, res, next) => {
  try {
    const user = req.user;

    // Store original send method
    const originalSend = res.json;

    // Override send method to filter data
    res.json = function (data) {
      if (data.success && data.data) {
        // Filter report data based on user permissions
        if (Array.isArray(data.data)) {
          data.data = data.data.filter((report) =>
            report.canUserView ? report.canUserView(user._id, user.role) : true
          );
        } else if (data.data.reports) {
          data.data.reports = data.data.reports.filter((report) =>
            report.canUserView ? report.canUserView(user._id, user.role) : true
          );
        }
      }

      // Call original send method
      originalSend.call(this, data);
    };

    next();
  } catch (error) {
    console.error("Report data filtering error:", error);
    next();
  }
};

// Middleware to validate report generation limits
const validateReportLimits = async (req, res, next) => {
  try {
    const user = req.user;
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    // Check rate limiting for report generation
    const recentReports = await Report.countDocuments({
      generatedBy: user._id,
      createdAt: { $gte: oneHourAgo },
    });

    // Limit based on user role
    let maxReportsPerHour;
    switch (user.role) {
      case "admin":
        maxReportsPerHour = 50;
        break;
      case "manager":
        maxReportsPerHour = 20;
        break;
      case "employee":
        maxReportsPerHour = 10;
        break;
      case "client":
        maxReportsPerHour = 5;
        break;
      default:
        maxReportsPerHour = 5;
    }

    if (recentReports >= maxReportsPerHour) {
      return res.status(429).json({
        success: false,
        message: `Rate limit exceeded. Maximum ${maxReportsPerHour} reports per hour allowed.`,
      });
    }

    next();
  } catch (error) {
    console.error("Report limits validation error:", error);
    next();
  }
};

// Middleware to log report access for audit
const logReportAccess = async (req, res, next) => {
  try {
    const user = req.user;
    const reportId = req.params.id;
    const action = req.method;

    // Log the access attempt
    const { AuditLog } = require("../models/AuditLog");

    await AuditLog.create({
      action: "report_access",
      userId: user._id,
      resource: "reports",
      details: {
        reportId,
        method: action,
        path: req.path,
        userAgent: req.get("User-Agent"),
        ipAddress: req.ip,
      },
    });

    next();
  } catch (error) {
    console.error("Report access logging error:", error);
    next(); // Don't block the request if logging fails
  }
};

module.exports = {
  validateReportAccess,
  validateApprovalPermissions,
  validateExportPermissions,
  filterReportData,
  validateReportLimits,
  logReportAccess,
};
