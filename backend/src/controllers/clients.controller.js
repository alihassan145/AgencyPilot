const { Client } = require("../models/Client");
const { asyncHandler } = require("../utils/asyncHandler");
const { AuditService } = require("../services/audit.service");

const createClient = asyncHandler(async (req, res) => {
  try {
    const { startDate, expiryDate, plan } = req.body;

    // Validate required fields
    if (!startDate || !expiryDate) {
      return res.status(400).json({
        message: "Both Start Date and Expiry Date are required",
      });
    }

    if (!plan) {
      return res.status(400).json({
        message: "Plan is required",
      });
    }

    // Validate date order
    if (new Date(startDate) >= new Date(expiryDate)) {
      return res.status(400).json({
        message: "Start Date must be before Expiry Date",
      });
    }

    // Add created by information
    const clientData = {
      ...req.body,
      createdBy: req.user.id,
    };

    const client = await Client.create(clientData);

    // Log client creation
    await AuditService.logClientCreated(
      client._id,
      client.companyName,
      req.user.id,
      req
    );

    res.status(201).json(client);
  } catch (error) {
    console.error("Error creating client:", error);

    // Handle validation errors specifically
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.values(error.errors).map((e) => e.message),
      });
    }

    res.status(500).json({
      message: "Failed to create client",
      error: error.message,
    });
  }
});

const listClients = asyncHandler(async (req, res) => {
  try {
    const {
      plan,
      status,
      startDateFrom,
      startDateTo,
      expiryDateFrom,
      expiryDateTo,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    let filter = {};

    // Role-based filtering
    if (req.user?.role === "client") {
      if (!req.user.clientId) return res.json([]);
      filter._id = req.user.clientId;
    }

    // Plan-based filtering (replaces Description filter)
    if (plan) {
      filter.plan = { $regex: plan, $options: "i" };
    }

    // Status filtering
    if (status) {
      filter.status = status;
    }

    // Date range filtering for Start Date
    if (startDateFrom || startDateTo) {
      filter.startDate = {};
      if (startDateFrom) filter.startDate.$gte = new Date(startDateFrom);
      if (startDateTo) filter.startDate.$lte = new Date(startDateTo);
    }

    // Date range filtering for Expiry Date
    if (expiryDateFrom || expiryDateTo) {
      filter.expiryDate = {};
      if (expiryDateFrom) filter.expiryDate.$gte = new Date(expiryDateFrom);
      if (expiryDateTo) filter.expiryDate.$lte = new Date(expiryDateTo);
    }

    // Search functionality
    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: "i" } },
        { contactPerson: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Only show active clients by default
    filter.isActive = { $ne: false };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const clients = await Client.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Add plan status information to each client
    const clientsWithStatus = clients.map((client) => {
      const clientObj = client.toObject();
      clientObj.planStatusInfo = client.getPlanStatusInfo();
      return clientObj;
    });

    const totalClients = await Client.countDocuments(filter);
    const totalPages = Math.ceil(totalClients / parseInt(limit));

    res.json({
      clients: clientsWithStatus,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalClients,
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1,
      },
    });
  } catch (error) {
    console.error("Error listing clients:", error);
    res.status(500).json({
      message: "Failed to list clients",
      error: error.message,
    });
  }
});

const getClient = asyncHandler(async (req, res) => {
  try {
    if (req.user?.role === "client" && req.user.clientId !== req.params.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: "Client not found" });
    res.json(client);
  } catch (error) {
    console.error("Error getting client:", error);
    res
      .status(500)
      .json({ message: "Failed to get client", error: error.message });
  }
});

