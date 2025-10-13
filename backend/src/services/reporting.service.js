const Report = require("../models/Report");
const Task = require("../models/Task");
const User = require("../models/User");
const Client = require("../models/Client");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const AuditLog = require("../models/AuditLog");
const cron = require("node-cron");

class ReportingService {
  constructor() {
    this.scheduledJobs = new Map();
    this.initializeScheduledReports();
  }

  // Initialize scheduled report generation
  initializeScheduledReports() {
    // Run every hour to check for scheduled reports
    cron.schedule("0 * * * *", () => {
      this.processScheduledReports();
    });
  }

  // Process scheduled reports
  async processScheduledReports() {
    try {
      const scheduledReports = await Report.find({
        isScheduled: true,
        "scheduleConfig.isActive": true,
        "scheduleConfig.nextRun": { $lte: new Date() },
      }).populate("generatedBy");

      for (const report of scheduledReports) {
        await this.generateScheduledReport(report);
      }
    } catch (error) {
      console.error("Error processing scheduled reports:", error);
    }
  }

  // Generate a scheduled report
  async generateScheduledReport(reportTemplate) {
    try {
      const reportData = await this.generateReportData(
        reportTemplate.dataSource,
        reportTemplate.filters,
        reportTemplate.generatedBy
      );

      const newReport = new Report({
        title: `${reportTemplate.title} - ${new Date().toLocaleDateString()}`,
        type: reportTemplate.type,
        description: reportTemplate.description,
        dataSource: reportTemplate.dataSource,
        filters: reportTemplate.filters,
        reportData,
        generatedBy: reportTemplate.generatedBy._id,
        approvalStatus: "auto_approved",
        isScheduled: false, // This is a generated instance, not the template
        exportFormat: reportTemplate.exportFormat,
        visibility: reportTemplate.visibility,
        sharedWith: reportTemplate.sharedWith,
      });

      await newReport.save();

      // Update next run time
      reportTemplate.scheduleConfig.lastRun = new Date();
      reportTemplate.scheduleConfig.nextRun = this.calculateNextRun(
        reportTemplate.scheduleConfig.frequency
      );
      await reportTemplate.save();

      console.log(`Scheduled report generated: ${newReport.title}`);
    } catch (error) {
      console.error(
        `Error generating scheduled report ${reportTemplate.title}:`,
        error
      );
    }
  }

