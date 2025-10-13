const mongoose = require("mongoose");

const whatsappConfigSchema = new mongoose.Schema(
  {
    groupName: {
      type: String,
      required: true,
      trim: true,
    },
    groupUrl: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: function (url) {
          try {
            const urlObj = new URL(url);
            return (
              urlObj.protocol === "https:" &&
              (url.includes("whatsapp") ||
                url.includes("webhook") ||
                url.includes("api"))
            );
          } catch {
            return false;
          }
        },
        message:
          "Invalid WhatsApp group URL. Must be HTTPS and contain whatsapp, webhook, or api.",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    notificationTypes: [
      {
        type: String,
        enum: [
          "task_completion",
          "leave_request",
          "attendance_alert",
          "report_submission",
          "client_update",
          "system_alert",
        ],
        default: "task_completion",
      },
    ],
    description: {
      type: String,
      trim: true,
    },
    // Configuration settings
    settings: {
      enableTaskCompletion: { type: Boolean, default: true },
      enableLeaveRequests: { type: Boolean, default: false },
      enableAttendanceAlerts: { type: Boolean, default: false },
      enableReportSubmissions: { type: Boolean, default: false },
      enableClientUpdates: { type: Boolean, default: false },
      enableSystemAlerts: { type: Boolean, default: false },
      messageFormat: {
        type: String,
        enum: ["simple", "detailed", "custom"],
        default: "detailed",
      },
      includeEmojis: { type: Boolean, default: true },
      includeTimestamp: { type: Boolean, default: true },
    },
    // Rate limiting
    rateLimiting: {
      enabled: { type: Boolean, default: true },
      maxMessagesPerHour: { type: Number, default: 50 },
      maxMessagesPerDay: { type: Number, default: 200 },
    },
    // Usage statistics
    stats: {
      totalMessagesSent: { type: Number, default: 0 },
      successfulMessages: { type: Number, default: 0 },
      failedMessages: { type: Number, default: 0 },
      lastMessageSent: { type: Date },
      lastSuccessfulMessage: { type: Date },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for success rate
whatsappConfigSchema.virtual("successRate").get(function () {
  if (this.stats.totalMessagesSent === 0) return 0;
  return (
    (this.stats.successfulMessages / this.stats.totalMessagesSent) *
    100
  ).toFixed(2);
});

// Index for active configurations
whatsappConfigSchema.index({ isActive: 1 });
whatsappConfigSchema.index({ createdBy: 1 });

// Pre-save middleware to ensure only one active config
whatsappConfigSchema.pre("save", async function (next) {
  if (this.isActive && this.isNew) {
    // Deactivate other configs when creating a new active one
    await this.constructor.updateMany(
      { _id: { $ne: this._id } },
      { isActive: false }
    );
  }
  next();
});

// Method to increment message stats
whatsappConfigSchema.methods.incrementStats = function (success = true) {
  this.stats.totalMessagesSent += 1;
  this.stats.lastMessageSent = new Date();

  if (success) {
    this.stats.successfulMessages += 1;
    this.stats.lastSuccessfulMessage = new Date();
  } else {
    this.stats.failedMessages += 1;
  }

  return this.save();
};

// Static method to get active configuration
whatsappConfigSchema.statics.getActiveConfig = function () {
  return this.findOne({ isActive: true }).populate("createdBy", "name email");
};

// Static method to create new config and deactivate others
whatsappConfigSchema.statics.createActiveConfig = function (configData) {
  return this.create({ ...configData, isActive: true });
};

const WhatsAppConfig = mongoose.model("WhatsAppConfig", whatsappConfigSchema);

module.exports = { WhatsAppConfig };
