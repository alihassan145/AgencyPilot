const { WhatsAppConfig } = require("../models/WhatsAppConfig");
const { whatsAppService } = require("../services/whatsapp");
const { asyncHandler } = require("../utils/asyncHandler");
const { hasPermission } = require("../middleware/permissions");

// Get all WhatsApp configurations
const getConfigurations = asyncHandler(async (req, res) => {
  // Only admins can view WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to view WhatsApp configurations",
    });
  }

  const configurations = await whatsAppService.getConfigurations();
  res.json(configurations);
});

// Get active WhatsApp configuration
const getActiveConfiguration = asyncHandler(async (req, res) => {
  // Only admins can view WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to view WhatsApp configuration",
    });
  }

  const config = await WhatsAppConfig.getActiveConfig();
  res.json(config);
});

// Create or update WhatsApp configuration
const createConfiguration = asyncHandler(async (req, res) => {
  // Only admins can manage WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to manage WhatsApp configurations",
    });
  }

  const { groupName, groupUrl, notificationTypes, description, settings } =
    req.body;

  if (!groupName || !groupUrl) {
    return res.status(400).json({
      error: "Validation error",
      message: "Group name and URL are required",
    });
  }

  const result = await whatsAppService.createOrUpdateConfig({
    groupName,
    groupUrl,
    notificationTypes,
    description,
    settings,
    createdBy: req.user.id,
  });

  if (result.success) {
    res.status(201).json(result.config);
  } else {
    res.status(400).json({
      error: "Configuration error",
      message: result.error,
    });
  }
});

// Update WhatsApp configuration
const updateConfiguration = asyncHandler(async (req, res) => {
  // Only admins can manage WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to manage WhatsApp configurations",
    });
  }

  const { id } = req.params;
  const updateData = req.body;

  try {
    const config = await WhatsAppConfig.findById(id);
    if (!config) {
      return res.status(404).json({
        error: "Not found",
        message: "WhatsApp configuration not found",
      });
    }

    // Validate group URL if provided
    if (
      updateData.groupUrl &&
      !whatsAppService.validateGroupUrl(updateData.groupUrl)
    ) {
      return res.status(400).json({
        error: "Validation error",
        message: "Invalid WhatsApp group URL",
      });
    }

    // Update configuration
    Object.assign(config, updateData);
    await config.save();

    // Reload service config if this is the active one
    if (config.isActive) {
      await whatsAppService.loadDefaultConfig();
    }

    res.json(config);
  } catch (error) {
    res.status(400).json({
      error: "Update error",
      message: error.message,
    });
  }
});

// Delete WhatsApp configuration
const deleteConfiguration = asyncHandler(async (req, res) => {
  // Only admins can manage WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to manage WhatsApp configurations",
    });
  }

  const { id } = req.params;

  const result = await whatsAppService.deleteConfiguration(id);

  if (result.success) {
    res.json({ message: "WhatsApp configuration deleted successfully" });
  } else {
    res.status(400).json({
      error: "Delete error",
      message: result.error,
    });
  }
});

// Test WhatsApp configuration
const testConfiguration = asyncHandler(async (req, res) => {
  // Only admins can test WhatsApp configurations
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to test WhatsApp configuration",
    });
  }

  const { groupUrl } = req.body;

  if (!groupUrl) {
    return res.status(400).json({
      error: "Validation error",
      message: "Group URL is required for testing",
    });
  }

  const result = await whatsAppService.testConfiguration(groupUrl);

  if (result.success) {
    res.json({
      success: true,
      message: "Test message sent successfully",
      response: result.response,
    });
  } else {
    res.status(400).json({
      success: false,
      error: "Test failed",
      message: result.error,
    });
  }
});

// Send manual WhatsApp notification
const sendManualNotification = asyncHandler(async (req, res) => {
  // Only admins can send manual notifications
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to send WhatsApp notifications",
    });
  }

  const { title, message, type = "manual" } = req.body;

  if (!title || !message) {
    return res.status(400).json({
      error: "Validation error",
      message: "Title and message are required",
    });
  }

  const config = await whatsAppService.getActiveConfig();
  if (!config) {
    return res.status(400).json({
      error: "Configuration error",
      message: "No active WhatsApp configuration found",
    });
  }

  const payload = {
    type,
    title,
    message,
    timestamp: new Date().toISOString(),
    sentBy: req.user.name || "Admin",
  };

  const result = await whatsAppService.sendMessage(config.groupUrl, payload);

  // Log the manual notification
  await whatsAppService.logNotificationAttempt({
    type: "manual",
    userId: req.user.id,
    success: result.success,
    error: result.error,
    groupUrl: config.groupUrl,
  });

  if (result.success) {
    res.json({
      success: true,
      message: "Notification sent successfully",
    });
  } else {
    res.status(400).json({
      success: false,
      error: "Send failed",
      message: result.error,
    });
  }
});

// Get WhatsApp notification history
const getNotificationHistory = asyncHandler(async (req, res) => {
  // Only admins can view notification history
  if (!(await hasPermission(req.user.role, "settings-manage-whatsapp"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to view WhatsApp notification history",
    });
  }

  const { startDate, endDate, userId } = req.query;

  const filters = {};
  if (startDate) filters.startDate = startDate;
  if (endDate) filters.endDate = endDate;
  if (userId) filters.userId = userId;

  const history = await whatsAppService.getNotificationHistory(filters);
  res.json(history);
});

module.exports = {
  getConfigurations,
  getActiveConfiguration,
  createConfiguration,
  updateConfiguration,
  deleteConfiguration,
  testConfiguration,
  sendManualNotification,
  getNotificationHistory,
};