  // Calculate next run time based on frequency
  calculateNextRun(frequency) {
    const now = new Date();
    switch (frequency) {
      case "daily":
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
      case "weekly":
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      case "monthly":
        const nextMonth = new Date(now);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        return nextMonth;
      case "quarterly":
        const nextQuarter = new Date(now);
        nextQuarter.setMonth(nextQuarter.getMonth() + 3);
        return nextQuarter;
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  // Auto-update reports when task status changes
  async updateTaskReports(taskId, oldStatus, newStatus, updatedBy) {
    try {
      // Find all task reports that might be affected
      const taskReports = await Report.find({
        dataSource: "tasks",
        isActive: true,
        $or: [
          { "filters.clientId": { $exists: true } },
          { "filters.employeeId": { $exists: true } },
          { "reportData.tasks": { $elemMatch: { _id: taskId } } },
        ],
      });

      for (const report of taskReports) {
        // Regenerate report data
        const updatedData = await this.generateReportData(
          report.dataSource,
          report.filters,
          { _id: report.generatedBy, role: "admin" } // Use admin role for regeneration
        );

        report.reportData = updatedData;
        report.updatedAt = new Date();
        await report.save();
      }

      // Log the update
      await AuditLog.create({
        action: "report_auto_update",
        userId: updatedBy,
        details: {
          taskId,
          oldStatus,
          newStatus,
          reportsUpdated: taskReports.length,
        },
      });
    } catch (error) {
      console.error("Error updating task reports:", error);
    }
  }

  // Generate comprehensive analytics report
  async generateAnalyticsReport(filters = {}, user) {
    const dateRange = filters.dateRange || {
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
      endDate: new Date(),
    };

    const analytics = {
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        days: Math.ceil(
          (dateRange.endDate - dateRange.startDate) / (1000 * 60 * 60 * 24)
        ),
      },
      tasks: await this.getTaskAnalytics(dateRange, user),
      attendance: await this.getAttendanceAnalytics(dateRange, user),
      leaves: await this.getLeaveAnalytics(dateRange, user),
      clients: await this.getClientAnalytics(dateRange, user),
      productivity: await this.getProductivityAnalytics(dateRange, user),
    };

    return analytics;
  }

  // Get task analytics
  async getTaskAnalytics(dateRange, user) {
    const query = this.buildScopeQuery(user);
    query.createdAt = { $gte: dateRange.startDate, $lte: dateRange.endDate };

    const tasks = await Task.find(query);
    const completedTasks = tasks.filter((t) => t.status === "completed");

    return {
      total: tasks.length,
      completed: completedTasks.length,
      inProgress: tasks.filter((t) => t.status === "inprogress").length,
      todo: tasks.filter((t) => t.status === "todo").length,
      completionRate:
        tasks.length > 0
          ? ((completedTasks.length / tasks.length) * 100).toFixed(2)
          : 0,
      averageCompletionTime:
        this.calculateAverageCompletionTime(completedTasks),
      tasksByPriority: {
        high: tasks.filter((t) => t.priority === "high").length,
        medium: tasks.filter((t) => t.priority === "medium").length,
        low: tasks.filter((t) => t.priority === "low").length,
      },
    };
  }

  // Get attendance analytics
  async getAttendanceAnalytics(dateRange, user) {
    const query = this.buildScopeQuery(user);
    query.date = { $gte: dateRange.startDate, $lte: dateRange.endDate };

    const attendance = await Attendance.find(query);
    const presentDays = attendance.filter((a) => a.status === "present");

    return {
      totalDays: attendance.length,
      presentDays: presentDays.length,
      absentDays: attendance.filter((a) => a.status === "absent").length,
      lateDays: attendance.filter((a) => a.isLate).length,
      attendanceRate:
        attendance.length > 0
          ? ((presentDays.length / attendance.length) * 100).toFixed(2)
          : 0,
      averageWorkingHours:
        presentDays.length > 0
          ? (
              presentDays.reduce((sum, a) => sum + (a.workingHours || 0), 0) /
              presentDays.length
            ).toFixed(2)
          : 0,
      punctualityRate:
        presentDays.length > 0
          ? (
              ((presentDays.length -
                attendance.filter((a) => a.isLate).length) /
                presentDays.length) *
              100
            ).toFixed(2)
          : 0,
    };
  }

  // Get leave analytics
  async getLeaveAnalytics(dateRange, user) {
    const query = this.buildScopeQuery(user);
    query.startDate = { $gte: dateRange.startDate, $lte: dateRange.endDate };

    const leaves = await Leave.find(query);

    return {
      total: leaves.length,
      approved: leaves.filter((l) => l.status === "approved").length,
      pending: leaves.filter((l) => l.status === "pending").length,
      rejected: leaves.filter((l) => l.status === "rejected").length,
      totalDays: leaves.reduce((sum, l) => sum + l.days, 0),
      approvalRate:
        leaves.length > 0
          ? (
              (leaves.filter((l) => l.status === "approved").length /
                leaves.length) *
              100
            ).toFixed(2)
          : 0,
      averageLeaveDays:
        leaves.length > 0
          ? (
              leaves.reduce((sum, l) => sum + l.days, 0) / leaves.length
            ).toFixed(2)
          : 0,
    };
  }

  // Get client analytics
  async getClientAnalytics(dateRange, user) {
    const clients = await Client.find({
      isActive: true,
      createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate },
    });

    const now = new Date();
    const expiringSoon = clients.filter((c) => {
      const daysToExpiry =
        (new Date(c.expiryDate) - now) / (1000 * 60 * 60 * 24);
      return daysToExpiry <= 30 && daysToExpiry > 0;
    });

    return {
      total: clients.length,
      active: clients.filter((c) => c.status === "active").length,
      expired: clients.filter((c) => c.status === "expired").length,
      expiringSoon: expiringSoon.length,
      newClients: clients.length,
      retentionRate: this.calculateClientRetentionRate(clients),
    };
  }

