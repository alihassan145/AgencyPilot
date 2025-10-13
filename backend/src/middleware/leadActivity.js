const Lead = require("../models/Lead");

// Middleware to track lead activities
const trackLeadActivity = (activityType) => {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json;

    // Override json method to track activity after successful response
    res.json = function (data) {
      // Call original json method first
      const result = originalJson.call(this, data);

      // Track activity if response was successful
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Run activity tracking asynchronously to not block response
        setImmediate(async () => {
          try {
            const leadId = req.params.id || req.body.leadId || data?.data?._id;

            if (leadId) {
              await trackActivity(leadId, activityType, req.user._id, req.body);
            }
          } catch (error) {
            console.error("Error tracking lead activity:", error);
            // Don't throw error as this shouldn't affect the main operation
          }
        });
      }

      return result;
    };

    next();
  };
};

// Function to track specific lead activity
const trackActivity = async (leadId, activityType, userId, metadata = {}) => {
  try {
    const lead = await Lead.findById(leadId);
    if (!lead) return;

    const activity = {
      type: activityType,
      performedBy: userId,
      timestamp: new Date(),
      metadata: {
        ...metadata,
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
      },
    };

    // Add activity to lead's activity log
    if (!lead.activities) {
      lead.activities = [];
    }

    lead.activities.push(activity);

    // Keep only last 50 activities to prevent document from growing too large
    if (lead.activities.length > 50) {
      lead.activities = lead.activities.slice(-50);
    }

    // Update the lead's updatedAt timestamp
    lead.updatedAt = new Date();

    await lead.save();
  } catch (error) {
    console.error("Error saving lead activity:", error);
  }
};

// Activity types
const ACTIVITY_TYPES = {
  CREATED: "created",
  UPDATED: "updated",
  STATUS_CHANGED: "status_changed",
  ASSIGNED: "assigned",
  NOTE_ADDED: "note_added",
  CONVERTED: "converted",
  FOLLOW_UP_SCHEDULED: "follow_up_scheduled",
  REMINDER_SENT: "reminder_sent",
  VIEWED: "viewed",
  CONTACTED: "contacted",
};

module.exports = {
  trackLeadActivity,
  trackActivity,
  ACTIVITY_TYPES,
};
