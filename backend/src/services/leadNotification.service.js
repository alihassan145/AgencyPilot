const { Notification } = require("../models/Notification");
const Lead = require("../models/Lead");
const User = require("../models/User");

class LeadNotificationService {
  // Create follow-up reminder notification
  async createFollowUpReminder(leadId, userId) {
    try {
      const lead = await Lead.findById(leadId)
        .populate("assignedTo", "name email")
        .populate("createdBy", "name");

      if (!lead) {
        throw new Error("Lead not found");
      }

      const notification = await Notification.createNotification({
        user: lead.assignedTo._id,
        createdBy: userId,
        assignedTo: lead.assignedTo._id,
        type: "client", // Using client type for leads
        category: "reminder",
        priority: "medium",
        title: "Lead Follow-up Reminder",
        message: `Follow-up required for lead: ${lead.companyName} (${lead.contactPerson})`,
        deliveryStatus: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
        metadata: {
          relatedId: lead._id,
          relatedType: "lead",
          actionUrl: `/leads/${lead._id}`,
          tags: ["lead", "follow-up", "reminder"],
          source: "system",
        },
      });

      return notification;
    } catch (error) {
      console.error("Error creating follow-up reminder:", error);
      throw error;
    }
  }

  // Create overdue lead notification
  async createOverdueNotification(leadId, userId) {
    try {
      const lead = await Lead.findById(leadId)
        .populate("assignedTo", "name email")
        .populate("createdBy", "name");

      if (!lead) {
        throw new Error("Lead not found");
      }

      const daysSinceUpdate = Math.floor(
        (new Date() - new Date(lead.updatedAt)) / (1000 * 60 * 60 * 24)
      );

      const notification = await Notification.createNotification({
        user: lead.assignedTo._id,
        createdBy: userId,
        assignedTo: lead.assignedTo._id,
        type: "client",
        category: "warning",
        priority: "high",
        title: "Overdue Lead Alert",
        message: `Lead ${lead.companyName} has been inactive for ${daysSinceUpdate} days. Please take action.`,
        deliveryStatus: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
        metadata: {
          relatedId: lead._id,
          relatedType: "lead",
          actionUrl: `/leads/${lead._id}`,
          tags: ["lead", "overdue", "alert"],
          source: "system",
        },
      });

      return notification;
    } catch (error) {
      console.error("Error creating overdue notification:", error);
      throw error;
    }
  }

  // Create lead conversion notification
  async createConversionNotification(leadId, clientId, userId) {
    try {
      const lead = await Lead.findById(leadId)
        .populate("assignedTo", "name email")
        .populate("createdBy", "name");

      if (!lead) {
        throw new Error("Lead not found");
      }

      // Notify the assigned user
      const assignedNotification = await Notification.createNotification({
        user: lead.assignedTo._id,
        createdBy: userId,
        assignedTo: lead.assignedTo._id,
        type: "client",
        category: "success",
        priority: "medium",
        title: "Lead Converted Successfully",
        message: `Congratulations! Lead ${lead.companyName} has been converted to a client.`,
        deliveryStatus: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
        metadata: {
          relatedId: clientId,
          relatedType: "client",
          actionUrl: `/clients/${clientId}`,
          tags: ["lead", "conversion", "success"],
          source: "system",
        },
      });

      // Notify managers if different from assigned user
      const managers = await User.find({
        role: { $in: ["admin", "manager"] },
        _id: { $ne: lead.assignedTo._id },
        isActive: true,
      });

      const managerNotifications = await Promise.all(
        managers.map((manager) =>
          Notification.createNotification({
            user: manager._id,
            createdBy: userId,
            assignedTo: lead.assignedTo._id,
            type: "client",
            category: "info",
            priority: "low",
            title: "Team Lead Conversion",
            message: `${lead.assignedTo.name} converted lead ${lead.companyName} to a client.`,
            deliveryStatus: {
              inApp: true,
              email: false,
              whatsapp: false,
            },
            metadata: {
              relatedId: clientId,
              relatedType: "client",
              actionUrl: `/clients/${clientId}`,
              tags: ["lead", "conversion", "team"],
              source: "system",
            },
          })
        )
      );

      return {
        assignedNotification,
        managerNotifications,
      };
    } catch (error) {
      console.error("Error creating conversion notification:", error);
      throw error;
    }
  }

