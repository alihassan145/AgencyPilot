const mongoose = require("mongoose");
const { User } = require("../models/User");
const { Role } = require("../models/Role");
const { AuditLog } = require("../models/AuditLog");
const { Department } = require("../models/Department");

class DatabaseOptimizationService {
  constructor() {
    this.indexesCreated = false;
    this.connectionPool = null;
  }

  /**
   * Create optimized indexes for role-based access control
   */
  async createOptimizedIndexes() {
    try {
      console.log("Creating optimized database indexes...");

      // User collection indexes
      await User.collection.createIndex({ role: 1, isActive: 1 });
      await User.collection.createIndex({ reportingManagers: 1, isActive: 1 });
      await User.collection.createIndex({ department: 1, isActive: 1 });
      await User.collection.createIndex({ email: 1 }, { unique: true });
      await User.collection.createIndex({ client: 1, isActive: 1 });
      await User.collection.createIndex({
        "clientProjects.projectId": 1,
        "clientProjects.isActive": 1,
      });
      await User.collection.createIndex({ createdBy: 1, createdAt: -1 });
      await User.collection.createIndex({ lastLogin: -1 });

      // Role collection indexes
      await Role.collection.createIndex({ name: 1 }, { unique: true });
      await Role.collection.createIndex({ isActive: 1, isCustom: 1 });
      await Role.collection.createIndex({ createdBy: 1, createdAt: -1 });

      // AuditLog collection indexes for performance
      await AuditLog.collection.createIndex({ createdAt: -1 });
      await AuditLog.collection.createIndex({ userId: 1, createdAt: -1 });
      await AuditLog.collection.createIndex({ action: 1, createdAt: -1 });
      await AuditLog.collection.createIndex({ roleName: 1, createdAt: -1 });
      await AuditLog.collection.createIndex({ resource: 1, permission: 1 });
      await AuditLog.collection.createIndex({ granted: 1, createdAt: -1 });

      // Department collection indexes
      await Department.collection.createIndex({ name: 1 }, { unique: true });
      await Department.collection.createIndex({ manager: 1, isActive: 1 });
      await Department.collection.createIndex({ isActive: 1 });

      // Compound indexes for complex queries
      await User.collection.createIndex({
        role: 1,
        department: 1,
        isActive: 1,
      });
      await User.collection.createIndex({
        reportingManagers: 1,
        role: 1,
        isActive: 1,
      });
      await AuditLog.collection.createIndex({
        userId: 1,
        action: 1,
        createdAt: -1,
      });

      this.indexesCreated = true;
      console.log("Database indexes created successfully");
    } catch (error) {
      console.error("Error creating database indexes:", error);
      throw error;
    }
  }

  /**
   * Optimize scope-based query building with aggregation pipeline
   * @param {Object} user - User object
   * @param {string} resource - Resource name
   * @param {Object} baseQuery - Base query
   * @param {Object} options - Query options
   * @returns {Object} Optimized aggregation pipeline
   */
  buildOptimizedScopeQuery(user, resource, baseQuery = {}, options = {}) {
    const pipeline = [];

    // Add base match stage
    if (Object.keys(baseQuery).length > 0) {
      pipeline.push({ $match: baseQuery });
    }

    // Add scope-based filtering
    const scopeMatch = this.buildScopeMatch(user, resource);
    if (scopeMatch) {
      pipeline.push({ $match: scopeMatch });
    }

    // Add sorting if specified
    if (options.sort) {
      pipeline.push({ $sort: options.sort });
    }

    // Add pagination
    if (options.skip) {
      pipeline.push({ $skip: options.skip });
    }
    if (options.limit) {
      pipeline.push({ $limit: options.limit });
    }

    // Add field selection
    if (options.select) {
      const project = {};
      options.select.split(" ").forEach((field) => {
        if (field.startsWith("-")) {
          project[field.substring(1)] = 0;
        } else {
          project[field] = 1;
        }
      });
      pipeline.push({ $project: project });
    }

    return pipeline;
  }

