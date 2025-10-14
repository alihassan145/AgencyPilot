const Report = require("../models/Report");
const { Task } = require("../models/Task");
const { User } = require("../models/User");
const { Client } = require("../models/Client");
const { Attendance } = require("../models/Attendance");
const Leave = require("../models/Leave");
const { asyncHandler } = require("../utils/asyncHandler");
const { buildScopeQuery } = require("../middleware/permissions");

class ReportsController {
  // GET /api/reports - Get all reports with filtering
  getReports = asyncHandler(async (req, res) => {
    const {
      type,
      status,
      clientName,
      employeeName,
      dateFrom,
      dateTo,
      page = 1,
      limit = 10,
    } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;

    // Build filter query
    let filter = { isActive: true };

    // Apply permission-based filtering
    if (userRole !== "admin") {
      filter.$or = [
        { generatedBy: userId },
        { sharedWith: userId },
        { visibility: "public" },
        {
          visibility: "team",
          generatedBy: { $in: await this.getTeamMembers(userId) },
        },
      ];
    }

    if (type) filter.type = type;
    if (status) filter.approvalStatus = status;
    if (clientName) filter["filters.clientName"] = new RegExp(clientName, "i");
    if (employeeName)
      filter["filters.employeeName"] = new RegExp(employeeName, "i");

    if (dateFrom || dateTo) {
      filter["filters.dateRange"] = {};
      if (dateFrom)
        filter["filters.dateRange.startDate"] = { $gte: new Date(dateFrom) };
      if (dateTo)
        filter["filters.dateRange.endDate"] = { $lte: new Date(dateTo) };
    }

    const reports = await Report.find(filter)
      .populate("generatedBy", "name email role")
      .populate("approvedBy", "name email")
      .populate("filters.clientId", "companyName")
      .populate("filters.employeeId", "name email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(filter);

    res.json({
      success: true,
      data: reports,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
      },
    });
  });

