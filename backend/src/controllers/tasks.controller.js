const { Task, APPROVAL_STATUS } = require("../models/Task");
const { Client } = require("../models/Client");
const { User } = require("../models/User");
const { asyncHandler } = require("../utils/asyncHandler");
const { whatsAppService } = require("../services/whatsapp");
const {
  buildClientScopeQuery,
  canAccessProjectData,
} = require("../middleware/permissions");
const { AuditService } = require("../services/audit.service");

const createTask = asyncHandler(async (req, res) => {
  const taskData = { ...req.body };

  // If created by client, mark for approval
  if (req.user.role === "client") {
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
  }

  const task = await Task.create(taskData);
  const populatedTask = await Task.findById(task._id).populate(
    "assignedTo reportingManager client"
  );

  // Log task creation
  await AuditService.logTaskCreation(req.user.id, task._id, req);

  res.status(201).json(populatedTask);
});

const listTasks = asyncHandler(async (req, res) => {
  const { client, employee, status, from, to, approvalStatus, projectId } =
    req.query;
  let filter = {};

  // Apply query filters
  if (client) filter.client = client;
  if (employee) filter.assignedTo = employee;
  if (status) filter.status = status;
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (projectId) filter.projectId = projectId;

  if (from || to) {
    filter.dueDate = {
      ...(from ? { $gte: new Date(from) } : {}),
      ...(to ? { $lte: new Date(to) } : {}),
    };
  }

  // Apply role-based scoping
  if (req.user.role === "employee") {
    filter.assignedTo = req.user.id;
  } else if (req.user.role === "manager") {
    // Managers can see tasks they manage or tasks assigned to their team
    const teamMembers = await User.find({
      reportingManagers: { $in: [req.user.id] },
    }).select("_id");
    const teamIds = teamMembers.map((m) => m._id);
    teamIds.push(req.user.id);

    filter.$or = [
      { reportingManager: req.user.id },
      { assignedTo: { $in: teamIds } },
    ];
  } else if (req.user.role === "client") {
    // Apply client-specific filtering
    filter = buildClientScopeQuery(req.user, filter);

    // Clients can only see approved tasks (unless they created them)
    filter.$or = [
      { approvalStatus: "approved" },
      { createdByClient: true, assignedTo: req.user.id },
    ];
  }

  const tasks = await Task.find(filter)
    .populate("assignedTo reportingManager client approvedBy")
    .sort({ createdAt: -1 });

  res.json(tasks);
});

const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(
    "assignedTo reportingManager client approvedBy"
  );
  if (!task) return res.status(404).json({ message: "Task not found" });

  // Check access permissions
  if (req.user.role === "client") {
    // Clients can only see their own tasks or tasks from their projects
    const hasAccess =
      (task.client &&
        task.client._id.toString() === req.user.client.toString()) ||
      task.assignedTo._id.toString() === req.user.id ||
      (task.projectId && canAccessProjectData(req.user, task.projectId));

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }
  } else if (req.user.role === "employee") {
    // Employees can only see tasks assigned to them
    if (task.assignedTo._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }
  }

  res.json(task);
});

