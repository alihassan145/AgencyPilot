const { Notification } = require("../models/Notification");
const {
  NotificationPreferences,
} = require("../models/NotificationPreferences");
const { asyncHandler } = require("../utils/asyncHandler");
const { buildScopeQuery, hasPermission } = require("../middleware/permissions");

const listNotifications = asyncHandler(async (req, res) => {
  const {
    type,
    category,
    priority,
    unreadOnly,
    search,
    limit = 50,
    page = 1,
    archived = false,
  } = req.query;

  // Build query based on user's role and permissions
  const baseQuery = await buildScopeQuery(req.user, "notifications");

  // Add filters
  if (type) baseQuery.type = type;
  if (category) baseQuery.category = category;
  if (priority) baseQuery.priority = priority;
  if (unreadOnly === "true") baseQuery.read = false;
  if (archived === "true") {
    baseQuery.archived = true;
  } else {
    baseQuery.archived = { $ne: true };
  }

  // Add search functionality
  if (search) {
    baseQuery.$or = [
      { title: { $regex: search, $options: "i" } },
      { message: { $regex: search, $options: "i" } },
      { "metadata.tags": { $in: [new RegExp(search, "i")] } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [items, total] = await Promise.all([
    Notification.find(baseQuery)
      .populate("user", "name role")
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Notification.countDocuments(baseQuery),
  ]);

  res.json({
    items,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
});

const createNotification = asyncHandler(async (req, res) => {
  const { userId, type, title, message, priority } = req.body;

  // Check if user can create notifications
  if (!(await hasPermission(req.user.role, "notifications-add"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to create notifications",
    });
  }

  const targetUserId = userId || req.user.id;
  const notification = await Notification.create({
    user: targetUserId,
    createdBy: req.user.id,
    assignedTo: targetUserId,
    type: type || "general",
    title,
    message,
    priority: priority || "medium",
  });

  const populated = await Notification.findById(notification._id).populate(
    "user",
    "name role"
  );

  res.status(201).json(populated);
});

const updateNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { type, title, message, read, priority } = req.body;

  // Check if user can edit notifications
  if (!(await hasPermission(req.user.role, "notifications-edit"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to edit notifications",
    });
  }

  // Find notification with scope checking
  const query = await buildScopeQuery(req.user, "notifications", { _id: id });
  const notification = await Notification.findOne(query);

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  const updatePayload = {};
  if (typeof type !== "undefined") updatePayload.type = type;
  if (typeof title !== "undefined") updatePayload.title = title;
  if (typeof message !== "undefined") updatePayload.message = message;
  if (typeof read !== "undefined") updatePayload.read = read;
  if (typeof priority !== "undefined") updatePayload.priority = priority;

  const updated = await Notification.findByIdAndUpdate(id, updatePayload, {
    new: true,
  }).populate("user", "name role");

  res.json(updated);
});

const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if user can delete notifications
  if (!(await hasPermission(req.user.role, "notifications-delete"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to delete notifications",
    });
  }

  // Find notification with scope checking
  const query = await buildScopeQuery(req.user, "notifications", { _id: id });
  const notification = await Notification.findOne(query);

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  await Notification.findByIdAndDelete(id);
  res.json({ message: "Notification deleted successfully" });
});

const markRead = asyncHandler(async (req, res) => {
  // Build query based on user's role and permissions
  const query = await buildScopeQuery(req.user, "notifications", {
    read: false,
  });

  const result = await Notification.updateMany(query, { $set: { read: true } });

  res.json({
    message: "Marked as read",
    modifiedCount: result.modifiedCount,
  });
});

const markSingleRead = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Build query based on user's role and permissions
  const query = await buildScopeQuery(req.user, "notifications", { _id: id });

  const updated = await Notification.findOneAndUpdate(
    query,
    { $set: { read: true } },
    { new: true }
  ).populate("user", "name role");

  if (!updated) {
    return res.status(404).json({ message: "Notification not found" });
  }

  res.json(updated);
});