  // Get productivity analytics
  async getProductivityAnalytics(dateRange, user) {
    const tasks = await Task.find({
      ...this.buildScopeQuery(user),
      createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate },
    }).populate("assignedTo", "name");

    const attendance = await Attendance.find({
      ...this.buildScopeQuery(user),
      date: { $gte: dateRange.startDate, $lte: dateRange.endDate },
    });

    const completedTasks = tasks.filter((t) => t.status === "completed");
    const totalWorkingHours = attendance.reduce(
      (sum, a) => sum + (a.workingHours || 0),
      0
    );

    return {
      tasksPerDay:
        dateRange.days > 0 ? (tasks.length / dateRange.days).toFixed(2) : 0,
      completedTasksPerDay:
        dateRange.days > 0
          ? (completedTasks.length / dateRange.days).toFixed(2)
          : 0,
      tasksPerWorkingHour:
        totalWorkingHours > 0
          ? (completedTasks.length / totalWorkingHours).toFixed(2)
          : 0,
      averageTasksPerEmployee: this.calculateAverageTasksPerEmployee(tasks),
      productivityScore: this.calculateProductivityScore(tasks, attendance),
    };
  }

  // Helper methods
  buildScopeQuery(user) {
    if (user.role === "admin") {
      return {};
    } else if (user.role === "manager") {
      return { assignedTo: { $in: user.teamMembers || [user._id] } };
    } else {
      return { assignedTo: user._id };
    }
  }

  calculateAverageCompletionTime(completedTasks) {
    if (completedTasks.length === 0) return 0;

    const totalTime = completedTasks.reduce((sum, task) => {
      if (task.dueDate && task.updatedAt) {
        return sum + (task.updatedAt - task.createdAt);
      }
      return sum;
    }, 0);

    return Math.round(
      totalTime / completedTasks.length / (1000 * 60 * 60 * 24)
    ); // Days
  }

  calculateClientRetentionRate(clients) {
    const activeClients = clients.filter((c) => c.status === "active").length;
    return clients.length > 0
      ? ((activeClients / clients.length) * 100).toFixed(2)
      : 0;
  }

  calculateAverageTasksPerEmployee(tasks) {
    const employeeTaskCounts = {};
    tasks.forEach((task) => {
      const employeeId = task.assignedTo._id.toString();
      employeeTaskCounts[employeeId] =
        (employeeTaskCounts[employeeId] || 0) + 1;
    });

    const employees = Object.keys(employeeTaskCounts);
    if (employees.length === 0) return 0;

    const totalTasks = Object.values(employeeTaskCounts).reduce(
      (sum, count) => sum + count,
      0
    );
    return (totalTasks / employees.length).toFixed(2);
  }

  calculateProductivityScore(tasks, attendance) {
    const completedTasks = tasks.filter((t) => t.status === "completed").length;
    const totalTasks = tasks.length;
    const presentDays = attendance.filter((a) => a.status === "present").length;
    const totalDays = attendance.length;

    if (totalTasks === 0 || totalDays === 0) return 0;

    const taskCompletionRate = completedTasks / totalTasks;
    const attendanceRate = presentDays / totalDays;

    // Weighted score: 70% task completion, 30% attendance
    return ((taskCompletionRate * 0.7 + attendanceRate * 0.3) * 100).toFixed(2);
  }

  // Generate report data (reused from controller)
  async generateReportData(dataSource, filters, user) {
    const scopeQuery = this.buildScopeQuery(user);

    switch (dataSource) {
      case "tasks":
        return await this.generateTaskReportData(filters, scopeQuery);
      case "attendance":
        return await this.generateAttendanceReportData(filters, scopeQuery);
      case "leaves":
        return await this.generateLeaveReportData(filters, scopeQuery);
      case "clients":
        return await this.generateClientReportData(filters, scopeQuery);
      case "users":
        return await this.generateUserReportData(filters, scopeQuery);
      case "analytics":
        return await this.generateAnalyticsReport(filters, user);
      default:
        return {};
    }
  }

  // Export report in different formats
  async exportReport(reportId, format = "pdf") {
    const report = await Report.findById(reportId)
      .populate("generatedBy", "name email")
      .populate("filters.clientId", "companyName")
      .populate("filters.employeeId", "name email");

    if (!report) {
      throw new Error("Report not found");
    }

    switch (format.toLowerCase()) {
      case "pdf":
        return await this.generatePDFReport(report);
      case "excel":
        return await this.generateExcelReport(report);
      case "csv":
        return await this.generateCSVReport(report);
      case "json":
        return { data: report.reportData, metadata: report };
      default:
        throw new Error("Unsupported export format");
    }
  }

  // Generate PDF report (placeholder - would need PDF library)
  async generatePDFReport(report) {
    // Implementation would use libraries like puppeteer or pdfkit
    return {
      format: "pdf",
      filename: `${report.title.replace(/\s+/g, "_")}_${Date.now()}.pdf`,
      data: report.reportData,
    };
  }

  // Generate Excel report (placeholder - would need Excel library)
  async generateExcelReport(report) {
    // Implementation would use libraries like exceljs
    return {
      format: "excel",
      filename: `${report.title.replace(/\s+/g, "_")}_${Date.now()}.xlsx`,
      data: report.reportData,
    };
  }

  // Generate CSV report
  async generateCSVReport(report) {
    let csvData = "";

    if (report.dataSource === "tasks" && report.reportData.tasks) {
      csvData = this.convertTasksToCSV(report.reportData.tasks);
    } else if (
      report.dataSource === "attendance" &&
      report.reportData.attendance
    ) {
      csvData = this.convertAttendanceToCSV(report.reportData.attendance);
    }

    return {
      format: "csv",
      filename: `${report.title.replace(/\s+/g, "_")}_${Date.now()}.csv`,
      data: csvData,
    };
  }

  convertTasksToCSV(tasks) {
    const headers = [
      "Title",
      "Assigned To",
      "Client",
      "Status",
      "Priority",
      "Due Date",
      "Created At",
    ];
    const rows = tasks.map((task) => [
      task.title,
      task.assignedTo?.name || "",
      task.client?.companyName || "",
      task.status,
      task.priority,
      task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "",
      new Date(task.createdAt).toLocaleDateString(),
    ]);

    return [headers, ...rows].map((row) => row.join(",")).join("\n");
  }

  convertAttendanceToCSV(attendance) {
    const headers = [
      "Employee",
      "Date",
      "Check In",
      "Check Out",
      "Working Hours",
      "Status",
      "Late",
    ];
    const rows = attendance.map((record) => [
      record.user?.name || "",
      new Date(record.date).toLocaleDateString(),
      record.checkIn ? new Date(record.checkIn).toLocaleTimeString() : "",
      record.checkOut ? new Date(record.checkOut).toLocaleTimeString() : "",
      record.workingHours || 0,
      record.status,
      record.isLate ? "Yes" : "No",
    ]);

    return [headers, ...rows].map((row) => row.join(",")).join("\n");
  }
}

