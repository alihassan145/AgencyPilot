const { User } = require("../models/User");
const { Task } = require("../models/Task");
const { Client } = require("../models/Client");
const { Notification } = require("../models/Notification");
const { Report } = require("../models/Report");
const { asyncHandler } = require("../utils/asyncHandler");
const {
  buildClientScopeQuery,
  canAccessProjectData,
} = require("../middleware/permissions");
const { AuditService } = require("../services/audit.service");

/**
 * Get client dashboard data with project-focused information
 */
const getClientDashboard = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client dashboard access
  await AuditService.logClientActivity(req.user.id, "dashboard", "view", req);

  const filter = buildClientScopeQuery(req.user);

  // Get task statistics
  const totalTasks = await Task.countDocuments(filter);
  const pendingTasks = await Task.countDocuments({ ...filter, status: "todo" });
  const inProgressTasks = await Task.countDocuments({
    ...filter,
    status: "in_progress",
  });
  const completedTasks = await Task.countDocuments({
    ...filter,
    status: "done",
  });
  const pendingApproval = await Task.countDocuments({
    ...filter,
    createdByClient: true,
    approvalStatus: "pending",
  });
  const rejectedTasks = await Task.countDocuments({
    ...filter,
    createdByClient: true,
    approvalStatus: "rejected",
  });

  // Get recent tasks
  const recentTasks = await Task.find(filter)
    .populate("assignedTo reportingManager client approvedBy")
    .sort({ updatedAt: -1 })
    .limit(5);

  // Get project information if available
  const projects = req.user.clientProjects
    ? req.user.clientProjects.filter((p) => p.isActive)
    : [];

  // Get project progress for each project
  const projectProgress = [];
  for (const project of projects) {
    const projectFilter = { ...filter, projectId: project.projectId };
    const projectTotalTasks = await Task.countDocuments(projectFilter);
    const projectCompletedTasks = await Task.countDocuments({
      ...projectFilter,
      status: "done",
    });

    projectProgress.push({
      projectId: project.projectId,
      projectName: project.projectName,
      totalTasks: projectTotalTasks,
      completedTasks: projectCompletedTasks,
      progress:
        projectTotalTasks > 0
          ? Math.round((projectCompletedTasks / projectTotalTasks) * 100)
          : 0,
    });
  }

  // Get recent notifications
  const recentNotifications = await Notification.find({
    $or: [{ user: req.user.id }, { client: req.user.client }],
  })
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    statistics: {
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      pendingApproval,
      rejectedTasks,
    },
    recentTasks,
    projects: projectProgress,
    recentNotifications,
    clientInfo: {
      id: req.user.client,
      projects: projects.length,
    },
  });
});

/**
 * Get client tasks with project-based filtering
 */
const getClientTasks = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client task access
  await AuditService.logClientActivity(req.user.id, "tasks", "view", req);

  const { projectId, status, approvalStatus } = req.query;
  let filter = buildClientScopeQuery(req.user);

  // Apply additional filters
  if (projectId) {
    if (!canAccessProjectData(req.user, projectId)) {
      return res.status(403).json({ message: "Access denied to this project" });
    }
    filter.projectId = projectId;
  }

  if (status) filter.status = status;
  if (approvalStatus) filter.approvalStatus = approvalStatus;

  // Clients can see approved tasks or their own pending/rejected tasks
  filter.$or = [
    { approvalStatus: "approved" },
    { createdByClient: true, assignedTo: req.user.id },
  ];

  const tasks = await Task.find(filter)
    .populate("assignedTo reportingManager client approvedBy")
    .sort({ createdAt: -1 });

  res.json(tasks);
});

/**
 * Create a task request (requires approval)
 */
const createTaskRequest = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  const taskData = { ...req.body };

  // Set client-specific fields
  taskData.createdByClient = true;
  taskData.approvalStatus = "pending";
  taskData.client = req.user.client;

  // Auto-assign to client user if not specified
  if (!taskData.assignedTo) {
    taskData.assignedTo = req.user.id;
  }

  // Set reporting manager to client's assigned manager or admin
  if (!taskData.reportingManager) {
    const clientUser = await User.findById(req.user.id).populate(
      "reportingManagers"
    );
    if (
      clientUser.reportingManagers &&
      clientUser.reportingManagers.length > 0
    ) {
      taskData.reportingManager = clientUser.reportingManagers[0]._id;
    } else {
      // Find an admin as fallback
      const admin = await User.findOne({ role: "admin", isActive: true });
      if (admin) {
        taskData.reportingManager = admin._id;
      }
    }
  }

  // Validate project access if projectId is provided
  if (
    taskData.projectId &&
    !canAccessProjectData(req.user, taskData.projectId)
  ) {
    return res.status(403).json({ message: "Access denied to this project" });
  }

  const task = await Task.create(taskData);
  const populatedTask = await Task.findById(task._id).populate(
    "assignedTo reportingManager client"
  );

  // Log task creation
  await AuditService.logTaskCreation(req.user.id, task._id, req);
  await AuditService.logClientActivity(req.user.id, "tasks", "create", req);

  res.status(201).json(populatedTask);
});

/**
 * Get client calendar events (project-related tasks)
 */