const updateClient = asyncHandler(async (req, res) => {
  try {
    const { startDate, expiryDate } = req.body;

    // Get existing client for audit logging
    const existingClient = await Client.findById(req.params.id);
    if (!existingClient) {
      return res.status(404).json({ message: "Client not found" });
    }

    // Validate date order if both dates are provided
    if (startDate && expiryDate) {
      if (new Date(startDate) >= new Date(expiryDate)) {
        return res.status(400).json({
          message: "Start Date must be before Expiry Date",
        });
      }
    }

    // Validate individual dates against existing dates
    if (startDate && existingClient.expiryDate) {
      if (new Date(startDate) >= existingClient.expiryDate) {
        return res.status(400).json({
          message: "Start Date must be before existing Expiry Date",
        });
      }
    }

    if (expiryDate && existingClient.startDate) {
      if (existingClient.startDate >= new Date(expiryDate)) {
        return res.status(400).json({
          message: "Expiry Date must be after existing Start Date",
        });
      }
    }

    const client = await Client.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // Log client update
    await AuditService.logClientUpdated(
      client._id,
      existingClient.toObject(),
      client.toObject(),
      req.user.id,
      req
    );

    // Add plan status information
    const clientObj = client.toObject();
    clientObj.planStatusInfo = client.getPlanStatusInfo();

    res.json(clientObj);
  } catch (error) {
    console.error("Error updating client:", error);

    // Handle validation errors specifically
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.values(error.errors).map((e) => e.message),
      });
    }

    res.status(500).json({
      message: "Failed to update client",
      error: error.message,
    });
  }
});

const deleteClient = asyncHandler(async (req, res) => {
  try {
    // Get client data for audit logging before deletion
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    // Check if client has associated data (tasks, users, etc.)
    const { User } = require("../models/User");

    // Check for associated users
    const associatedUsers = await User.countDocuments({
      client: req.params.id,
      isActive: true,
    });

    // Check for associated tasks (if Task model exists)
    let associatedTasks = 0;
    try {
      const { Task } = require("../models/Task");
      associatedTasks = await Task.countDocuments({ client: req.params.id });
    } catch (error) {
      // Task model might not exist yet, ignore error
    }

    // Provide warning information about dependencies
    const dependencies = {
      users: associatedUsers,
      tasks: associatedTasks,
      hasDependendencies: associatedUsers > 0 || associatedTasks > 0,
    };

    // Soft delete by setting isActive to false instead of hard delete
    // This preserves data integrity and allows for recovery
    const deletedClient = await Client.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
        deletedAt: new Date(),
        deletedBy: req.user.id,
      },
      { new: true }
    );

    // Log client deletion
    await AuditService.logClientDeleted(
      client._id,
      client.companyName,
      req.user.id,
      req
    );

    res.json({
      message: "Client deleted successfully",
      clientId: deletedClient._id,
      companyName: deletedClient.companyName,
      dependencies: dependencies,
      warning: dependencies.hasDependendencies
        ? "This client had associated data that has been preserved for data integrity."
        : null,
    });
  } catch (error) {
    console.error("Error deleting client:", error);
    res.status(500).json({
      message: "Failed to delete client",
      error: error.message,
    });
  }
});

// Get client statistics for reporting
const getClientStats = asyncHandler(async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    const totalClients = await Client.countDocuments({
      isActive: { $ne: false },
      ...dateFilter,
    });
    const activeClients = await Client.countDocuments({
      status: "active",
      isActive: { $ne: false },
      ...dateFilter,
    });
    const expiredClients = await Client.countDocuments({
      status: "expired",
      isActive: { $ne: false },
      ...dateFilter,
    });
    const suspendedClients = await Client.countDocuments({
      status: "suspended",
      isActive: { $ne: false },
      ...dateFilter,
    });

    // Get clients expiring in the next 30 days
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const expiringClients = await Client.countDocuments({
      status: "active",
      expiryDate: { $lte: thirtyDaysFromNow, $gte: new Date() },
      isActive: { $ne: false },
    });

    // Get plan distribution
    const planStats = await Client.aggregate([
      { $match: { isActive: { $ne: false }, ...dateFilter } },
      { $group: { _id: "$plan", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      totalClients,
      activeClients,
      expiredClients,
      suspendedClients,
      expiringClients,
      planDistribution: planStats,
      generatedAt: new Date(),
    });
  } catch (error) {
    console.error("Error getting client stats:", error);
    res.status(500).json({
      message: "Failed to get client statistics",
      error: error.message,
    });
  }
});