  // Create lead assignment notification
  async createAssignmentNotification(leadId, newAssigneeId, userId) {
    try {
      const lead = await Lead.findById(leadId).populate("createdBy", "name");
      const newAssignee = await User.findById(newAssigneeId);

      if (!lead || !newAssignee) {
        throw new Error("Lead or assignee not found");
      }

      const notification = await Notification.createNotification({
        user: newAssigneeId,
        createdBy: userId,
        assignedTo: newAssigneeId,
        type: "client",
        category: "info",
        priority: "medium",
        title: "New Lead Assigned",
        message: `You have been assigned a new lead: ${lead.companyName} (${lead.contactPerson})`,
        deliveryStatus: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
        metadata: {
          relatedId: lead._id,
          relatedType: "lead",
          actionUrl: `/leads/${lead._id}`,
          tags: ["lead", "assignment", "new"],
          source: "system",
        },
      });

      return notification;
    } catch (error) {
      console.error("Error creating assignment notification:", error);
      throw error;
    }
  }

  // Create lead status change notification
  async createStatusChangeNotification(leadId, oldStatus, newStatus, userId) {
    try {
      const lead = await Lead.findById(leadId)
        .populate("assignedTo", "name email")
        .populate("createdBy", "name");

      if (!lead) {
        throw new Error("Lead not found");
      }

      const statusMessages = {
        new: "marked as new",
        contacted: "marked as contacted",
        inprogress: "moved to in progress",
        converted: "converted to client",
        lost: "marked as lost",
      };

      const category =
        newStatus === "converted"
          ? "success"
          : newStatus === "lost"
          ? "warning"
          : "info";

      const priority =
        newStatus === "converted" || newStatus === "lost" ? "medium" : "low";

      const notification = await Notification.createNotification({
        user: lead.assignedTo._id,
        createdBy: userId,
        assignedTo: lead.assignedTo._id,
        type: "client",
        category,
        priority,
        title: "Lead Status Updated",
        message: `Lead ${lead.companyName} has been ${
          statusMessages[newStatus] || "updated"
        }.`,
        deliveryStatus: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
        metadata: {
          relatedId: lead._id,
          relatedType: "lead",
          actionUrl: `/leads/${lead._id}`,
          tags: ["lead", "status", newStatus],
          source: "system",
        },
      });

      return notification;
    } catch (error) {
      console.error("Error creating status change notification:", error);
      throw error;
    }
  }

  // Send daily follow-up reminders (for scheduled job)
  async sendDailyFollowUpReminders() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Find leads that need follow-up today
      const leadsNeedingFollowUp = await Lead.find({
        isActive: true,
        status: { $in: ["new", "contacted", "inprogress"] },
        followUpDate: {
          $gte: today,
          $lt: tomorrow,
        },
      }).populate("assignedTo", "name email");

      const notifications = [];

      for (const lead of leadsNeedingFollowUp) {
        if (lead.assignedTo) {
          const notification = await this.createFollowUpReminder(
            lead._id,
            lead.assignedTo._id
          );
          notifications.push(notification);
        }
      }

      return {
        count: notifications.length,
        notifications,
      };
    } catch (error) {
      console.error("Error sending daily follow-up reminders:", error);
      throw error;
    }
  }

  // Send overdue lead alerts (for scheduled job)
  async sendOverdueAlerts(daysSinceLastActivity = 7) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysSinceLastActivity);

      const overdueLeads = await Lead.find({
        isActive: true,
        status: { $in: ["new", "contacted", "inprogress"] },
        updatedAt: { $lt: cutoffDate },
      }).populate("assignedTo", "name email");

      const notifications = [];

      for (const lead of overdueLeads) {
        if (lead.assignedTo) {
          const notification = await this.createOverdueNotification(
            lead._id,
            lead.assignedTo._id
          );
          notifications.push(notification);
        }
      }

      return {
        count: notifications.length,
        notifications,
      };
    } catch (error) {
      console.error("Error sending overdue alerts:", error);
      throw error;
    }
  }

  // Get lead notification analytics
  async getLeadNotificationAnalytics(userId, dateRange = {}) {
    try {
      const matchStage = {
        user: userId,
        "metadata.relatedType": "lead",
      };

      if (dateRange.start) {
        matchStage.createdAt = { $gte: new Date(dateRange.start) };
      }
      if (dateRange.end) {
        matchStage.createdAt = {
          ...matchStage.createdAt,
          $lte: new Date(dateRange.end),
        };
      }

      const analytics = await Notification.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            unread: { $sum: { $cond: [{ $eq: ["$read", false] }, 1, 0] } },
          },
        },
      ]);

      return analytics;
    } catch (error) {
      console.error("Error getting lead notification analytics:", error);
      throw error;
    }
  }
}

module.exports = new LeadNotificationService();