const getClientCalendar = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client calendar access
  await AuditService.logClientActivity(req.user.id, "calendar", "view", req);

  const { start, end, projectId } = req.query;
  let filter = buildClientScopeQuery(req.user);

  // Only show approved tasks on calendar
  filter.approvalStatus = "approved";
  filter.dueDate = { $exists: true, $ne: null };

  if (projectId) {
    if (!canAccessProjectData(req.user, projectId)) {
      return res.status(403).json({ message: "Access denied to this project" });
    }
    filter.projectId = projectId;
  }

  if (start || end) {
    filter.dueDate = {
      ...filter.dueDate,
      ...(start ? { $gte: new Date(start) } : {}),
      ...(end ? { $lte: new Date(end) } : {}),
    };
  }

  const tasks = await Task.find(filter)
    .populate("assignedTo reportingManager client")
    .sort({ dueDate: 1 });

  // Format tasks as calendar events
  const events = tasks.map((task) => ({
    id: task._id,
    title: task.title,
    description: task.description,
    start: task.dueDate,
    end: task.dueDate,
    status: task.status,
    priority: task.priority,
    assignedTo: task.assignedTo,
    projectId: task.projectId,
    projectName: task.projectName,
  }));

  res.json(events);
});

/**
 * Get client reports (project-specific data)
 */
const getClientReports = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client reports access
  await AuditService.logClientActivity(req.user.id, "reports", "view", req);

  const { projectId, startDate, endDate } = req.query;
  let filter = buildClientScopeQuery(req.user);

  if (projectId) {
    if (!canAccessProjectData(req.user, projectId)) {
      return res.status(403).json({ message: "Access denied to this project" });
    }
    filter.projectId = projectId;
  }

  if (startDate || endDate) {
    filter.createdAt = {
      ...(startDate ? { $gte: new Date(startDate) } : {}),
      ...(endDate ? { $lte: new Date(endDate) } : {}),
    };
  }

  // Get task completion statistics
  const taskStats = await Task.aggregate([
    { $match: filter },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);

  // Get project-wise statistics if user has multiple projects
  const projectStats = [];
  if (req.user.clientProjects && req.user.clientProjects.length > 1) {
    for (const project of req.user.clientProjects.filter((p) => p.isActive)) {
      const projectFilter = { ...filter, projectId: project.projectId };
      const projectTaskCount = await Task.countDocuments(projectFilter);
      const projectCompletedCount = await Task.countDocuments({
        ...projectFilter,
        status: "done",
      });

      projectStats.push({
        projectId: project.projectId,
        projectName: project.projectName,
        totalTasks: projectTaskCount,
        completedTasks: projectCompletedCount,
        completionRate:
          projectTaskCount > 0
            ? Math.round((projectCompletedCount / projectTaskCount) * 100)
            : 0,
      });
    }
  }

  // Get recent completed tasks
  const recentCompletedTasks = await Task.find({
    ...filter,
    status: "done",
    completedAt: { $exists: true },
  })
    .populate("assignedTo")
    .sort({ completedAt: -1 })
    .limit(10);

  res.json({
    taskStatistics: taskStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {}),
    projectStatistics: projectStats,
    recentCompletedTasks,
    reportGeneratedAt: new Date(),
  });
});

/**
 * Get client notifications (project-related)
 */
const getClientNotifications = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client notifications access
  await AuditService.logClientActivity(
    req.user.id,
    "notifications",
    "view",
    req
  );

  const { limit = 20, skip = 0, unreadOnly = false } = req.query;

  let filter = {
    $or: [{ user: req.user.id }, { client: req.user.client }],
  };

  if (unreadOnly === "true") {
    filter.isRead = false;
  }

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip));

  const unreadCount = await Notification.countDocuments({
    $or: [{ user: req.user.id }, { client: req.user.client }],
    isRead: false,
  });

  res.json({
    notifications,
    unreadCount,
    hasMore: notifications.length === parseInt(limit),
  });
});

/**
 * Get client project details
 */
const getClientProjects = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

  // Log client projects access
  await AuditService.logClientActivity(req.user.id, "projects", "view", req);

  const projects = req.user.clientProjects
    ? req.user.clientProjects.filter((p) => p.isActive)
    : [];

  // Get detailed statistics for each project
  const projectDetails = [];
  for (const project of projects) {
    const projectFilter = buildClientScopeQuery(req.user, {
      projectId: project.projectId,
    });

    const totalTasks = await Task.countDocuments(projectFilter);
    const completedTasks = await Task.countDocuments({
      ...projectFilter,
      status: "done",
    });
    const pendingTasks = await Task.countDocuments({
      ...projectFilter,
      status: "todo",
    });
    const inProgressTasks = await Task.countDocuments({
      ...projectFilter,
      status: "in_progress",
    });

    // Get recent activity
    const recentTasks = await Task.find(projectFilter)
      .populate("assignedTo")
      .sort({ updatedAt: -1 })
      .limit(3);

    projectDetails.push({
      projectId: project.projectId,
      projectName: project.projectName,
      isActive: project.isActive,
      statistics: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        completionRate:
          totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      recentActivity: recentTasks,
    });
  }

  res.json({
    projects: projectDetails,
    totalProjects: projectDetails.length,
  });
});

module.exports = {
  getClientDashboard,
  getClientTasks,
  createTaskRequest,
  getClientCalendar,
  getClientReports,
  getClientNotifications,
  getClientProjects,
};