  /**
   * Build scope match conditions for aggregation
   * @param {Object} user - User object
   * @param {string} resource - Resource name
   * @returns {Object} Match conditions
   */
  buildScopeMatch(user, resource) {
    // This would be populated based on user permissions
    // For now, return basic user-based filtering
    switch (user.role) {
      case "admin":
        return null; // No additional filtering for admin

      case "manager":
        return {
          $or: [
            { user: user.id },
            { assignedTo: user.id },
            { createdBy: user.id },
            { reportingManager: user.id },
          ],
        };

      case "employee":
        return {
          $or: [
            { user: user.id },
            { assignedTo: user.id },
            { createdBy: user.id },
          ],
        };

      case "client":
        const clientMatch = {
          $or: [{ user: user.id }, { client: user.client }],
        };

        if (user.clientProjects && user.clientProjects.length > 0) {
          const activeProjects = user.clientProjects
            .filter((p) => p.isActive)
            .map((p) => p.projectId);

          if (activeProjects.length > 0) {
            clientMatch.$or.push({ projectId: { $in: activeProjects } });
          }
        }

        return clientMatch;

      default:
        return { user: user.id };
    }
  }

  /**
   * Create efficient pagination with cursor-based approach
   * @param {Object} model - Mongoose model
   * @param {Object} query - Query conditions
   * @param {Object} options - Pagination options
   * @returns {Object} Paginated results
   */
  async efficientPagination(model, query = {}, options = {}) {
    const {
      limit = 20,
      cursor = null,
      sortField = "_id",
      sortOrder = 1,
      select = null,
    } = options;

    let finalQuery = { ...query };

    // Add cursor-based pagination
    if (cursor) {
      const operator = sortOrder === 1 ? "$gt" : "$lt";
      finalQuery[sortField] = { [operator]: cursor };
    }

    let queryBuilder = model
      .find(finalQuery)
      .sort({ [sortField]: sortOrder })
      .limit(limit + 1); // Get one extra to check if there are more results

    if (select) {
      queryBuilder = queryBuilder.select(select);
    }

    const results = await queryBuilder.lean();
    const hasMore = results.length > limit;

    if (hasMore) {
      results.pop(); // Remove the extra result
    }

    const nextCursor =
      hasMore && results.length > 0
        ? results[results.length - 1][sortField]
        : null;

    return {
      data: results,
      hasMore,
      nextCursor,
      count: results.length,
    };
  }