  // GET /api/reports/:id - Get specific report
  getReport = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id)
      .populate("generatedBy", "name email role")
      .populate("approvedBy", "name email")
      .populate("filters.clientId", "companyName contactPerson")
      .populate("filters.employeeId", "name email department");

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Check if user can view this report
    if (!report.canUserView(req.user._id, req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this report",
      });
    }

    res.json({
      success: true,
      data: report,
    });
  });

  // POST /api/reports/generate - Generate new report
  generateReport = asyncHandler(async (req, res) => {
    const {
      title,
      type,
      description,
      dataSource,
      filters,
      isManual = false,
      exportFormat = "pdf",
    } = req.body;

    // Generate report data based on type and filters
    const reportData = await this.generateReportData(
      dataSource,
      filters,
      req.user
    );

    const report = new Report({
      title,
      type,
      description,
      dataSource,
      filters,
      reportData,
      generatedBy: req.user._id,
      isManual,
      exportFormat,
      approvalStatus: isManual ? "pending" : "auto_approved",
    });

    await report.save();

    // Populate the report for response
    await report.populate("generatedBy", "name email role");

    res.status(201).json({
      success: true,
      data: report,
      message: isManual
        ? "Report submitted for approval"
        : "Report generated successfully",
    });
  });

  // PUT /api/reports/:id/approve - Approve manual report
  approveReport = asyncHandler(async (req, res) => {
    const { approved, rejectionReason } = req.body;

    // Check if user has permission to approve reports
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to approve reports",
      });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    if (report.approvalStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Report is not pending approval",
      });
    }

    report.approvalStatus = approved ? "approved" : "rejected";
    report.approvedBy = req.user._id;
    if (!approved && rejectionReason) {
      report.rejectionReason = rejectionReason;
    }

    await report.save();
    await report.populate("approvedBy", "name email");

    res.json({
      success: true,
      data: report,
      message: approved ? "Report approved successfully" : "Report rejected",
    });
  });

  // POST /api/reports/:id/share - Share report with users
  shareReport = asyncHandler(async (req, res) => {
    const { userIds, visibility } = req.body;

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Check if user owns the report or is admin
    if (
      report.generatedBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    if (visibility) {
      report.visibility = visibility;
    }

    if (userIds && Array.isArray(userIds)) {
      report.sharedWith = [...new Set([...report.sharedWith, ...userIds])];
    }

    await report.save();

    res.json({
      success: true,
      data: report,
      message: "Report shared successfully",
    });
  });

  // DELETE /api/reports/:id - Delete report
  deleteReport = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Check permissions
    if (
      report.generatedBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    report.isActive = false;
    await report.save();

    res.json({
      success: true,
      message: "Report deleted successfully",
    });
  });

  // GET /api/reports/dashboard - Get dashboard reports
  getDashboardReports = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const userRole = req.user.role;

    // Get recent reports
    let filter = { isActive: true, approvalStatus: "approved" };

    if (userRole !== "admin") {
      filter.$or = [
        { generatedBy: userId },
        { sharedWith: userId },
        { visibility: "public" },
      ];
    }

    const recentReports = await Report.find(filter)
      .populate("generatedBy", "name")
      .sort({ createdAt: -1 })
      .limit(5);

    // Get pending approvals (for managers/admins)
    let pendingReports = [];
    if (["admin", "manager"].includes(userRole)) {
      pendingReports = await Report.find({
        isActive: true,
        approvalStatus: "pending",
      })
        .populate("generatedBy", "name email")
        .sort({ createdAt: -1 });
    }

    // Get report statistics
    const stats = await this.getReportStatistics(userId, userRole);

    res.json({
      success: true,
      data: {
        recentReports,
        pendingReports,
        statistics: stats,
      },
    });
  });

  // Helper method to generate report data
  async generateReportData(dataSource, filters, user) {
    const scopeQuery = buildScopeQuery(user.role, user._id, user.department);

    switch (dataSource) {
      case "tasks":
        return await this.generateTaskReport(filters, scopeQuery);
      case "attendance":
        return await this.generateAttendanceReport(filters, scopeQuery);
      case "leaves":
        return await this.generateLeaveReport(filters, scopeQuery);
      case "clients":
        return await this.generateClientReport(filters, scopeQuery);
      case "users":
        return await this.generateUserReport(filters, scopeQuery);
      default:
        return {};
    }
  }

  // Generate task report data
  async generateTaskReport(filters, scopeQuery) {
    let query = { ...scopeQuery, isActive: true };

    if (filters.clientId) query.client = filters.clientId;
    if (filters.employeeId) query.assignedTo = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.dateRange) {
      if (filters.dateRange.startDate)
        query.createdAt = { $gte: filters.dateRange.startDate };
      if (filters.dateRange.endDate) {
        query.createdAt = {
          ...query.createdAt,
          $lte: filters.dateRange.endDate,
        };
      }
    }

    const tasks = await Task.find(query)
      .populate("assignedTo", "name email")
      .populate("client", "companyName")
      .sort({ createdAt: -1 });

    const summary = {
      total: tasks.length,
      completed: tasks.filter((t) => t.status === "completed").length,
      inProgress: tasks.filter((t) => t.status === "inprogress").length,
      todo: tasks.filter((t) => t.status === "todo").length,
    };

    return { tasks, summary };
  }

  // Generate attendance report data
  async generateAttendanceReport(filters, scopeQuery) {
    let query = { ...scopeQuery };

    if (filters.employeeId) query.user = filters.employeeId;
    if (filters.dateRange) {
      if (filters.dateRange.startDate)
        query.date = { $gte: filters.dateRange.startDate };
      if (filters.dateRange.endDate) {
        query.date = { ...query.date, $lte: filters.dateRange.endDate };
      }
    }

    const attendance = await Attendance.find(query)
      .populate("user", "name email department")
      .sort({ date: -1 });

    const summary = {
      totalDays: attendance.length,
      presentDays: attendance.filter((a) => a.status === "present").length,
      lateDays: attendance.filter((a) => a.isLate).length,
      averageHours:
        attendance.reduce((sum, a) => sum + (a.workingHours || 0), 0) /
          attendance.length || 0,
    };

    return { attendance, summary };
  }

  // Generate leave report data
  async generateLeaveReport(filters, scopeQuery) {
    let query = { ...scopeQuery };

    if (filters.employeeId) query.user = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.dateRange) {
      if (filters.dateRange.startDate)
        query.startDate = { $gte: filters.dateRange.startDate };
      if (filters.dateRange.endDate) {
        query.endDate = { ...query.endDate, $lte: filters.dateRange.endDate };
      }
    }

    const leaves = await Leave.find(query)
      .populate("user", "name email department")
      .populate("approvedBy", "name")
      .sort({ startDate: -1 });

    const summary = {
      total: leaves.length,
      approved: leaves.filter((l) => l.status === "approved").length,
      pending: leaves.filter((l) => l.status === "pending").length,
      rejected: leaves.filter((l) => l.status === "rejected").length,
      totalDays: leaves.reduce((sum, l) => sum + l.days, 0),
    };

    return { leaves, summary };
  }

  // Generate client report data
  async generateClientReport(filters, scopeQuery) {
    let query = { isActive: true };

    if (filters.clientId) query._id = filters.clientId;
    if (filters.dateRange) {
      if (filters.dateRange.startDate)
        query.startDate = { $gte: filters.dateRange.startDate };
      if (filters.dateRange.endDate) {
        query.expiryDate = { $lte: filters.dateRange.endDate };
      }
    }

    const clients = await Client.find(query)
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    const summary = {
      total: clients.length,
      active: clients.filter((c) => c.status === "active").length,
      expired: clients.filter((c) => c.status === "expired").length,
      expiringSoon: clients.filter((c) => {
        const daysToExpiry =
          (new Date(c.expiryDate) - new Date()) / (1000 * 60 * 60 * 24);
        return daysToExpiry <= 30 && daysToExpiry > 0;
      }).length,
    };

    return { clients, summary };
  }

  // Generate user report data
  async generateUserReport(filters, scopeQuery) {
    let query = { isActive: true };

    if (filters.employeeId) query._id = filters.employeeId;
    if (filters.department) query.department = filters.department;

    const users = await User.find(query)
      .populate("department", "name")
      .select("-password")
      .sort({ createdAt: -1 });

    const summary = {
      total: users.length,
      admins: users.filter((u) => u.role === "admin").length,
      managers: users.filter((u) => u.role === "manager").length,
      employees: users.filter((u) => u.role === "employee").length,
      clients: users.filter((u) => u.role === "client").length,
    };

    return { users, summary };
  }

  // Get report statistics
  async getReportStatistics(userId, userRole) {
    let filter = { isActive: true };

    if (userRole !== "admin") {
      filter.$or = [
        { generatedBy: userId },
        { sharedWith: userId },
        { visibility: "public" },
      ];
    }

    const totalReports = await Report.countDocuments(filter);
    const pendingReports = await Report.countDocuments({
      ...filter,
      approvalStatus: "pending",
    });
    const approvedReports = await Report.countDocuments({
      ...filter,
      approvalStatus: "approved",
    });
    const myReports = await Report.countDocuments({
      ...filter,
      generatedBy: userId,
    });

    return {
      total: totalReports,
      pending: pendingReports,
      approved: approvedReports,
      mine: myReports,
    };
  }

  // GET /api/reports/filters - Get available filter options
  getFilterOptions = asyncHandler(async (req, res) => {
    const userRole = req.user.role;
    const userId = req.user._id;

    // Get clients based on user permissions
    let clientQuery = { isActive: true };
    if (userRole === "client") {
      clientQuery.createdBy = userId;
    }

    const clients = await Client.find(clientQuery)
      .select("_id companyName")
      .sort({ companyName: 1 });

    // Get employees based on user permissions
    let employeeQuery = { isActive: true };
    if (userRole === "manager") {
      const teamMembers = await this.getTeamMembers(userId);
      employeeQuery._id = { $in: teamMembers };
    } else if (userRole === "employee") {
      employeeQuery._id = userId;
    }

    const employees = await User.find(employeeQuery)
      .select("_id name email department")
      .populate("department", "name")
      .sort({ name: 1 });

    // Get departments
    const Department = require("../models/Department");
    const departments = await Department.find({ isActive: true })
      .select("_id name")
      .sort({ name: 1 });

    // Get report types and statuses
    const reportTypes = [
      "task",
      "attendance",
      "leave",
      "payroll",
      "client",
      "performance",
      "custom",
    ];
    const reportStatuses = ["pending", "approved", "rejected", "auto_approved"];
    const taskStatuses = ["todo", "inprogress", "completed"];

    res.json({
      success: true,
      data: {
        clients,
        employees,
        departments,
        reportTypes,
        reportStatuses,
        taskStatuses,
      },
    });
  });

  // POST /api/reports/filters/save - Save filter preset
  saveFilterPreset = asyncHandler(async (req, res) => {
    const { name, filters, description } = req.body;
    const userId = req.user._id;

    // Create a new report as a filter preset
    const filterPreset = new Report({
      title: name,
      description: description || `Filter preset: ${name}`,
      type: "custom",
      dataSource: "filters",
      filters,
      reportData: { isFilterPreset: true },
      generatedBy: userId,
      approvalStatus: "auto_approved",
      visibility: "private",
    });

    await filterPreset.save();

    res.status(201).json({
      success: true,
      data: filterPreset,
      message: "Filter preset saved successfully",
    });
  });

  // GET /api/reports/filters/presets - Get saved filter presets
  getFilterPresets = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const userRole = req.user.role;

    let filter = {
      isActive: true,
      dataSource: "filters",
      "reportData.isFilterPreset": true,
    };

    // Apply permission-based filtering
    if (userRole !== "admin") {
      filter.$or = [
        { generatedBy: userId },
        { sharedWith: userId },
        { visibility: "public" },
      ];
    }

    const presets = await Report.find(filter)
      .populate("generatedBy", "name")
      .select("title description filters createdAt generatedBy")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: presets,
    });
  });

  // POST /api/reports/advanced-filter - Advanced filtering with multiple criteria
  advancedFilter = asyncHandler(async (req, res) => {
    const {
      dataSource,
      filters,
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 20,
    } = req.body;

    const userId = req.user._id;
    const userRole = req.user.role;

    // Build advanced query based on data source
    let query = {};
    let Model;

    switch (dataSource) {
      case "tasks":
        Model = Task;
        query = await this.buildTaskQuery(filters, userId, userRole);
        break;
      case "attendance":
        Model = Attendance;
        query = await this.buildAttendanceQuery(filters, userId, userRole);
        break;
      case "leaves":
        Model = Leave;
        query = await this.buildLeaveQuery(filters, userId, userRole);
        break;
      case "clients":
        Model = Client;
        query = await this.buildClientQuery(filters, userId, userRole);
        break;
      case "users":
        Model = User;
        query = await this.buildUserQuery(filters, userId, userRole);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: "Invalid data source",
        });
    }

    // Execute query with pagination and sorting
    const sortObj = {};
    sortObj[sortBy] = sortOrder === "desc" ? -1 : 1;

    const results = await Model.find(query)
      .populate(this.getPopulateFields(dataSource))
      .sort(sortObj)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Model.countDocuments(query);

    // Generate summary statistics
    const summary = await this.generateFilterSummary(dataSource, query);

    res.json({
      success: true,
      data: {
        results,
        summary,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total,
        },
      },
    });
  });

  // POST /api/reports/schedule - Schedule report generation
  scheduleReport = asyncHandler(async (req, res) => {
    const {
      title,
      type,
      dataSource,
      filters,
      frequency,
      exportFormat = "pdf",
      sharedWith = [],
    } = req.body;

    const nextRun = this.calculateNextRun(frequency);

    const scheduledReport = new Report({
      title,
      type,
      dataSource,
      filters,
      generatedBy: req.user._id,
      isScheduled: true,
      scheduleConfig: {
        frequency,
        nextRun,
        isActive: true,
      },
      exportFormat,
      sharedWith,
      approvalStatus: "auto_approved",
      visibility: "private",
    });

    await scheduledReport.save();

    res.status(201).json({
      success: true,
      data: scheduledReport,
      message: "Report scheduled successfully",
    });
  });

  // Helper methods for advanced filtering
  async buildTaskQuery(filters, userId, userRole) {
    let query = { isActive: true };

    // Apply scope based on user role
    const scopeQuery = buildScopeQuery(userRole, userId);
    query = { ...query, ...scopeQuery };

    if (filters.clientId) query.client = filters.clientId;
    if (filters.employeeId) query.assignedTo = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.department) {
      const departmentUsers = await User.find({
        department: filters.department,
      }).select("_id");
      query.assignedTo = { $in: departmentUsers.map((u) => u._id) };
    }

    // Date range filtering
    if (filters.dateRange) {
      const dateQuery = {};
      if (filters.dateRange.startDate)
        dateQuery.$gte = new Date(filters.dateRange.startDate);
      if (filters.dateRange.endDate)
        dateQuery.$lte = new Date(filters.dateRange.endDate);

      if (filters.dateField === "dueDate") {
        query.dueDate = dateQuery;
      } else {
        query.createdAt = dateQuery;
      }
    }

    // Text search
    if (filters.searchText) {
      query.$or = [
        { title: new RegExp(filters.searchText, "i") },
        { description: new RegExp(filters.searchText, "i") },
      ];
    }

    return query;
  }

  async buildAttendanceQuery(filters, userId, userRole) {
    let query = {};

    // Apply scope based on user role
    if (userRole === "employee") {
      query.user = userId;
    } else if (userRole === "manager") {
      const teamMembers = await this.getTeamMembers(userId);
      query.user = { $in: teamMembers };
    }

    if (filters.employeeId) query.user = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.isLate !== undefined) query.isLate = filters.isLate;

    // Date range filtering
    if (filters.dateRange) {
      const dateQuery = {};
      if (filters.dateRange.startDate)
        dateQuery.$gte = new Date(filters.dateRange.startDate);
      if (filters.dateRange.endDate)
        dateQuery.$lte = new Date(filters.dateRange.endDate);
      query.date = dateQuery;
    }

    return query;
  }

  async buildLeaveQuery(filters, userId, userRole) {
    let query = {};

    // Apply scope based on user role
    if (userRole === "employee") {
      query.user = userId;
    } else if (userRole === "manager") {
      const teamMembers = await this.getTeamMembers(userId);
      query.user = { $in: teamMembers };
    }

    if (filters.employeeId) query.user = filters.employeeId;
    if (filters.status) query.status = filters.status;
    if (filters.leaveType) query.leaveType = filters.leaveType;

    // Date range filtering
    if (filters.dateRange) {
      const dateQuery = {};
      if (filters.dateRange.startDate)
        dateQuery.$gte = new Date(filters.dateRange.startDate);
      if (filters.dateRange.endDate)
        dateQuery.$lte = new Date(filters.dateRange.endDate);
      query.startDate = dateQuery;
    }

    return query;
  }

  async buildClientQuery(filters, userId, userRole) {
    let query = { isActive: true };

    if (userRole === "client") {
      query.createdBy = userId;
    }

    if (filters.clientId) query._id = filters.clientId;
    if (filters.status) query.status = filters.status;
    if (filters.searchText) {
      query.$or = [
        { companyName: new RegExp(filters.searchText, "i") },
        { contactPerson: new RegExp(filters.searchText, "i") },
      ];
    }

    return query;
  }

  async buildUserQuery(filters, userId, userRole) {
    let query = { isActive: true };

    if (userRole !== "admin") {
      // Non-admins can only see their team members
      const teamMembers = await this.getTeamMembers(userId);
      query._id = { $in: teamMembers };
    }

    if (filters.employeeId) query._id = filters.employeeId;
    if (filters.role) query.role = filters.role;
    if (filters.department) query.department = filters.department;
    if (filters.searchText) {
      query.$or = [
        { name: new RegExp(filters.searchText, "i") },
        { email: new RegExp(filters.searchText, "i") },
      ];
    }

    return query;
  }

  getPopulateFields(dataSource) {
    const populateMap = {
      tasks: [
        { path: "assignedTo", select: "name email" },
        { path: "client", select: "companyName" },
      ],
      attendance: [{ path: "user", select: "name email department" }],
      leaves: [
        { path: "user", select: "name email department" },
        { path: "approvedBy", select: "name" },
      ],
      clients: [{ path: "createdBy", select: "name" }],
      users: [{ path: "department", select: "name" }],
    };

    return populateMap[dataSource] || [];
  }

  async generateFilterSummary(dataSource, query) {
    switch (dataSource) {
      case "tasks":
        const tasks = await Task.find(query);
        return {
          total: tasks.length,
          completed: tasks.filter((t) => t.status === "completed").length,
          inProgress: tasks.filter((t) => t.status === "inprogress").length,
          todo: tasks.filter((t) => t.status === "todo").length,
        };
      case "attendance":
        const attendance = await Attendance.find(query);
        return {
          total: attendance.length,
          present: attendance.filter((a) => a.status === "present").length,
          absent: attendance.filter((a) => a.status === "absent").length,
          late: attendance.filter((a) => a.isLate).length,
        };
      case "leaves":
        const leaves = await Leave.find(query);
        return {
          total: leaves.length,
          approved: leaves.filter((l) => l.status === "approved").length,
          pending: leaves.filter((l) => l.status === "pending").length,
          rejected: leaves.filter((l) => l.status === "rejected").length,
        };
      default:
        return {};
    }
  }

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

  // Get team members for team-level filtering
  async getTeamMembers(userId) {
    const user = await User.findById(userId).populate("department");
    if (!user || !user.department) return [userId];

    const teamMembers = await User.find({
      department: user.department._id,
      isActive: true,
    }).select("_id");

    return teamMembers.map((member) => member._id);
  }
  
  // POST /api/reports/manual - Submit manual task report
  submitManualReport = asyncHandler(async (req, res) => {
    const {
      title,
      description,
      additionalTasks,
      workDescription,
      hoursWorked,
      attachments,
    } = req.body;

    const reportingService = require("../services/reporting.service");

    try {
      const manualReport = await reportingService.submitManualTaskReport(
        {
          title,
          description,
          additionalTasks,
          workDescription,
          hoursWorked,
          attachments,
        },
        req.user._id
      );

      res.status(201).json({
        success: true,
        data: manualReport,
        message: "Manual report submitted for approval",
      });
    } catch (error) {
      console.error("Error submitting manual report:", error);
      res.status(500).json({
        success: false,
        message: "Failed to submit manual report",
      });
    }
  });

  // GET /api/reports/pending-approval - Get reports pending approval
  getPendingApprovalReports = asyncHandler(async (req, res) => {
    // Only managers and admins can view pending approvals
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to view pending approvals",
      });
    }

    const { page = 1, limit = 10 } = req.query;

    const reports = await Report.find({
      isActive: true,
      approvalStatus: "pending",
      isManual: true,
    })
      .populate("generatedBy", "name email department")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments({
      isActive: true,
      approvalStatus: "pending",
      isManual: true,
    });

    res.json({
      success: true,
      data: reports,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
      },
    });
  });

  // PUT /api/reports/:id/process-approval - Process manual report approval
  processApproval = asyncHandler(async (req, res) => {
    const { approved, rejectionReason } = req.body;
    const reportId = req.params.id;

    // Check if user has permission to approve reports
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions to approve reports",
      });
    }

    const reportingService = require("../services/reporting.service");

    try {
      const processedReport = await reportingService.processReportApproval(
        reportId,
        req.user._id,
        approved,
        rejectionReason
      );

      res.json({
        success: true,
        data: processedReport,
        message: approved ? "Report approved successfully" : "Report rejected",
      });
    } catch (error) {
      console.error("Error processing report approval:", error);
      res.status(400).json({
        success: false,
        message: error.message || "Failed to process report approval",
      });
    }
  });

  // GET /api/reports/my-submissions - Get user's submitted reports
  getMySubmissions = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, status } = req.query;
    const userId = req.user._id;

    let filter = {
      generatedBy: userId,
      isActive: true,
      isManual: true,
    };

    if (status) {
      filter.approvalStatus = status;
    }

    const reports = await Report.find(filter)
      .populate("approvedBy", "name email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(filter);

    // Get submission statistics
    const stats = {
      total: await Report.countDocuments({
        generatedBy: userId,
        isActive: true,
        isManual: true,
      }),
      pending: await Report.countDocuments({
        generatedBy: userId,
        isActive: true,
        isManual: true,
        approvalStatus: "pending",
      }),
      approved: await Report.countDocuments({
        generatedBy: userId,
        isActive: true,
        isManual: true,
        approvalStatus: "approved",
      }),
      rejected: await Report.countDocuments({
        generatedBy: userId,
        isActive: true,
        isManual: true,
        approvalStatus: "rejected",
      }),
    };

    res.json({
      success: true,
      data: {
        reports,
        statistics: stats,
      },
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
      },
    });
  });

  // GET /api/reports/approved-dashboard - Get approved reports for dashboard display
  getApprovedDashboard = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const userRole = req.user.role;

    // Build filter based on user role and permissions
    let filter = {
      isActive: true,
      approvalStatus: "approved",
    };

    // Apply role-based filtering
    if (userRole === "client") {
      filter.$or = [{ sharedWith: userId }, { visibility: "public" }];
    } else if (userRole === "employee") {
      filter.$or = [
        { generatedBy: userId },
        { sharedWith: userId },
        { visibility: { $in: ["public", "team"] } },
      ];
    } else if (userRole === "manager") {
      const teamMembers = await this.getTeamMembers(userId);
      filter.$or = [
        { generatedBy: { $in: teamMembers } },
        { sharedWith: userId },
        { visibility: { $in: ["public", "team"] } },
      ];
    }
    // Admin can see all approved reports

    const approvedReports = await Report.find(filter)
      .populate("generatedBy", "name email")
      .populate("approvedBy", "name email")
      .sort({ approvedAt: -1 })
      .limit(20);

    // Group reports by type for better dashboard display
    const reportsByType = approvedReports.reduce((acc, report) => {
      if (!acc[report.type]) {
        acc[report.type] = [];
      }
      acc[report.type].push(report);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        reports: approvedReports,
        reportsByType,
        totalApproved: approvedReports.length,
      },
    });
  });
}

module.exports = new ReportsController();