// Check client dependencies before deletion
const checkClientDependencies = asyncHandler(async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    const { User } = require("../models/User");

    // Check for associated users
    const associatedUsers = await User.countDocuments({
      client: req.params.id,
      isActive: true,
    });

    // Check for associated tasks (if Task model exists)
    let associatedTasks = 0;
    try {
      const { Task } = require("../models/Task");
      associatedTasks = await Task.countDocuments({ client: req.params.id });
    } catch (error) {
      // Task model might not exist yet, ignore error
    }

    const dependencies = {
      users: associatedUsers,
      tasks: associatedTasks,
      hasDependendencies: associatedUsers > 0 || associatedTasks > 0,
      warnings: [],
    };

    if (associatedUsers > 0) {
      dependencies.warnings.push(
        `${associatedUsers} user(s) are associated with this client`
      );
    }

    if (associatedTasks > 0) {
      dependencies.warnings.push(
        `${associatedTasks} task(s) are associated with this client`
      );
    }

    res.json({
      client: {
        id: client._id,
        companyName: client.companyName,
        contactPerson: client.contactPerson,
        plan: client.plan,
      },
      dependencies,
      canDelete: true, // Soft delete is always possible
      recommendation: dependencies.hasDependendencies
        ? "This client has associated data. Deletion will preserve data integrity through soft delete."
        : "This client can be safely deleted.",
    });
  } catch (error) {
    console.error("Error checking client dependencies:", error);
    res.status(500).json({
      message: "Failed to check client dependencies",
      error: error.message,
    });
  }
});

// Get monthly client onboarding report
const getMonthlyReport = asyncHandler(async (req, res) => {
  try {
    const {
      year = new Date().getFullYear(),
      month = new Date().getMonth() + 1,
    } = req.query;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const monthlyClients = await Client.find({
      createdAt: { $gte: startDate, $lte: endDate },
      isActive: { $ne: false },
    }).populate("createdBy", "name email");

    const planBreakdown = await Client.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          isActive: { $ne: false },
        },
      },
      {
        $group: {
          _id: "$plan",
          count: { $sum: 1 },
          clients: { $push: "$companyName" },
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.json({
      period: { year: parseInt(year), month: parseInt(month) },
      totalOnboarded: monthlyClients.length,
      clients: monthlyClients,
      planBreakdown,
      generatedAt: new Date(),
    });
  } catch (error) {
    console.error("Error generating monthly report:", error);
    res.status(500).json({
      message: "Failed to generate monthly report",
      error: error.message,
    });
  }
});

