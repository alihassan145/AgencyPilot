const fetch = (...args) =>
  import("node-fetch")
    .then(({ default: f }) => f(...args))
    .catch(() => null);

const { WhatsAppConfig } = require("../models/WhatsAppConfig");
const { AuditLog } = require("../models/AuditLog");

class WhatsAppService {
  constructor() {
    this.defaultConfig = null;
  }

  async loadDefaultConfig() {
    try {
      this.defaultConfig = await WhatsAppConfig.findOne({ isActive: true });
    } catch (error) {
      console.error("Error loading WhatsApp config:", error);
    }
  }

  async sendTaskCompletedNotification({ task, client, user }) {
    try {
      const config = await this.getActiveConfig();
      if (!config || !config.groupUrl) {
        console.log("No active WhatsApp configuration found");
        return { success: false, error: "No active WhatsApp configuration" };
      }

      const payload = {
        type: "task_completed",
        title: `✅ Task Completed: ${task.title}`,
        message: `Task "${task.title}" has been marked as completed by ${
          user?.name || task.assignedTo?.name || "employee"
        }.\n\n📋 Task Details:\n• Client: ${
          client?.companyName || "N/A"
        }\n• Due Date: ${
          task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "N/A"
        }\n• Priority: ${task.priority || "Medium"}`,
        taskId: String(task._id),
        clientId: client ? String(client._id) : undefined,
        timestamp: new Date().toISOString(),
      };

      const result = await this.sendMessage(config.groupUrl, payload);

      // Log the WhatsApp notification attempt
      await this.logNotificationAttempt({
        type: "task_completion",
        taskId: task._id,
        userId: user?.id,
        success: result.success,
        error: result.error,
        groupUrl: config.groupUrl,
      });

      return result;
    } catch (error) {
      console.error("Error sending WhatsApp notification:", error);
      return { success: false, error: error.message };
    }
  }

  async sendMessage(groupUrl, payload) {
    if (!fetch) {
      return { success: false, error: "Fetch not available" };
    }

    try {
      // Validate group URL
      if (!this.validateGroupUrl(groupUrl)) {
        return { success: false, error: "Invalid WhatsApp group URL" };
      }

      const response = await fetch(groupUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Agency-Pro-WhatsApp-Bot/1.0",
        },
        body: JSON.stringify(payload),
        timeout: 10000, // 10 second timeout
      });

      if (response.ok) {
        return { success: true, response: await response.text() };
      } else {
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  validateGroupUrl(url) {
    if (!url || typeof url !== "string") return false;

    // Basic URL validation - should be HTTPS and contain whatsapp or webhook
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
  }

  async getActiveConfig() {
    try {
      if (!this.defaultConfig) {
        await this.loadDefaultConfig();
      }
      return this.defaultConfig;
    } catch (error) {
      console.error("Error getting active config:", error);
      return null;
    }
  }

  async createOrUpdateConfig({
    groupName,
    groupUrl,
    notificationTypes,
    createdBy,
  }) {
    try {
      // Validate the group URL
      if (!this.validateGroupUrl(groupUrl)) {
        throw new Error("Invalid WhatsApp group URL");
      }

      // Deactivate existing configs
      await WhatsAppConfig.updateMany({}, { isActive: false });

      // Create new config
      const config = await WhatsAppConfig.create({
        groupName,
        groupUrl,
        notificationTypes: notificationTypes || ["task_completion"],
        isActive: true,
        createdBy,
      });

      // Update cached config
      this.defaultConfig = config;

      return { success: true, config };
    } catch (error) {
      console.error("Error creating WhatsApp config:", error);
      return { success: false, error: error.message };
    }
  }

  async getConfigurations() {
    try {
      const configs = await WhatsAppConfig.find({})
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 });
      return configs;
    } catch (error) {
      console.error("Error fetching WhatsApp configs:", error);
      return [];
    }
  }

  async deleteConfiguration(configId) {
    try {
      await WhatsAppConfig.findByIdAndDelete(configId);

      // Reload default config
      await this.loadDefaultConfig();

      return { success: true };
    } catch (error) {
      console.error("Error deleting WhatsApp config:", error);
      return { success: false, error: error.message };
    }
  }

  async logNotificationAttempt({
    type,
    taskId,
    userId,
    success,
    error,
    groupUrl,
  }) {
    try {
      await AuditLog.create({
        action: "whatsapp_notification",
        userId,
        resource: "whatsapp",
        details: {
          type,
          taskId,
          success,
          error,
          groupUrl: groupUrl ? groupUrl.substring(0, 50) + "..." : null, // Truncate for privacy
          timestamp: new Date(),
        },
      });
    } catch (auditError) {
      console.error("Error logging WhatsApp notification attempt:", auditError);
    }
  }

  async getNotificationHistory(filters = {}) {
    try {
      const query = { action: "whatsapp_notification" };

      if (filters.startDate) {
        query.createdAt = { $gte: new Date(filters.startDate) };
      }
      if (filters.endDate) {
        query.createdAt = {
          ...query.createdAt,
          $lte: new Date(filters.endDate),
        };
      }
      if (filters.userId) {
        query.userId = filters.userId;
      }

      const history = await AuditLog.find(query)
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .limit(100);

      return history;
    } catch (error) {
      console.error("Error fetching WhatsApp notification history:", error);
      return [];
    }
  }

  // Test WhatsApp configuration
  async testConfiguration(groupUrl) {
    const testPayload = {
      type: "test",
      title: "🧪 Test Message from Agency Pro",
      message:
        "This is a test message to verify WhatsApp integration is working correctly.",
      timestamp: new Date().toISOString(),
    };

    return await this.sendMessage(groupUrl, testPayload);
  }
}

// Legacy function for backward compatibility
async function sendTaskCompletedNotification({ task, client, user }) {
  const whatsAppService = new WhatsAppService();
  return await whatsAppService.sendTaskCompletedNotification({
    task,
    client,
    user,
  });
}

// Export both the service class and legacy function
const whatsAppService = new WhatsAppService();
module.exports = {
  WhatsAppService,
  whatsAppService,
  sendTaskCompletedNotification,
};
