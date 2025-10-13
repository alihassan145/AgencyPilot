const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    // The primary user this notification belongs to (recipient)
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Creator of the notification (useful for manager/team scope)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Explicit assignee (often same as user). Helps with generic team scoping.
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Enhanced notification categorization
    type: {
      type: String,
      enum: [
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
      default: "general",
      required: true,
    },
    category: {
      type: String,
      enum: [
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
      default: "info",
    },

    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },

    // Enhanced priority system
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },

    // Delivery tracking
    deliveryStatus: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      whatsapp: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
    },

    // Metadata for enhanced functionality
    metadata: {
      relatedId: { type: mongoose.Schema.Types.ObjectId }, // Related task, leave, etc.
      relatedType: { type: String }, // 'task', 'leave', 'client', etc.
      actionUrl: { type: String }, // URL to navigate to when clicked
      expiresAt: { type: Date }, // Auto-archive date
      tags: [{ type: String }], // Searchable tags
      source: { type: String, default: "system" }, // 'system', 'manual', 'api'
    },

    // Read tracking
    readAt: { type: Date },

    // Archive status
    archived: { type: Boolean, default: false },
    archivedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ user: 1, type: 1 });
notificationSchema.index({ user: 1, priority: 1 });
notificationSchema.index({ user: 1, archived: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({
  "metadata.relatedId": 1,
  "metadata.relatedType": 1,
});
notificationSchema.index({ "metadata.expiresAt": 1 });

// Virtual for time since creation
notificationSchema.virtual("timeAgo").get(function () {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
});

// Instance methods
notificationSchema.methods.markAsRead = function () {
  this.read = true;
  this.readAt = new Date();
  return this.save();
};

notificationSchema.methods.archive = function () {
  this.archived = true;
  this.archivedAt = new Date();
  return this.save();
};

notificationSchema.methods.isExpired = function () {
  return this.metadata.expiresAt && new Date() > this.metadata.expiresAt;
};

// Static methods
notificationSchema.statics.createNotification = function (data) {
  return this.create({
    ...data,
    metadata: {
      source: "system",
      ...data.metadata,
    },
  });
};

notificationSchema.statics.findByUser = function (userId, options = {}) {
  const query = { user: userId };

  if (options.unreadOnly) query.read = false;
  if (options.type) query.type = options.type;
  if (options.category) query.category = options.category;
  if (options.priority) query.priority = options.priority;
  if (options.excludeArchived !== false) query.archived = { $ne: true };

  return this.find(query)
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .limit(options.limit || 50);
};

notificationSchema.statics.markAllAsRead = function (userId, filters = {}) {
  const query = { user: userId, read: false };
  if (filters.type) query.type = filters.type;
  if (filters.category) query.category = filters.category;

  return this.updateMany(query, {
    read: true,
    readAt: new Date(),
  });
};

notificationSchema.statics.archiveExpired = function () {
  return this.updateMany(
    {
      "metadata.expiresAt": { $lt: new Date() },
      archived: { $ne: true },
    },
    {
      archived: true,
      archivedAt: new Date(),
    }
  );
};

notificationSchema.statics.getAnalytics = function (userId, dateRange = {}) {
  const matchStage = { user: mongoose.Types.ObjectId(userId) };

  if (dateRange.start) {
    matchStage.createdAt = { $gte: new Date(dateRange.start) };
  }
  if (dateRange.end) {
    matchStage.createdAt = {
      ...matchStage.createdAt,
      $lte: new Date(dateRange.end),
    };
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        unread: { $sum: { $cond: [{ $eq: ["$read", false] }, 1, 0] } },
        byType: {
          $push: {
            type: "$type",
            priority: "$priority",
            category: "$category",
            read: "$read",
          },
        },
      },
    },
    {
      $project: {
        total: 1,
        unread: 1,
        read: { $subtract: ["$total", "$unread"] },
        readRate: {
          $multiply: [
            { $divide: [{ $subtract: ["$total", "$unread"] }, "$total"] },
            100,
          ],
        },
        typeBreakdown: {
          $reduce: {
            input: "$byType",
            initialValue: {},
            in: {
              $mergeObjects: [
                "$$value",
                {
                  $arrayToObject: [
                    [
                      {
                        k: "$$this.type",
                        v: {
                          $add: [
                            {
                              $ifNull: [
                                {
                                  $getField: {
                                    field: "$$this.type",
                                    input: "$$value",
                                  },
                                },
                                0,
                              ],
                            },
                            1,
                          ],
                        },
                      },
                    ],
                  ],
                },
              ],
            },
          },
        },
      },
    },
  ]);
};

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = { Notification };