// Get client lifecycle tracking report
const getClientLifecycleReport = asyncHandler(async (req, res) => {
  try {
    const { startDate, endDate, plan } = req.query;

    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    let planFilter = {};
    if (plan) {
      planFilter.plan = { $regex: plan, $options: "i" };
    }

    const filter = { isActive: { $ne: false }, ...dateFilter, ...planFilter };

    // Get lifecycle statistics
    const lifecycleStats = await Client.aggregate([
      { $match: filter },
      {
        $addFields: {
          planDuration: {
            $divide: [
              { $subtract: ["$expiryDate", "$startDate"] },
              1000 * 60 * 60 * 24, // Convert to days
            ],
          },
          daysActive: {
            $divide: [
              { $subtract: [new Date(), "$startDate"] },
              1000 * 60 * 60 * 24,
            ],
          },
          daysUntilExpiry: {
            $divide: [
              { $subtract: ["$expiryDate", new Date()] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalClients: { $sum: 1 },
          avgPlanDuration: { $avg: "$planDuration" },
          avgDaysActive: { $avg: "$daysActive" },
          activeClients: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          expiredClients: {
            $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
          },
          suspendedClients: {
            $sum: { $cond: [{ $eq: ["$status", "suspended"] }, 1, 0] },
          },
          expiringIn30Days: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $lte: ["$daysUntilExpiry", 30] },
                    { $gt: ["$daysUntilExpiry", 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    // Get plan-wise lifecycle data
    const planLifecycle = await Client.aggregate([
      { $match: filter },
      {
        $addFields: {
          planDuration: {
            $divide: [
              { $subtract: ["$expiryDate", "$startDate"] },
              1000 * 60 * 60 * 24,
            ],
          },
          daysUntilExpiry: {
            $divide: [
              { $subtract: ["$expiryDate", new Date()] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: "$plan",
          count: { $sum: 1 },
          avgDuration: { $avg: "$planDuration" },
          activeCount: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          expiredCount: {
            $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
          },
          expiringCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $lte: ["$daysUntilExpiry", 30] },
                    { $gt: ["$daysUntilExpiry", 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Get monthly onboarding trend
    const monthlyTrend = await Client.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
          plans: { $addToSet: "$plan" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    res.json({
      summary: lifecycleStats[0] || {
        totalClients: 0,
        avgPlanDuration: 0,
        avgDaysActive: 0,
        activeClients: 0,
        expiredClients: 0,
        suspendedClients: 0,
        expiringIn30Days: 0,
      },
      planBreakdown: planLifecycle,
      monthlyTrend,
      generatedAt: new Date(),
      filters: { startDate, endDate, plan },
    });
  } catch (error) {
    console.error("Error generating lifecycle report:", error);
    res.status(500).json({
      message: "Failed to generate lifecycle report",
      error: error.message,
    });
  }
});

// Get plan-based analytics report
const getPlanAnalytics = asyncHandler(async (req, res) => {
  try {
    const { plan, startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    let planFilter = {};
    if (plan) {
      planFilter.plan = { $regex: plan, $options: "i" };
    }

    const filter = { isActive: { $ne: false }, ...dateFilter, ...planFilter };

    // Get plan performance metrics
    const planMetrics = await Client.aggregate([
      { $match: filter },
      {
        $addFields: {
          planDuration: {
            $divide: [
              { $subtract: ["$expiryDate", "$startDate"] },
              1000 * 60 * 60 * 24,
            ],
          },
          daysUntilExpiry: {
            $divide: [
              { $subtract: ["$expiryDate", new Date()] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: "$plan",
          totalClients: { $sum: 1 },
          avgDuration: { $avg: "$planDuration" },
          totalRevenue: { $sum: "$price" },
          avgPrice: { $avg: "$price" },
          activeClients: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          expiredClients: {
            $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] },
          },
          retentionRate: {
            $avg: {
              $cond: [
                { $eq: ["$status", "active"] },
                { $divide: ["$daysUntilExpiry", "$planDuration"] },
                0,
              ],
            },
          },
        },
      },
      {
        $addFields: {
          conversionRate: {
            $divide: ["$activeClients", "$totalClients"],
          },
          churnRate: {
            $divide: ["$expiredClients", "$totalClients"],
          },
        },
      },
      { $sort: { totalRevenue: -1 } },
    ]);

    // Get plan comparison data
    const planComparison = await Client.aggregate([
      { $match: { isActive: { $ne: false } } },
      {
        $group: {
          _id: "$plan",
          count: { $sum: 1 },
          avgPrice: { $avg: "$price" },
          totalRevenue: { $sum: "$price" },
        },
      },
      { $sort: { totalRevenue: -1 } },
    ]);

    // Get plan growth trend
    const planGrowth = await Client.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            plan: "$plan",
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
          revenue: { $sum: "$price" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    res.json({
      planMetrics,
      planComparison,
      planGrowth,
      generatedAt: new Date(),
      filters: { plan, startDate, endDate },
    });
  } catch (error) {
    console.error("Error generating plan analytics:", error);
    res.status(500).json({
      message: "Failed to generate plan analytics",
      error: error.message,
    });
  }
});

module.exports = {
  createClient,
  listClients,
  getClient,
  updateClient,
  deleteClient,
  checkClientDependencies,
  getClientStats,
  getMonthlyReport,
  getClientLifecycleReport,
  getPlanAnalytics,
};