const updateTask = asyncHandler(async (req, res) => {
  const payload = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });

  // Store original values for audit trail
  const originalValues = {
    title: task.title,
    description: task.description,
    assignedTo: task.assignedTo,
    reportingManager: task.reportingManager,
    client: task.client,
    dueDate: task.dueDate,
    priority: task.priority,
    status: task.status,
    projectId: task.projectId,
    projectName: task.projectName,
  };

  // Clients can only update their own tasks and only certain fields
  if (req.user.role === "client") {
    // Check if client can access this task
    const hasAccess =
      (task.client && task.client.toString() === req.user.client.toString()) ||
      (task.assignedTo && task.assignedTo.toString() === req.user.id);

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Clients can only update description and priority of their own tasks
    const allowed = ["description", "priority"];
    const pl = Object.keys(payload).reduce(
      (acc, key) =>
        allowed.includes(key) ? { ...acc, [key]: payload[key] } : acc,
      {}
    );

    const updated = await Task.findByIdAndUpdate(task._id, pl, {
      new: true,
    }).populate("assignedTo reportingManager client approvedBy");

    // Log client task update with change history
    await AuditService.logTaskUpdate(
      req.user.id,
      task._id,
      pl,
      req,
      originalValues
    );

    return res.json(updated);
  }

  // Employees can only update their own task status and some fields
  if (req.user.role === "employee") {
    if (task.assignedTo.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    // Allow employees to update status, description, and priority of their own tasks
    const allowed = ["status", "description", "priority"];
    const pl = Object.keys(payload).reduce(
      (acc, key) =>
        allowed.includes(key) ? { ...acc, [key]: payload[key] } : acc,
      {}
    );

    if (pl.status === "done" && task.status !== "done")
      pl.completedAt = new Date();

    const updated = await Task.findByIdAndUpdate(task._id, pl, {
      new: true,
    }).populate("assignedTo reportingManager client approvedBy");

    // Log employee task update with change history
    await AuditService.logTaskUpdate(
      req.user.id,
      task._id,
      pl,
      req,
      originalValues
    );

    // Trigger automatic report updates if status changed
    if (pl.status && pl.status !== originalValues.status) {
      const reportingService = require("../services/reporting.service");
      await reportingService.updateTaskReports(
        task._id,
        originalValues.status,
        pl.status,
        req.user.id
      );
    }

    return res.json(updated);
  }

  // Manager/Admin can update all fields with comprehensive editing capabilities
  const statusChangedToDone =
    payload.status === "done" && task.status !== "done";
  if (statusChangedToDone) payload.completedAt = new Date();

  // Validate assignedTo and reportingManager if provided
  if (payload.assignedTo) {
    const assignedUser = await User.findById(payload.assignedTo);
    if (!assignedUser || !assignedUser.isActive) {
      return res.status(400).json({ message: "Invalid assigned user" });
    }
  }

  if (payload.reportingManager) {
    const manager = await User.findById(payload.reportingManager);
    if (!manager || !manager.isActive) {
      return res.status(400).json({ message: "Invalid reporting manager" });
    }
  }

  // Validate client if provided
  if (payload.client) {
    const client = await Client.findById(payload.client);
    if (!client || !client.isActive) {
      return res.status(400).json({ message: "Invalid client" });
    }
  }

  const updated = await Task.findByIdAndUpdate(task._id, payload, {
    new: true,
  }).populate("assignedTo reportingManager client approvedBy");

  if (statusChangedToDone) {
    const client = updated.client
      ? await Client.findById(updated.client)
      : null;

    // Send WhatsApp notification for task completion
    try {
      await whatsAppService.sendTaskCompletedNotification({
        task: updated,
        client,
        user: req.user,
      });
    } catch (error) {
      console.error("Error sending WhatsApp notification:", error);
      // Don't fail the task update if WhatsApp fails
    }
  }

  // Log comprehensive task update with change history
  await AuditService.logTaskUpdate(
    req.user.id,
    task._id,
    payload,
    req,
    originalValues
  );

  // Trigger automatic report updates if status changed
  if (payload.status && payload.status !== originalValues.status) {
    const reportingService = require("../services/reporting.service");
    await reportingService.updateTaskReports(
      task._id,
      originalValues.status,
      payload.status,
      req.user.id
    );
  }

  res.json(updated);
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });

  // Check permissions for deletion
  if (req.user.role === "client") {
    // Clients can only delete their own pending tasks
    const hasAccess =
      task.client &&
      task.client.toString() === req.user.client.toString() &&
      task.createdByClient &&
      task.approvalStatus === "pending";

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }
  }

  await Task.findByIdAndDelete(req.params.id);

  // Log task deletion
  await AuditService.logTaskDeletion(req.user.id, req.params.id, req);

  res.json({ message: "Task deleted" });
});

// New endpoint for task approval workflow
const approveTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { approved, rejectionReason } = req.body;

  const task = await Task.findById(taskId);
  if (!task) return res.status(404).json({ message: "Task not found" });

  // Only managers and admins can approve tasks
  if (!["manager", "admin"].includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }

  // Can only approve pending tasks
  if (task.approvalStatus !== "pending") {
    return res.status(400).json({ message: "Task is not pending approval" });
  }

  const updateData = {
    approvalStatus: approved ? "approved" : "rejected",
    approvedBy: req.user.id,
    approvedAt: new Date(),
  };

  if (!approved && rejectionReason) {
    updateData.rejectionReason = rejectionReason;
  }

  const updated = await Task.findByIdAndUpdate(taskId, updateData, {
    new: true,
  }).populate("assignedTo reportingManager client approvedBy");

  // Log approval action
  await AuditService.logTaskApproval(
    req.user.id,
    taskId,
    approved,
    rejectionReason,
    req
  );

  res.json(updated);
});

// Get pending tasks for approval
const getPendingTasks = asyncHandler(async (req, res) => {
  // Only managers and admins can see pending tasks
  if (!["manager", "admin"].includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }

  let filter = { approvalStatus: "pending" };

  // Managers only see tasks they manage
  if (req.user.role === "manager") {
    filter.reportingManager = req.user.id;
  }

  const tasks = await Task.find(filter)
    .populate("assignedTo reportingManager client")
    .sort({ createdAt: -1 });

  res.json(tasks);
});

// Get task change history
const getTaskHistory = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(
    "changeHistory.changedBy",
    "name email"
  );

  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  // Check access permissions
  if (req.user.role === "client") {
    const hasAccess =
      (task.client && task.client.toString() === req.user.client.toString()) ||
      task.assignedTo.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }
  } else if (req.user.role === "employee") {
    if (task.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }
  }

  res.json({
    taskId: task._id,
    title: task.title,
    changeHistory: task.changeHistory.sort((a, b) => b.changedAt - a.changedAt),
  });
});

