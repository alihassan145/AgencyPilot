const { Task, APPROVAL_STATUS } = require("../models/Task");
const { Client } = require("../models/Client");
const { User } = require("../models/User");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendTaskCompletedNotification } = require("../services/whatsapp");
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

  // Clients can only update their own tasks and only certain fields
  if (req.user.role === "client") {
    // Check if client can access this task
    const hasAccess =
      (task.client && task.client.toString() === req.user.client.toString()) ||
      task.assignedTo.toString() === req.user.id;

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

    // Log client task update
    await AuditService.logTaskUpdate(req.user.id, task._id, pl, req);

    return res.json(updated);
  }

  // Employees can only update their own task status
  if (req.user.role === "employee") {
    if (task.assignedTo.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });
    const allowed = ["status"];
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
    return res.json(updated);
  }

  // Manager/Admin can update all fields
  const statusChangedToDone =
    payload.status === "done" && task.status !== "done";
  if (statusChangedToDone) payload.completedAt = new Date();

  const updated = await Task.findByIdAndUpdate(task._id, payload, {
    new: true,
  }).populate("assignedTo client approvedBy");

  if (statusChangedToDone) {
    const client = updated.client
      ? await Client.findById(updated.client)
      : null;
    await sendTaskCompletedNotification({ task: updated, client });
  }

  // Log task update
  await AuditService.logTaskUpdate(req.user.id, task._id, payload, req);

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

module.exports = {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
  approveTask,
  getPendingTasks,
  getClientDashboard,
};
