const mongoose = require("mongoose");

const notificationPreferencesSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Delivery method preferences
    deliveryMethods: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      whatsapp: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
    },

    // Notification type preferences
    typePreferences: {
      task: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: false },
          whatsapp: { type: Boolean, default: false },
        },
      },
      leave: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: true },
          whatsapp: { type: Boolean, default: false },
        },
      },
      attendance: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "high",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: false },
          whatsapp: { type: Boolean, default: false },
        },
      },
      payroll: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: true },
          whatsapp: { type: Boolean, default: false },
        },
      },
      client: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: false },
          whatsapp: { type: Boolean, default: false },
        },
      },
      report: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: false },
          whatsapp: { type: Boolean, default: false },
        },
      },
      system: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "high",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: true },
          whatsapp: { type: Boolean, default: false },
        },
      },
      security: {
        enabled: { type: Boolean, default: true },
        priority: {
          type: String,
          enum: ["all", "high", "urgent"],
          default: "all",
        },
        deliveryMethods: {
          inApp: { type: Boolean, default: true },
          email: { type: Boolean, default: true },
          whatsapp: { type: Boolean, default: true },
        },
      },
    },

    // Quiet hours (no notifications during these times)
    quietHours: {
      enabled: { type: Boolean, default: false },
      startTime: { type: String, default: "22:00" }, // 24-hour format
      endTime: { type: String, default: "08:00" },
      timezone: { type: String, default: "UTC" },
    },

    // Digest preferences (summary notifications)
    digest: {
      enabled: { type: Boolean, default: false },
      frequency: {
        type: String,
        enum: ["daily", "weekly", "monthly"],
        default: "daily",
      },
      time: { type: String, default: "09:00" }, // 24-hour format
      includeTypes: [
        {
          type: String,
          enum: [
            "task",
            "leave",
            "attendance",
            "payroll",
            "client",
            "report",
            "system",
          ],
        },
      ],
    },

    // Auto-archive settings
    autoArchive: {
      enabled: { type: Boolean, default: true },
      afterDays: { type: Number, default: 30 },
      readNotifications: { type: Boolean, default: true },
      lowPriorityNotifications: { type: Boolean, default: true },
    },

    // Contact information for external notifications
    contactInfo: {
      email: { type: String },
      whatsappNumber: { type: String },
      pushToken: { type: String }, // For mobile push notifications
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for user lookup
notificationPreferencesSchema.index({ user: 1 });

// Static method to get or create preferences for a user
notificationPreferencesSchema.statics.getOrCreateForUser = async function (
  userId
) {
  let preferences = await this.findOne({ user: userId });

  if (!preferences) {
    preferences = await this.create({ user: userId });
  }

  return preferences;
};

// Method to check if notification should be delivered
notificationPreferencesSchema.methods.shouldDeliver = function (notification) {
  const typePrefs = this.typePreferences[notification.type];

  if (!typePrefs || !typePrefs.enabled) {
    return false;
  }

  // Check priority filter
  if (typePrefs.priority !== "all") {
    const priorityLevels = { low: 1, medium: 2, high: 3, urgent: 4 };
    const minLevel = priorityLevels[typePrefs.priority];
    const notificationLevel = priorityLevels[notification.priority];

    if (notificationLevel < minLevel) {
      return false;
    }
  }

  // Check quiet hours
  if (this.quietHours.enabled) {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM format

    if (this.isInQuietHours(currentTime)) {
      return false;
    }
  }

  return true;
};

// Method to get delivery methods for a notification type
notificationPreferencesSchema.methods.getDeliveryMethods = function (
  notificationType
) {
  const typePrefs = this.typePreferences[notificationType];

  if (!typePrefs) {
    return this.deliveryMethods;
  }

  return {
    inApp: typePrefs.deliveryMethods.inApp && this.deliveryMethods.inApp,
    email: typePrefs.deliveryMethods.email && this.deliveryMethods.email,
    whatsapp:
      typePrefs.deliveryMethods.whatsapp && this.deliveryMethods.whatsapp,
    push: typePrefs.deliveryMethods.push && this.deliveryMethods.push,
  };
};

// Method to check if current time is in quiet hours
notificationPreferencesSchema.methods.isInQuietHours = function (currentTime) {
  const start = this.quietHours.startTime;
  const end = this.quietHours.endTime;

  // Handle overnight quiet hours (e.g., 22:00 to 08:00)
  if (start > end) {
    return currentTime >= start || currentTime <= end;
  }

  // Handle same-day quiet hours (e.g., 12:00 to 14:00)
  return currentTime >= start && currentTime <= end;
};

const NotificationPreferences = mongoose.model(
  "NotificationPreferences",
  notificationPreferencesSchema
);

module.exports = { NotificationPreferences };
