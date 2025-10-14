const { User } = require("../models/User");
const { Client } = require("../models/Client");
const { Task } = require("../models/Task");
const { Attendance } = require("../models/Attendance");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const { asyncHandler } = require("../utils/asyncHandler");
const { buildScopeQuery } = require("../middleware/permissions");

/**
 * Get comprehensive dashboard statistics based on user role and permissions
 * @route GET /api/dashboard/stats
 * @access Private
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const userRole = req.user.role;

  // Build scope queries based on user permissions
  const clientsScope = await buildScopeQuery(req.user, "clients");
  const tasksScope = await buildScopeQuery(req.user, "tasks");
  const attendanceScope = await buildScopeQuery(req.user, "attendance");
  const leadsScope = await buildScopeQuery(req.user, "leads");
  const leavesScope = await buildScopeQuery(req.user, "leaves");

  // Get current date for today's calculations
  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  try {
    // Fetch data based on scope
    const [clients, tasks, attendance, leads, leaves] = await Promise.all([
      // Total Clients
      Client.countDocuments({ ...clientsScope, isActive: true }),

      // Tasks data
      Task.find({ ...tasksScope, isActive: true }).select(
        "status assignedTo createdAt"
      ),

      // Today's Attendance
      Attendance.find({
        ...attendanceScope,
        date: { $gte: todayStart, $lt: todayEnd },
      }).select("user checkIn checkOut"),

      // Leads data
      Lead.find({ ...leadsScope, isActive: true }).select("status createdAt"),

      // Leaves data for today
      Leave.find({
        ...leavesScope,
        startDate: { $lte: today },
        endDate: { $gte: today },
        status: "approved",
      }).select("employeeId"),
    ]);

    // Calculate task statistics
    const activeTasks = tasks.filter(
      (task) => task.status === "todo" || task.status === "inprogress"
    ).length;

    const completedTasks = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const totalTasks = tasks.length;

    // Calculate attendance statistics
    const presentToday = attendance.filter((att) => att.checkIn).length;
    const totalEmployees =
      userRole === "admin"
        ? await User.countDocuments({
            role: { $in: ["employee", "manager"] },
            isActive: true,
          })
        : userRole === "manager"
        ? await User.countDocuments({
            reportingManagers: userId,
            isActive: true,
          })
        : 1; // Employee sees only themselves

    // Calculate leads statistics
    const activeLeads = leads.filter(
      (lead) =>
        lead.status === "new" ||
        lead.status === "contacted" ||
        lead.status === "inprogress"
    ).length;

    const convertedLeads = leads.filter(
      (lead) => lead.status === "converted"
    ).length;

    // Calculate leave statistics
    const employeesOnLeave = leaves.length;

    // Task status breakdown
    const taskStatusBreakdown = {
      todo: tasks.filter((t) => t.status === "todo").length,
      inprogress: tasks.filter((t) => t.status === "inprogress").length,
      completed: tasks.filter((t) => t.status === "completed").length,
    };

    // Recent activity (last 7 days)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentTasks = tasks.filter(
      (task) => new Date(task.createdAt) >= weekAgo
    ).length;

    const recentLeads = leads.filter(
      (lead) => new Date(lead.createdAt) >= weekAgo
    ).length;

    // Performance metrics
    const taskCompletionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const attendanceRate =
      totalEmployees > 0
        ? Math.round((presentToday / totalEmployees) * 100)
        : 0;

    const leadConversionRate =
      leads.length > 0 ? Math.round((convertedLeads / leads.length) * 100) : 0;

    // Build response based on user role and permissions
    const stats = {
      // Overview Cards
      totalClients: clients,
      activeTasks,
      completedTasks,
      presentToday,

      // Additional metrics
      totalTasks,
      totalEmployees,
      activeLeads,
      convertedLeads,
      employeesOnLeave,

      // Breakdowns
      taskStatusBreakdown,

      // Performance metrics
      taskCompletionRate,
      attendanceRate,
      leadConversionRate,

      // Recent activity
      recentActivity: {
        newTasks: recentTasks,
        newLeads: recentLeads,
      },

      // Scope information for frontend
      scope: {
        clients: getAccessLevel(req.user, "clients"),
        tasks: getAccessLevel(req.user, "tasks"),
        attendance: getAccessLevel(req.user, "attendance"),
        leads: getAccessLevel(req.user, "leads"),
      },
    };

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
      error: error.message,
    });
  }
});

/**
 * Get recent activities for dashboard
 * @route GET /api/dashboard/recent-activities
 * @access Private
 */
