const cron = require("node-cron");
const leadNotificationService = require("./leadNotification.service");

class LeadSchedulerService {
  constructor() {
    this.jobs = new Map();
  }

  // Start all scheduled jobs
  start() {
    this.startDailyFollowUpReminders();
    this.startOverdueLeadAlerts();
    console.log("Lead scheduler service started");
  }

  // Stop all scheduled jobs
  stop() {
    this.jobs.forEach((job) => {
      if (job) {
        job.destroy();
      }
    });
    this.jobs.clear();
    console.log("Lead scheduler service stopped");
  }

  // Daily follow-up reminders at 9 AM
  startDailyFollowUpReminders() {
    const job = cron.schedule(
      "0 9 * * *", // Every day at 9:00 AM
      async () => {
        try {
          console.log("Running daily follow-up reminders...");
          const result =
            await leadNotificationService.sendDailyFollowUpReminders();
          console.log(`Sent ${result.count} follow-up reminders`);
        } catch (error) {
          console.error("Error in daily follow-up reminders:", error);
        }
      },
      {
        scheduled: false,
        timezone: "America/New_York", // Adjust timezone as needed
      }
    );

    this.jobs.set("dailyFollowUpReminders", job);
    job.start();
    console.log("Daily follow-up reminders scheduled for 9:00 AM");
  }

  // Weekly overdue lead alerts on Monday at 10 AM
  startOverdueLeadAlerts() {
    const job = cron.schedule(
      "0 10 * * 1", // Every Monday at 10:00 AM
      async () => {
        try {
          console.log("Running overdue lead alerts...");
          const result = await leadNotificationService.sendOverdueAlerts(7); // 7 days
          console.log(`Sent ${result.count} overdue lead alerts`);
        } catch (error) {
          console.error("Error in overdue lead alerts:", error);
        }
      },
      {
        scheduled: false,
        timezone: "America/New_York", // Adjust timezone as needed
      }
    );

    this.jobs.set("overdueLeadAlerts", job);
    job.start();
    console.log("Overdue lead alerts scheduled for Monday 10:00 AM");
  }

  // Manual trigger for follow-up reminders (for testing)
  async triggerFollowUpReminders() {
    try {
      console.log("Manually triggering follow-up reminders...");
      const result = await leadNotificationService.sendDailyFollowUpReminders();
      console.log(`Sent ${result.count} follow-up reminders`);
      return result;
    } catch (error) {
      console.error("Error in manual follow-up reminders:", error);
      throw error;
    }
  }

  // Manual trigger for overdue alerts (for testing)
  async triggerOverdueAlerts(days = 7) {
    try {
      console.log("Manually triggering overdue lead alerts...");
      const result = await leadNotificationService.sendOverdueAlerts(days);
      console.log(`Sent ${result.count} overdue lead alerts`);
      return result;
    } catch (error) {
      console.error("Error in manual overdue alerts:", error);
      throw error;
    }
  }

  // Get job status
  getJobStatus() {
    const status = {};
    this.jobs.forEach((job, name) => {
      status[name] = {
        running: job ? job.running : false,
        scheduled: job ? job.scheduled : false,
      };
    });
    return status;
  }
}

module.exports = new LeadSchedulerService();