const exportNotifications = asyncHandler(async (req, res) => {
  // Check if user can export notifications
  if (!(await hasPermission(req.user.role, "notifications-export"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to export notifications",
    });
  }

  // Build query based on user's role and permissions
  const query = await buildScopeQuery(req.user, "notifications");

  const notifications = await Notification.find(query)
    .populate("user", "name role email")
    .sort({ createdAt: -1 });

  // Transform data for CSV export
  const csvData = notifications.map((notification) => ({
    id: notification._id,
    user_name: notification.user?.name || "Unknown",
    user_email: notification.user?.email || "Unknown",
    user_role: notification.user?.role || "Unknown",
    type: notification.type,
    title: notification.title,
    message: notification.message,
    read: notification.read ? "Yes" : "No",
    priority: notification.priority || "medium",
    created_at: notification.createdAt,
    updated_at: notification.updatedAt,
  }));

  res.json({
    data: csvData,
    count: csvData.length,
    exportedAt: new Date().toISOString(),
  });
});

// Get notification preferences for current user
const getPreferences = asyncHandler(async (req, res) => {
  const preferences = await NotificationPreferences.getOrCreateForUser(
    req.user.id
  );
  res.json(preferences);
});

// Update notification preferences for current user
const updatePreferences = asyncHandler(async (req, res) => {
  const preferences = await NotificationPreferences.findOneAndUpdate(
    { user: req.user.id },
    req.body,
    { new: true, upsert: true }
  );

  res.json(preferences);
});

// Get notification analytics for current user
const getAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateRange = {};
  if (startDate) dateRange.start = startDate;
  if (endDate) dateRange.end = endDate;

  const analytics = await Notification.getAnalytics(req.user.id, dateRange);

  // Get additional metrics
  const [totalNotifications, unreadCount, archivedCount] = await Promise.all([
    Notification.countDocuments({ user: req.user.id }),
    Notification.countDocuments({ user: req.user.id, read: false }),
    Notification.countDocuments({ user: req.user.id, archived: true }),
  ]);

  res.json({
    analytics: analytics[0] || { total: 0, unread: 0, read: 0, readRate: 0 },
    summary: {
      total: totalNotifications,
      unread: unreadCount,
      archived: archivedCount,
      active: totalNotifications - archivedCount,
    },
  });
});

// Archive notifications (bulk operation)
const archiveNotifications = asyncHandler(async (req, res) => {
  const { notificationIds, archiveAll = false, filters = {} } = req.body;

  let query = { user: req.user.id, archived: { $ne: true } };

  if (archiveAll) {
    // Apply filters for bulk archive
    if (filters.type) query.type = filters.type;
    if (filters.category) query.category = filters.category;
    if (filters.priority) query.priority = filters.priority;
    if (filters.read !== undefined) query.read = filters.read;
  } else if (notificationIds && notificationIds.length > 0) {
    query._id = { $in: notificationIds };
  } else {
    return res
      .status(400)
      .json({ message: "No notifications specified for archiving" });
  }

  const result = await Notification.updateMany(query, {
    archived: true,
    archivedAt: new Date(),
  });

  res.json({
    message: "Notifications archived successfully",
    archivedCount: result.modifiedCount,
  });
});

// Clean up expired notifications (admin only)
const cleanupExpired = asyncHandler(async (req, res) => {
  // Check if user can manage notifications
  if (!(await hasPermission(req.user.role, "notifications-delete"))) {
    return res.status(403).json({
      error: "Access denied",
      message: "Insufficient permissions to cleanup notifications",
    });
  }

  const result = await Notification.archiveExpired();

  res.json({
    message: "Expired notifications cleaned up successfully",
    archivedCount: result.modifiedCount,
  });
});

// Get notification categories and types (for filtering)
const getMetadata = asyncHandler(async (req, res) => {
  const metadata = {
    types: [
      "general",
      "task",
      "leave",
      "attendance",
      "payroll",
      "client",
      "report",
      "system",
      "whatsapp",
      "security",
    ],
    categories: [
      "info",
      "warning",
      "error",
      "success",
      "reminder",
      "approval",
      "update",
      "alert",
      "announcement",
    ],
    priorities: ["low", "medium", "high", "urgent"],
  };

  res.json(metadata);
});

module.exports = {
  listNotifications,
  createNotification,
  updateNotification,
  deleteNotification,
  markRead,
  markSingleRead,
  exportNotifications,
  getPreferences,
  updatePreferences,
  getAnalytics,
  archiveNotifications,
  cleanupExpired,
  getMetadata,
};
