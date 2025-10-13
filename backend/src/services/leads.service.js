const Lead = require("../models/Lead");
const User = require("../models/User");
const Client = require("../models/Client");
const { buildScopeQuery } = require("../middleware/permissions");

class LeadsService {
  // Get pipeline overview with conversion funnel
  async getPipelineOverview(user, dateRange = {}) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const baseQuery = { ...scopeQuery, isActive: true };

    // Apply date range if provided
    if (dateRange.startDate || dateRange.endDate) {
      baseQuery.createdAt = {};
      if (dateRange.startDate)
        baseQuery.createdAt.$gte = new Date(dateRange.startDate);
      if (dateRange.endDate)
        baseQuery.createdAt.$lte = new Date(dateRange.endDate);
    }

    // Get leads by status with value
    const pipeline = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalValue: { $sum: { $ifNull: ["$estimatedValue", 0] } },
          avgValue: { $avg: { $ifNull: ["$estimatedValue", 0] } },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Calculate conversion rates
    const totalLeads = pipeline.reduce((sum, stage) => sum + stage.count, 0);
    const convertedCount =
      pipeline.find((stage) => stage._id === "converted")?.count || 0;
    const conversionRate =
      totalLeads > 0 ? (convertedCount / totalLeads) * 100 : 0;

    return {
      pipeline,
      totalLeads,
      convertedCount,
      conversionRate: parseFloat(conversionRate.toFixed(2)),
      totalPipelineValue: pipeline.reduce(
        (sum, stage) => sum + stage.totalValue,
        0
      ),
    };
  }

  // Get lead performance metrics by assignee
  async getPerformanceMetrics(user, dateRange = {}) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const baseQuery = { ...scopeQuery, isActive: true };

    if (dateRange.startDate || dateRange.endDate) {
      baseQuery.createdAt = {};
      if (dateRange.startDate)
        baseQuery.createdAt.$gte = new Date(dateRange.startDate);
      if (dateRange.endDate)
        baseQuery.createdAt.$lte = new Date(dateRange.endDate);
    }

    const metrics = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$assignedTo",
          totalLeads: { $sum: 1 },
          convertedLeads: {
            $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
          },
          lostLeads: {
            $sum: { $cond: [{ $eq: ["$status", "lost"] }, 1, 0] },
          },
          totalValue: { $sum: { $ifNull: ["$estimatedValue", 0] } },
          convertedValue: {
            $sum: {
              $cond: [
                { $eq: ["$status", "converted"] },
                { $ifNull: ["$estimatedValue", 0] },
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          _id: 1,
          userName: "$user.name",
          userEmail: "$user.email",
          totalLeads: 1,
          convertedLeads: 1,
          lostLeads: 1,
          totalValue: 1,
          convertedValue: 1,
          conversionRate: {
            $cond: [
              { $gt: ["$totalLeads", 0] },
              {
                $multiply: [
                  { $divide: ["$convertedLeads", "$totalLeads"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { conversionRate: -1 },
      },
    ]);

    return metrics;
  }

  // Get lead source analysis
  async getSourceAnalysis(user, dateRange = {}) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const baseQuery = { ...scopeQuery, isActive: true };

    if (dateRange.startDate || dateRange.endDate) {
      baseQuery.createdAt = {};
      if (dateRange.startDate)
        baseQuery.createdAt.$gte = new Date(dateRange.startDate);
      if (dateRange.endDate)
        baseQuery.createdAt.$lte = new Date(dateRange.endDate);
    }

    const sourceAnalysis = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$source",
          totalLeads: { $sum: 1 },
          convertedLeads: {
            $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
          },
          totalValue: { $sum: { $ifNull: ["$estimatedValue", 0] } },
          convertedValue: {
            $sum: {
              $cond: [
                { $eq: ["$status", "converted"] },
                { $ifNull: ["$estimatedValue", 0] },
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 1,
          source: "$_id",
          totalLeads: 1,
          convertedLeads: 1,
          totalValue: 1,
          convertedValue: 1,
          conversionRate: {
            $cond: [
              { $gt: ["$totalLeads", 0] },
              {
                $multiply: [
                  { $divide: ["$convertedLeads", "$totalLeads"] },
                  100,
                ],
              },
              0,
            ],
          },
          roi: {
            $cond: [
              { $gt: ["$totalValue", 0] },
              {
                $multiply: [
                  { $divide: ["$convertedValue", "$totalValue"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { conversionRate: -1 },
      },
    ]);

    return sourceAnalysis;
  }

  // Get leads requiring follow-up
  async getFollowUpLeads(user) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today

    const followUpLeads = await Lead.find({
      ...scopeQuery,
      isActive: true,
      status: { $in: ["new", "contacted", "inprogress"] },
      followUpDate: { $lte: today },
    })
      .populate("assignedTo", "name email")
      .populate("createdBy", "name")
      .sort({ followUpDate: 1 });

    return followUpLeads;
  }

  // Get overdue leads (no activity for specified days)
  async getOverdueLeads(user, daysSinceLastActivity = 7) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysSinceLastActivity);

    const overdueLeads = await Lead.find({
      ...scopeQuery,
      isActive: true,
      status: { $in: ["new", "contacted", "inprogress"] },
      updatedAt: { $lt: cutoffDate },
    })
      .populate("assignedTo", "name email")
      .populate("createdBy", "name")
      .sort({ updatedAt: 1 });

    return overdueLeads;
  }

  // Auto-assign leads based on workload
  async autoAssignLead(leadData, user) {
    // Get all users who can be assigned leads (managers and employees)
    const availableUsers = await User.find({
      role: { $in: ["manager", "employee"] },
      isActive: true,
    });

    if (availableUsers.length === 0) {
      throw new Error("No available users for lead assignment");
    }

    // Get current workload for each user
    const workloadPromises = availableUsers.map(async (assignee) => {
      const activeLeads = await Lead.countDocuments({
        assignedTo: assignee._id,
        status: { $in: ["new", "contacted", "inprogress"] },
        isActive: true,
      });

      return {
        userId: assignee._id,
        userName: assignee.name,
        activeLeads,
      };
    });

    const workloads = await Promise.all(workloadPromises);

    // Sort by workload (ascending) to assign to user with least leads
    workloads.sort((a, b) => a.activeLeads - b.activeLeads);

    return workloads[0].userId;
  }

  // Generate lead nurturing recommendations
  async getNurturingRecommendations(user) {
    const scopeQuery = buildScopeQuery(user, "leads");

    // Get leads that need attention
    const recommendations = [];

    // New leads without follow-up date
    const newLeadsWithoutFollowUp = await Lead.countDocuments({
      ...scopeQuery,
      isActive: true,
      status: "new",
      followUpDate: { $exists: false },
    });

    if (newLeadsWithoutFollowUp > 0) {
      recommendations.push({
        type: "missing_followup",
        count: newLeadsWithoutFollowUp,
        message: `${newLeadsWithoutFollowUp} new leads need follow-up dates scheduled`,
        priority: "high",
      });
    }

    // Contacted leads without progress
    const staleContactedLeads = await Lead.countDocuments({
      ...scopeQuery,
      isActive: true,
      status: "contacted",
      updatedAt: { $lt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) }, // 3 days ago
    });

    if (staleContactedLeads > 0) {
      recommendations.push({
        type: "stale_contacted",
        count: staleContactedLeads,
        message: `${staleContactedLeads} contacted leads haven't been updated in 3+ days`,
        priority: "medium",
      });
    }

    // High-value leads in progress
    const highValueInProgress = await Lead.countDocuments({
      ...scopeQuery,
      isActive: true,
      status: "inprogress",
      estimatedValue: { $gte: 10000 },
    });

    if (highValueInProgress > 0) {
      recommendations.push({
        type: "high_value_attention",
        count: highValueInProgress,
        message: `${highValueInProgress} high-value leads (>$10k) need priority attention`,
        priority: "high",
      });
    }

    return recommendations;
  }

  // Calculate lead velocity (average time to conversion)
  async getLeadVelocity(user, dateRange = {}) {
    const scopeQuery = buildScopeQuery(user, "leads");
    const baseQuery = {
      ...scopeQuery,
      isActive: true,
      status: "converted",
      convertedAt: { $exists: true },
    };

    if (dateRange.startDate || dateRange.endDate) {
      baseQuery.convertedAt = {};
      if (dateRange.startDate)
        baseQuery.convertedAt.$gte = new Date(dateRange.startDate);
      if (dateRange.endDate)
        baseQuery.convertedAt.$lte = new Date(dateRange.endDate);
    }

    const velocityData = await Lead.aggregate([
      { $match: baseQuery },
      {
        $project: {
          daysToConvert: {
            $divide: [
              { $subtract: ["$convertedAt", "$createdAt"] },
              1000 * 60 * 60 * 24, // Convert milliseconds to days
            ],
          },
          source: 1,
          estimatedValue: 1,
        },
      },
      {
        $group: {
          _id: null,
          avgDaysToConvert: { $avg: "$daysToConvert" },
          minDaysToConvert: { $min: "$daysToConvert" },
          maxDaysToConvert: { $max: "$daysToConvert" },
          totalConverted: { $sum: 1 },
        },
      },
    ]);

    // Get velocity by source
    const velocityBySource = await Lead.aggregate([
      { $match: baseQuery },
      {
        $project: {
          daysToConvert: {
            $divide: [
              { $subtract: ["$convertedAt", "$createdAt"] },
              1000 * 60 * 60 * 24,
            ],
          },
          source: 1,
        },
      },
      {
        $group: {
          _id: "$source",
          avgDaysToConvert: { $avg: "$daysToConvert" },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { avgDaysToConvert: 1 },
      },
    ]);

    return {
      overall: velocityData[0] || {
        avgDaysToConvert: 0,
        minDaysToConvert: 0,
        maxDaysToConvert: 0,
        totalConverted: 0,
      },
      bySource: velocityBySource,
    };
  }
}

module.exports = new LeadsService();
