const Lead = require("../models/Lead");
const User = require("../models/User");
const Client = require("../models/Client");
const { buildScopeQuery } = require("../middleware/permissions");

class LeadAnalyticsService {
  // Enhanced conversion tracking with detailed metrics
  async getConversionAnalytics(user, dateRange = {}) {
    try {
      const scopeQuery = buildScopeQuery(user, "leads");
      const baseQuery = { ...scopeQuery, isActive: true };

      if (dateRange.startDate || dateRange.endDate) {
        baseQuery.createdAt = {};
        if (dateRange.startDate)
          baseQuery.createdAt.$gte = new Date(dateRange.startDate);
        if (dateRange.endDate)
          baseQuery.createdAt.$lte = new Date(dateRange.endDate);
      }

      const conversionAnalytics = await Lead.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: {
              month: { $month: "$createdAt" },
              year: { $year: "$createdAt" },
              status: "$status",
            },
            count: { $sum: 1 },
            totalValue: { $sum: { $ifNull: ["$estimatedValue", 0] } },
            avgValue: { $avg: { $ifNull: ["$estimatedValue", 0] } },
            avgDaysToConvert: {
              $avg: {
                $cond: [
                  { $eq: ["$status", "converted"] },
                  {
                    $divide: [
                      { $subtract: ["$convertedAt", "$createdAt"] },
                      1000 * 60 * 60 * 24,
                    ],
                  },
                  null,
                ],
              },
            },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1 },
        },
      ]);

      // Calculate overall conversion metrics
      const overallMetrics = await Lead.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            totalLeads: { $sum: 1 },
            convertedLeads: {
              $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
            },
            lostLeads: {
              $sum: { $cond: [{ $eq: ["$status", "lost"] }, 1, 0] },
            },
            inProgressLeads: {
              $sum: {
                $cond: [
                  { $in: ["$status", ["new", "contacted", "inprogress"]] },
                  1,
                  0,
                ],
              },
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
            avgConversionTime: {
              $avg: {
                $cond: [
                  { $eq: ["$status", "converted"] },
                  {
                    $divide: [
                      { $subtract: ["$convertedAt", "$createdAt"] },
                      1000 * 60 * 60 * 24,
                    ],
                  },
                  null,
                ],
              },
            },
          },
        },
      ]);

      const metrics = overallMetrics[0] || {};
      const conversionRate =
        metrics.totalLeads > 0
          ? (metrics.convertedLeads / metrics.totalLeads) * 100
          : 0;
      const valueConversionRate =
        metrics.totalValue > 0
          ? (metrics.convertedValue / metrics.totalValue) * 100
          : 0;

      return {
        timeline: conversionAnalytics,
        overall: {
          ...metrics,
          conversionRate: parseFloat(conversionRate.toFixed(2)),
          valueConversionRate: parseFloat(valueConversionRate.toFixed(2)),
        },
      };
    } catch (error) {
      console.error("Error getting conversion analytics:", error);
      throw error;
    }
  }

  // ROI analysis by source with detailed metrics
  async getROIAnalysis(user, dateRange = {}) {
    try {
      const scopeQuery = buildScopeQuery(user, "leads");
      const baseQuery = { ...scopeQuery, isActive: true };

      if (dateRange.startDate || dateRange.endDate) {
        baseQuery.createdAt = {};
        if (dateRange.startDate)
          baseQuery.createdAt.$gte = new Date(dateRange.startDate);
        if (dateRange.endDate)
          baseQuery.createdAt.$lte = new Date(dateRange.endDate);
      }

      const roiAnalysis = await Lead.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: "$source",
            totalLeads: { $sum: 1 },
            convertedLeads: {
              $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
            },
            lostLeads: {
              $sum: { $cond: [{ $eq: ["$status", "lost"] }, 1, 0] },
            },
            totalInvestment: { $sum: { $ifNull: ["$estimatedValue", 0] } },
            convertedRevenue: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "converted"] },
                  { $ifNull: ["$estimatedValue", 0] },
                  0,
                ],
              },
            },
            avgLeadValue: { $avg: { $ifNull: ["$estimatedValue", 0] } },
            avgConversionTime: {
              $avg: {
                $cond: [
                  { $eq: ["$status", "converted"] },
                  {
                    $divide: [
                      { $subtract: ["$convertedAt", "$createdAt"] },
                      1000 * 60 * 60 * 24,
                    ],
                  },
                  null,
                ],
              },
            },
          },
        },
        {
          $project: {
            source: "$_id",
            totalLeads: 1,
            convertedLeads: 1,
            lostLeads: 1,
            totalInvestment: 1,
            convertedRevenue: 1,
            avgLeadValue: 1,
            avgConversionTime: 1,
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
                { $gt: ["$totalInvestment", 0] },
                {
                  $multiply: [
                    {
                      $divide: [
                        {
                          $subtract: ["$convertedRevenue", "$totalInvestment"],
                        },
                        "$totalInvestment",
                      ],
                    },
                    100,
                  ],
                },
                0,
              ],
            },
            costPerLead: {
              $cond: [
                { $gt: ["$totalLeads", 0] },
                { $divide: ["$totalInvestment", "$totalLeads"] },
                0,
              ],
            },
            costPerConversion: {
              $cond: [
                { $gt: ["$convertedLeads", 0] },
                { $divide: ["$totalInvestment", "$convertedLeads"] },
                0,
              ],
            },
          },
        },
        {
          $sort: { roi: -1 },
        },
      ]);

      return roiAnalysis;
    } catch (error) {
      console.error("Error getting ROI analysis:", error);
      throw error;
    }
  }

  // Lead assignment optimization recommendations
  async getAssignmentOptimization(user) {
    try {
      const scopeQuery = buildScopeQuery(user, "leads");

      // Get current workload and performance for each user
      const userPerformance = await Lead.aggregate([
        { $match: { ...scopeQuery, isActive: true } },
        {
          $group: {
            _id: "$assignedTo",
            totalLeads: { $sum: 1 },
            activeLeads: {
              $sum: {
                $cond: [
                  { $in: ["$status", ["new", "contacted", "inprogress"]] },
                  1,
                  0,
                ],
              },
            },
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
            avgConversionTime: {
              $avg: {
                $cond: [
                  { $eq: ["$status", "converted"] },
                  {
                    $divide: [
                      { $subtract: ["$convertedAt", "$createdAt"] },
                      1000 * 60 * 60 * 24,
                    ],
                  },
                  null,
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
            userId: "$_id",
            userName: "$user.name",
            userEmail: "$user.email",
            userRole: "$user.role",
            totalLeads: 1,
            activeLeads: 1,
            convertedLeads: 1,
            lostLeads: 1,
            totalValue: 1,
            convertedValue: 1,
            avgConversionTime: 1,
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
            workloadScore: {
              $add: [
                { $multiply: ["$activeLeads", 2] }, // Active leads weighted more
                "$totalLeads",
              ],
            },
            performanceScore: {
              $multiply: [
                {
                  $cond: [
                    { $gt: ["$totalLeads", 0] },
                    { $divide: ["$convertedLeads", "$totalLeads"] },
                    0,
                  ],
                },
                100,
              ],
            },
          },
        },
        {
          $sort: { performanceScore: -1 },
        },
      ]);

      // Generate recommendations
      const recommendations = [];

      if (userPerformance.length > 0) {
        // Find users with high workload
        const avgWorkload =
          userPerformance.reduce((sum, user) => sum + user.workloadScore, 0) /
          userPerformance.length;

        const overloadedUsers = userPerformance.filter(
          (user) => user.workloadScore > avgWorkload * 1.5
        );

        const underloadedUsers = userPerformance.filter(
          (user) => user.workloadScore < avgWorkload * 0.5
        );

        if (overloadedUsers.length > 0) {
          recommendations.push({
            type: "workload_balance",
            priority: "high",
            message: `${overloadedUsers.length} users are overloaded. Consider redistributing leads.`,
            users: overloadedUsers.map((u) => u.userName),
          });
        }

        // Find top performers for new high-value leads
        const topPerformers = userPerformance
          .filter((user) => user.performanceScore > 20) // >20% conversion rate
          .slice(0, 3);

        if (topPerformers.length > 0) {
          recommendations.push({
            type: "high_value_assignment",
            priority: "medium",
            message:
              "Assign high-value leads to top performers for better conversion rates.",
            users: topPerformers.map((u) => u.userName),
          });
        }

        // Identify users needing training
        const lowPerformers = userPerformance.filter(
          (user) => user.performanceScore < 10 && user.totalLeads > 5
        );

        if (lowPerformers.length > 0) {
          recommendations.push({
            type: "training_needed",
            priority: "medium",
            message: `${lowPerformers.length} users have low conversion rates and may need additional training.`,
            users: lowPerformers.map((u) => u.userName),
          });
        }
      }

      return {
        userPerformance,
        recommendations,
        summary: {
          totalUsers: userPerformance.length,
          avgConversionRate:
            userPerformance.length > 0
              ? userPerformance.reduce(
                  (sum, user) => sum + user.conversionRate,
                  0
                ) / userPerformance.length
              : 0,
          avgWorkload:
            userPerformance.length > 0
              ? userPerformance.reduce(
                  (sum, user) => sum + user.workloadScore,
                  0
                ) / userPerformance.length
              : 0,
        },
      };
    } catch (error) {
      console.error("Error getting assignment optimization:", error);
      throw error;
    }
  }

  // Advanced lead filtering with multiple criteria
  async getAdvancedLeadFilters(user, filters = {}) {
    try {
      const scopeQuery = buildScopeQuery(user, "leads");
      let query = { ...scopeQuery, isActive: true };

      // Apply filters
      if (filters.status && filters.status.length > 0) {
        query.status = { $in: filters.status };
      }

      if (filters.source && filters.source.length > 0) {
        query.source = { $in: filters.source };
      }

      if (filters.priority && filters.priority.length > 0) {
        query.priority = { $in: filters.priority };
      }

      if (filters.assignedTo && filters.assignedTo.length > 0) {
        query.assignedTo = { $in: filters.assignedTo };
      }

      if (filters.estimatedValueMin || filters.estimatedValueMax) {
        query.estimatedValue = {};
        if (filters.estimatedValueMin)
          query.estimatedValue.$gte = parseFloat(filters.estimatedValueMin);
        if (filters.estimatedValueMax)
          query.estimatedValue.$lte = parseFloat(filters.estimatedValueMax);
      }

      if (filters.createdDateFrom || filters.createdDateTo) {
        query.createdAt = {};
        if (filters.createdDateFrom)
          query.createdAt.$gte = new Date(filters.createdDateFrom);
        if (filters.createdDateTo)
          query.createdAt.$lte = new Date(filters.createdDateTo);
      }

      if (filters.followUpDateFrom || filters.followUpDateTo) {
        query.followUpDate = {};
        if (filters.followUpDateFrom)
          query.followUpDate.$gte = new Date(filters.followUpDateFrom);
        if (filters.followUpDateTo)
          query.followUpDate.$lte = new Date(filters.followUpDateTo);
      }

      if (filters.hasFollowUpDate !== undefined) {
        if (filters.hasFollowUpDate) {
          query.followUpDate = { $exists: true, $ne: null };
        } else {
          query.followUpDate = { $exists: false };
        }
      }

      if (filters.convertedDateFrom || filters.convertedDateTo) {
        query.convertedAt = {};
        if (filters.convertedDateFrom)
          query.convertedAt.$gte = new Date(filters.convertedDateFrom);
        if (filters.convertedDateTo)
          query.convertedAt.$lte = new Date(filters.convertedDateTo);
      }

      if (filters.search) {
        query.$or = [
          { companyName: { $regex: filters.search, $options: "i" } },
          { contactPerson: { $regex: filters.search, $options: "i" } },
          { email: { $regex: filters.search, $options: "i" } },
          { phone: { $regex: filters.search, $options: "i" } },
        ];
      }

      // Pagination
      const page = parseInt(filters.page) || 1;
      const limit = parseInt(filters.limit) || 10;
      const skip = (page - 1) * limit;

      // Sorting
      const sortBy = filters.sortBy || "createdAt";
      const sortOrder = filters.sortOrder === "asc" ? 1 : -1;
      const sort = { [sortBy]: sortOrder };

      // Execute query
      const leads = await Lead.find(query)
        .populate("assignedTo", "name email")
        .populate("convertedToClient", "companyName")
        .populate("createdBy", "name")
        .sort(sort)
        .skip(skip)
        .limit(limit);

      const total = await Lead.countDocuments(query);

      return {
        leads,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
        filters: query,
      };
    } catch (error) {
      console.error("Error getting advanced lead filters:", error);
      throw error;
    }
  }

  // Lead performance dashboard data
  async getDashboardMetrics(user, dateRange = {}) {
    try {
      const scopeQuery = buildScopeQuery(user, "leads");
      const baseQuery = { ...scopeQuery, isActive: true };

      if (dateRange.startDate || dateRange.endDate) {
        baseQuery.createdAt = {};
        if (dateRange.startDate)
          baseQuery.createdAt.$gte = new Date(dateRange.startDate);
        if (dateRange.endDate)
          baseQuery.createdAt.$lte = new Date(dateRange.endDate);
      }

      // Get key metrics
      const metrics = await Lead.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            totalLeads: { $sum: 1 },
            newLeads: {
              $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] },
            },
            contactedLeads: {
              $sum: { $cond: [{ $eq: ["$status", "contacted"] }, 1, 0] },
            },
            inProgressLeads: {
              $sum: { $cond: [{ $eq: ["$status", "inprogress"] }, 1, 0] },
            },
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
            leadsWithFollowUp: {
              $sum: {
                $cond: [{ $exists: ["$followUpDate", true] }, 1, 0],
              },
            },
            overdueFollowUps: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $exists: ["$followUpDate", true] },
                      { $lt: ["$followUpDate", new Date()] },
                      { $in: ["$status", ["new", "contacted", "inprogress"]] },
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

      const result = metrics[0] || {};
      const conversionRate =
        result.totalLeads > 0
          ? (result.convertedLeads / result.totalLeads) * 100
          : 0;

      return {
        ...result,
        conversionRate: parseFloat(conversionRate.toFixed(2)),
        activeLeads:
          result.newLeads + result.contactedLeads + result.inProgressLeads,
        followUpCoverage:
          result.totalLeads > 0
            ? (result.leadsWithFollowUp / result.totalLeads) * 100
            : 0,
      };
    } catch (error) {
      console.error("Error getting dashboard metrics:", error);
      throw error;
    }
  }
}

module.exports = new LeadAnalyticsService();