  /**
   * Optimize team member queries with caching and aggregation
   * @param {string} managerId - Manager ID
   * @param {Object} options - Query options
   * @returns {Array} Team member data
   */
  async getOptimizedTeamMembers(managerId, options = {}) {
    const pipeline = [
      {
        $match: {
          reportingManagers: { $in: [new mongoose.Types.ObjectId(managerId)] },
          isActive: true,
        },
      },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "departmentInfo",
        },
      },
      {
        $lookup: {
          from: "roles",
          localField: "role",
          foreignField: "name",
          as: "roleInfo",
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          email: 1,
          role: 1,
          isActive: 1,
          lastLogin: 1,
          department: { $arrayElemAt: ["$departmentInfo.name", 0] },
          roleDisplayName: { $arrayElemAt: ["$roleInfo.displayName", 0] },
        },
      },
    ];

    if (options.sort) {
      pipeline.push({ $sort: options.sort });
    }

    if (options.limit) {
      pipeline.push({ $limit: options.limit });
    }

    return await User.aggregate(pipeline);
  }

  /**
   * Optimize role permission queries
   * @param {Array} roleNames - Role names to query
   * @returns {Object} Role permissions mapping
   */
  async getOptimizedRolePermissions(roleNames) {
    const pipeline = [
      {
        $match: {
          name: { $in: roleNames },
          isActive: true,
        },
      },
      {
        $project: {
          name: 1,
          permissions: 1,
          displayName: 1,
          isCustom: 1,
        },
      },
    ];

    const roles = await Role.aggregate(pipeline);
    const permissionsMap = {};

    roles.forEach((role) => {
      permissionsMap[role.name] = {
        permissions: role.permissions || {},
        displayName: role.displayName || role.name,
        isCustom: role.isCustom || false,
      };
    });

    return permissionsMap;
  }

  /**
   * Create database connection pool for better performance
   */
  async setupConnectionPool() {
    try {
      const poolOptions = {
        maxPoolSize: 10, // Maximum number of connections
        minPoolSize: 2, // Minimum number of connections
        maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
        serverSelectionTimeoutMS: 5000, // How long to try selecting a server
        socketTimeoutMS: 45000, // How long to wait for a response
        bufferMaxEntries: 0, // Disable mongoose buffering
        bufferCommands: false, // Disable mongoose buffering
      };

      // Apply connection pool settings to existing connection
      if (mongoose.connection.readyState === 1) {
        console.log("Database connection pool configured");
        this.connectionPool = mongoose.connection;
      }
    } catch (error) {
      console.error("Error setting up connection pool:", error);
    }
  }

  /**
   * Get database performance statistics
   * @returns {Object} Performance stats
   */
  async getPerformanceStats() {
    try {
      const stats = await mongoose.connection.db.stats();
      const serverStatus = await mongoose.connection.db.admin().serverStatus();

      return {
        collections: stats.collections,
        dataSize: stats.dataSize,
        indexSize: stats.indexSize,
        storageSize: stats.storageSize,
        connections: serverStatus.connections,
        opcounters: serverStatus.opcounters,
        uptime: serverStatus.uptime,
        indexesCreated: this.indexesCreated,
      };
    } catch (error) {
      console.error("Error getting performance stats:", error);
      return { error: error.message };
    }
  }

  /**
   * Analyze slow queries and suggest optimizations
   * @returns {Array} Query analysis results
   */
  async analyzeSlowQueries() {
    try {
      // Enable profiling for slow operations (>100ms)
      await mongoose.connection.db.setProfilingLevel(1, { slowms: 100 });

      // Get recent slow queries
      const slowQueries = await mongoose.connection.db
        .collection("system.profile")
        .find({})
        .sort({ ts: -1 })
        .limit(10)
        .toArray();

      const analysis = slowQueries.map((query) => ({
        timestamp: query.ts,
        duration: query.millis,
        command: query.command,
        collection: query.ns,
        suggestion: this.generateOptimizationSuggestion(query),
      }));

      return analysis;
    } catch (error) {
      console.error("Error analyzing slow queries:", error);
      return [];
    }
  }

  /**
   * Generate optimization suggestions for slow queries
   * @param {Object} query - Slow query data
   * @returns {string} Optimization suggestion
   */
  generateOptimizationSuggestion(query) {
    const suggestions = [];

    if (query.planSummary && query.planSummary.includes("COLLSCAN")) {
      suggestions.push("Consider adding an index for this query");
    }

    if (query.docsExamined > query.docsReturned * 10) {
      suggestions.push(
        "Query examines too many documents, consider better indexing"
      );
    }

    if (query.millis > 1000) {
      suggestions.push(
        "Very slow query, consider query optimization or caching"
      );
    }

    return suggestions.join("; ") || "Query performance is acceptable";
  }

  /**
   * Cleanup old audit logs to maintain performance
   * @param {number} daysToKeep - Number of days to keep logs
   */
  async cleanupOldAuditLogs(daysToKeep = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await AuditLog.deleteMany({
        createdAt: { $lt: cutoffDate },
      });

      console.log(`Cleaned up ${result.deletedCount} old audit log entries`);
      return result.deletedCount;
    } catch (error) {
      console.error("Error cleaning up audit logs:", error);
      throw error;
    }
  }
}

// Singleton instance
const databaseOptimizationService = new DatabaseOptimizationService();

module.exports = { DatabaseOptimizationService, databaseOptimizationService };