const getRecentActivities = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  const userId = req.user._id;
  const userRole = req.user.role;

  try {
    // Build activities based on user scope
    const activities = [];

    // Get recent tasks based on scope
    const tasksScope = await buildScopeQuery(req.user, "tasks");
    const recentTasks = await Task.find({
      ...tasksScope,
      isActive: true,
      updatedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    })
      .populate("assignedTo", "name")
      .sort({ updatedAt: -1 })
      .limit(limit);

    recentTasks.forEach((task) => {
      activities.push({
        _id: task._id,
        type: "task",
        action: task.status === "completed" ? "task_completed" : "task_updated",
        description: `Task "${task.title}" ${
          task.status === "completed" ? "completed" : "updated"
        }`,
        user: task.assignedTo,
        createdAt: task.updatedAt,
        metadata: {
          taskId: task._id,
          status: task.status,
        },
      });
    });

    // Get recent attendance if permitted
    if (userRole === "admin" || userRole === "manager") {
      const attendanceScope = await buildScopeQuery(req.user, "attendance");
      const recentAttendance = await Attendance.find({
        ...attendanceScope,
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      })
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .limit(5);

      recentAttendance.forEach((att) => {
        activities.push({
          _id: att._id,
          type: "attendance",
          action: att.checkOut ? "logout" : "login",
        description: `${att.user?.name || "User"} ${
          att.checkOut ? "checked out" : "checked in"
        }`,
          user: att.user,
          createdAt: att.checkOut || att.checkIn,
          metadata: {
            attendanceId: att._id,
          },
        });
      });
    }

    // Sort all activities by date
    activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: activities.slice(0, limit),
    });
  } catch (error) {
    console.error("Recent activities error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch recent activities",
      error: error.message,
    });
  }
});

/**
 * Get team performance data for dashboard
 * @route GET /api/dashboard/team-performance
 * @access Private
 */
const getTeamPerformance = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const userRole = req.user.role;

  try {
    // Only admins and managers can see team performance
    if (userRole !== "admin" && userRole !== "manager") {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // Build user scope based on role
    let userScope = {};
    if (userRole === "manager") {
      userScope = { reportingManagers: userId };
    }

    // Get team members
    const teamMembers = await User.find({
      ...userScope,
      role: { $in: ["employee", "manager"] },
      isActive: true,
    })
      .populate("department", "name")
      .select("name role department");

    // Get tasks for team members
    const memberIds = teamMembers.map((member) => member._id);
    const tasks = await Task.find({
      assignedTo: { $in: memberIds },
      isActive: true,
    }).select("assignedTo status");

    // Calculate performance for each team member
    const performance = teamMembers.map((member) => {
      const memberTasks = tasks.filter(
        (task) => task.assignedTo.toString() === member._id.toString()
      );

      const completedTasks = memberTasks.filter(
        (task) => task.status === "completed"
      );

      const progress =
        memberTasks.length > 0
          ? Math.round((completedTasks.length / memberTasks.length) * 100)
          : 0;

      return {
        _id: member._id,
        name: member.name,
        role: member.role,
        department: member.department?.name || "General",
        progress,
        tasks: `${completedTasks.length}/${memberTasks.length}`,
        avatar: member.name.charAt(0).toUpperCase(),
        totalTasks: memberTasks.length,
        completedTasks: completedTasks.length,
      };
    });

    res.json({
      success: true,
      data: performance,
    });
  } catch (error) {
    console.error("Team performance error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch team performance",
      error: error.message,
    });
  }
});

// Helper function to get access level
function getAccessLevel(user, resource) {
  const role = user.role;

  // Admin has all access
  if (role === "admin") return "all";

  // Manager has team access for most resources
  if (role === "manager") {
    return ["clients", "tasks", "attendance", "leads", "reports"].includes(
      resource
    )
      ? "team"
      : "self";
  }

  // Employee has self access
  if (role === "employee") return "self";

  // Client has self access for limited resources
  if (role === "client") {
    return ["tasks", "reports"].includes(resource) ? "self" : "none";
  }

  return "none";
}

module.exports = {
  getDashboardStats,
  getRecentActivities,
  getTeamPerformance,
};