// Get task summary and analytics
const getTaskSummary = asyncHandler(async (req, res) => {
  let filter = {};

  // Apply role-based scoping for task summary
  if (req.user.role === "employee") {
    filter.assignedTo = req.user.id;
  } else if (req.user.role === "manager") {
    // Managers can see tasks they manage or tasks assigned to their team
    const teamMembers = await User.find({
      reportingManagers: { $in: [req.user.id] },
    }).select("_id");
    const teamIds = teamMembers.map((m) => m._id);
    teamIds.push(req.user.id);

    filter.$or = [
      { reportingManager: req.user.id },
      { assignedTo: { $in: teamIds } },
    ];
  } else if (req.user.role === "client") {
    // Apply client-specific filtering
    filter = buildClientScopeQuery(req.user, filter);
    filter.$or = [
      { approvalStatus: "approved" },
      { createdByClient: true, assignedTo: req.user.id },
    ];
  }
  // Admin sees all tasks (no additional filter)

  // Get task counts by status
  const totalTasks = await Task.countDocuments(filter);
  const todoTasks = await Task.countDocuments({ ...filter, status: "todo" });
  const inProgressTasks = await Task.countDocuments({
    ...filter,
    status: "in_progress",
  });
  const completedTasks = await Task.countDocuments({
    ...filter,
    status: "done",
  });

  // Get overdue tasks (past due date and not completed)
  const currentDate = new Date();
  const overdueTasks = await Task.countDocuments({
    ...filter,
    status: { $ne: "done" },
    dueDate: { $lt: currentDate },
  });

  // Get tasks due this week
  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  const tasksDueThisWeek = await Task.countDocuments({
    ...filter,
    status: { $ne: "done" },
    dueDate: { $gte: currentDate, $lte: weekFromNow },
  });

  // Calculate completion rate
  const completionRate =
    totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  // Get task distribution by priority
  const highPriorityTasks = await Task.countDocuments({
    ...filter,
    priority: "high",
    status: { $ne: "done" },
  });
  const mediumPriorityTasks = await Task.countDocuments({
    ...filter,
    priority: "medium",
    status: { $ne: "done" },
  });
  const lowPriorityTasks = await Task.countDocuments({
    ...filter,
    priority: "low",
    status: { $ne: "done" },
  });

  // Get recent task activity (last 7 days)
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const recentlyCreated = await Task.countDocuments({
    ...filter,
    createdAt: { $gte: weekAgo },
  });
  const recentlyCompleted = await Task.countDocuments({
    ...filter,
    status: "done",
    completedAt: { $gte: weekAgo },
  });

  res.json({
    summary: {
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks,
      tasksDueThisWeek,
      completionRate: Math.round(completionRate * 100) / 100,
    },
    priority: {
      high: highPriorityTasks,
      medium: mediumPriorityTasks,
      low: lowPriorityTasks,
    },
    activity: {
      recentlyCreated,
      recentlyCompleted,
    },
  });
});

// Get client dashboard data
const getClientDashboard = asyncHandler(async (req, res) => {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Access denied" });
  }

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

  // Get recent tasks
  const recentTasks = await Task.find(filter)
    .populate("assignedTo reportingManager client")
    .sort({ updatedAt: -1 })
    .limit(5);

  // Get project information if available
  const projects = req.user.clientProjects || [];

  res.json({
    statistics: {
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      pendingApproval,
    },
    recentTasks,
    projects: projects.filter((p) => p.isActive),
  });
});

// Send manual WhatsApp notification for completed task
const sendWhatsAppNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Only managers and admins can send manual WhatsApp notifications
  if (!["manager", "admin"].includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }

  const task = await Task.findById(id).populate(
    "assignedTo reportingManager client"
  );
  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  // Only send notifications for completed tasks
  if (task.status !== "done") {
    return res.status(400).json({
      message: "WhatsApp notifications can only be sent for completed tasks",
    });
  }

  try {
    const client = task.client ? await Client.findById(task.client) : null;

    const result = await whatsAppService.sendTaskCompletedNotification({
      task,
      client,
      user: req.user,
    });

    if (result.success) {
      res.json({
        success: true,
        message: "WhatsApp notification sent successfully",
      });
    } else {
      res.status(400).json({
        success: false,
        error: "Failed to send WhatsApp notification",
        message: result.error,
      });
    }
  } catch (error) {
    console.error("Error sending manual WhatsApp notification:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

module.exports = {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
  approveTask,
  getPendingTasks,
  getTaskSummary,
  getTaskHistory,
  getClientDashboard,
  sendWhatsAppNotification,
};