module.exports = new ReportingService();
  // Create automatic task status change report
  async createTaskStatusChangeReport(taskId, oldStatus, newStatus, updatedBy) {
    try {
      const Task = require('../models/Task');
      const task = await Task.findById(taskId)
        .populate('assignedTo', 'name email')
        .populate('client', 'companyName');

      if (!task) return;

      // Check if automatic reporting is enabled for this task/client
      const autoReportingEnabled = await this.isAutoReportingEnabled(task.client, task.assignedTo);
      if (!autoReportingEnabled) return;

      const reportTitle = `Task Status Update - ${task.title}`;
      const reportData = {
        task: {
          id: task._id,
          title: task.title,
          assignedTo: task.assignedTo,
          client: task.client,
          oldStatus,
          newStatus,
          updatedAt: new Date(),
          updatedBy
        },
        statusChange: {
          from: oldStatus,
          to: newStatus,
          timestamp: new Date(),
          updatedBy
        }
      };

      const autoReport = new Report({
        title: reportTitle,
        type: 'task',
        description: `Automatic report for task status change from ${oldStatus} to ${newStatus}`,
        dataSource: 'tasks',
        filters: {
          taskId: taskId,
          statusChange: true
        },
        reportData,
        generatedBy: updatedBy,
        isManual: false,
        approvalStatus: 'auto_approved',
        visibility: 'team',
        tags: ['auto-generated', 'status-change']
      });

      await autoReport.save();

      // Notify relevant stakeholders
      await this.notifyTaskStatusChange(task, oldStatus, newStatus, autoReport._id);

    } catch (error) {
      console.error('Error creating task status change report:', error);
    }
  }

  // Submit manual report for additional tasks
  async submitManualTaskReport(reportData, submittedBy) {
    try {
      const manualReport = new Report({
        title: reportData.title || 'Manual Task Report',
        type: 'task',
        description: reportData.description || 'Manual report submitted by employee',
        dataSource: 'tasks',
        filters: reportData.filters || {},
        reportData: {
          ...reportData,
          submissionType: 'manual',
          additionalTasks: reportData.additionalTasks || [],
          workDescription: reportData.workDescription,
          hoursWorked: reportData.hoursWorked,
          attachments: reportData.attachments || []
        },
        generatedBy: submittedBy,
        isManual: true,
        approvalStatus: 'pending',
        visibility: 'private'
      });

      await manualReport.save();

      // Notify managers for approval
      await this.notifyManagersForApproval(manualReport);

      return manualReport;
    } catch (error) {
      console.error('Error submitting manual task report:', error);
      throw error;
    }
  }

  // Approve or reject manual report
  async processReportApproval(reportId, approvedBy, approved, rejectionReason = '') {
    try {
      const report = await Report.findById(reportId)
        .populate('generatedBy', 'name email');

      if (!report) {
        throw new Error('Report not found');
      }

      if (report.approvalStatus !== 'pending') {
        throw new Error('Report is not pending approval');
      }

      report.approvalStatus = approved ? 'approved' : 'rejected';
      report.approvedBy = approvedBy;
      
      if (!approved && rejectionReason) {
        report.rejectionReason = rejectionReason;
      }

      if (approved) {
        report.approvedAt = new Date();
        // Add to appropriate dashboards
        await this.addToApprovedReportsDashboard(report);
      }

      await report.save();

      // Notify the report submitter
      await this.notifyReportDecision(report, approved, rejectionReason);

      // Log the approval action
      await AuditLog.create({
        action: 'report_approval',
        userId: approvedBy,
        details: {
          reportId,
          approved,
          rejectionReason,
          submittedBy: report.generatedBy._id
        }
      });

      return report;
    } catch (error) {
      console.error('Error processing report approval:', error);
      throw error;
    }
  }

  // Check if auto-reporting is enabled
  async isAutoReportingEnabled(clientId, employeeId) {
    // This could be configurable per client or employee
    // For now, we'll enable it for all
    return true;
  }

  // Send notification about report update
  async sendReportUpdateNotification(report, taskId, oldStatus, newStatus) {
    try {
      const NotificationService = require('./notification.service');
      
      await NotificationService.create({
        userId: report.generatedBy,
        type: 'report_update',
        title: 'Report Auto-Updated',
        message: `Your report "${report.title}" has been automatically updated due to task status change from ${oldStatus} to ${newStatus}`,
        data: {
          reportId: report._id,
          taskId,
          oldStatus,
          newStatus
        }
      });
    } catch (error) {
      console.error('Error sending report update notification:', error);
    }
  }

  // Notify about task status change
  async notifyTaskStatusChange(task, oldStatus, newStatus, reportId) {
    try {
      const NotificationService = require('./notification.service');
      
      // Notify task assignee
      if (task.assignedTo) {
        await NotificationService.create({
          userId: task.assignedTo._id,
          type: 'task_status_change',
          title: 'Task Status Updated',
          message: `Task "${task.title}" status changed from ${oldStatus} to ${newStatus}`,
          data: {
            taskId: task._id,
            reportId,
            oldStatus,
            newStatus
          }
        });
      }

      // Notify managers if task is completed
      if (newStatus === 'completed') {
        const User = require('../models/User');
        const managers = await User.find({ 
          role: { $in: ['admin', 'manager'] },
          isActive: true 
        });

        for (const manager of managers) {
          await NotificationService.create({
            userId: manager._id,
            type: 'task_completed',
            title: 'Task Completed',
            message: `${task.assignedTo.name} completed task: ${task.title}`,
            data: {
              taskId: task._id,
              reportId,
              assignedTo: task.assignedTo._id
            }
          });
        }
      }
    } catch (error) {
      console.error('Error notifying task status change:', error);
    }
  }

  // Notify managers for manual report approval
  async notifyManagersForApproval(report) {
    try {
      const User = require('../models/User');
      const NotificationService = require('./notification.service');
      
      const managers = await User.find({ 
        role: { $in: ['admin', 'manager'] },
        isActive: true 
      });

      for (const manager of managers) {
        await NotificationService.create({
          userId: manager._id,
          type: 'report_approval_required',
          title: 'Report Approval Required',
          message: `${report.generatedBy.name} submitted a manual report for approval: ${report.title}`,
          data: {
            reportId: report._id,
            submittedBy: report.generatedBy._id,
            submittedAt: report.createdAt
          }
        });
      }
    } catch (error) {
      console.error('Error notifying managers for approval:', error);
    }
  }

  // Notify about report approval decision
  async notifyReportDecision(report, approved, rejectionReason) {
    try {
      const NotificationService = require('./notification.service');
      
      await NotificationService.create({
        userId: report.generatedBy._id,
        type: approved ? 'report_approved' : 'report_rejected',
        title: approved ? 'Report Approved' : 'Report Rejected',
        message: approved 
          ? `Your report "${report.title}" has been approved`
          : `Your report "${report.title}" has been rejected. Reason: ${rejectionReason}`,
        data: {
          reportId: report._id,
          approved,
          rejectionReason,
          approvedBy: report.approvedBy
        }
      });
    } catch (error) {
      console.error('Error notifying report decision:', error);
    }
  }

  // Add approved report to dashboards
  async addToApprovedReportsDashboard(report) {
    try {
      // Update report visibility based on role and content
      if (report.type === 'task' && report.reportData.task) {
        // Make task completion reports visible to relevant stakeholders
        const task = report.reportData.task;
        
        if (task.client) {
          // Add client to shared list if it's a client-related task
          if (!report.sharedWith.includes(task.client)) {
            report.sharedWith.push(task.client);
          }
        }

        // Set visibility to team for approved reports
        report.visibility = 'team';
        await report.save();
      }
    } catch (error) {
      console.error('Error adding to approved reports dashboard:', error);
    }
  }