const { User } = require("../models/User");
const { Role } = require("../models/Role");
const { AuditService } = require("../services/audit.service");
const { cacheService } = require("../services/cache.service");
const { monitorRoleEscalation } = require("./securityMonitoring");
const {
  databaseOptimizationService,
} = require("../services/database.optimization.service");

// Role-based permissions matrix based on rolemanagement.txt
const PERMISSIONS = {
  admin: {
    // Dashboard permissions
    "dashboard-view-all": true,
    "dashboard-view-team": true,
    "dashboard-view-self": true,

    // Clients permissions
    "clients-view-all": true,
    "clients-view-team": true,
    "clients-view-self": true,
    "clients-add": true,
    "clients-edit": true,
    "clients-delete": true,
    "clients-export": true,

    // Leads permissions
    "leads-view-all": true,
    "leads-view-team": true,
    "leads-view-self": true,
    "leads-add": true,
    "leads-edit": true,
    "leads-delete": true,
    "leads-followup": true,
    "leads-export": true,
    // Simplified frontend keys
    "leads-view": true,

    // Tasks permissions
    "tasks-view-all": true,
    "tasks-view-team": true,
    "tasks-view-self": true,
    "tasks-add": true,
    "tasks-edit": true,
    "tasks-delete": true,
    "tasks-export": true,

    // Calendar permissions
    "calendar-view-all": true,
    "calendar-view-team": true,
    "calendar-view-self": true,
    "calendar-add": true,
    "calendar-edit": true,
    "calendar-delete": true,
    "calendar-export": true,

    // Team/Employee permissions
    "team-view-all": true,
    "team-view-team": true,
    "team-view-self": true,
    "team-add": true,
    "team-edit": true,
    "team-delete": true,
    "team-export": true,
    // Simplified frontend keys
    "employees-view": true,
    "employees-add": true,
    "employees-edit": true,
    "employees-delete": true,
    "team-view": true,

    // Attendance permissions
    "attendance-view-all": true,
    "attendance-view-team": true,
    "attendance-view-self": true,
    "attendance-add": true,
    "attendance-edit": true,
    "attendance-delete": true,
    "attendance-export": true,
    // Simplified frontend keys
    "attendance-view": true,

    // Leaves permissions
    "leaves-view-all": true,
    "leaves-view-team": true,
    "leaves-view-self": true,
    "leaves-add": true,
    "leaves-edit": true,
    "leaves-delete": true,
    "leaves-approve": true,
    "leaves-export": true,
    // Simplified frontend keys
    "leaves-view": true,

    // Payroll permissions
    "payroll-view-all": true,
    "payroll-view-team": true,
    "payroll-view-self": true,
    "payroll-add": true,
    "payroll-edit": true,
    "payroll-delete": true,
    "payroll-approve": true,
    "payroll-export": true,
    "payroll-download": true,
    // Simplified frontend keys
    "payroll-view": true,

    // Reports permissions
    "reports-view-all": true,
    "reports-view-team": true,
    "reports-view-self": true,
    "reports-add": true,
    "reports-edit": true,
    "reports-delete": true,
    "reports-approve": true,
    "reports-export": true,
    // Simplified frontend keys
    "reports-view": true,

    // Settings permissions
    "settings-view": true,
    "settings-edit": true,
    "settings-manage-roles": true,
    "settings-manage-permissions": true,

    // Notifications permissions
    "notifications-view-all": true,
    "notifications-view-team": true,
    "notifications-view-self": true,
    "notifications-add": true,
    "notifications-edit": true,
    "notifications-delete": true,
    "notifications-export": true,
  },

  manager: {
    // Dashboard permissions
    "dashboard-view-all": false,
    "dashboard-view-team": true,
    "dashboard-view-self": true,

    // Clients permissions
    "clients-view-all": false,
    "clients-view-team": true,
    "clients-view-self": true,
    "clients-add": true,
    "clients-edit": true,
    "clients-delete": false,
    "clients-export": true,

    // Leads permissions
    "leads-view-all": false,
    "leads-view-team": true,
    "leads-view-self": true,
    "leads-add": true,
    "leads-edit": true,
    "leads-delete": false,
    "leads-followup": true,
    "leads-export": true,
    // Simplified frontend keys
    "leads-view": true,

    // Tasks permissions
    "tasks-view-all": false,
    "tasks-view-team": true,
    "tasks-view-self": true,
    "tasks-add": true,
    "tasks-edit": true,
    "tasks-delete": false,
    "tasks-export": true,

    // Calendar permissions
    "calendar-view-all": false,
    "calendar-view-team": true,
    "calendar-view-self": true,
    "calendar-add": true,
    "calendar-edit": true,
    "calendar-delete": false,
    "calendar-export": true,

    // Team/Employee permissions
    "team-view-all": false,
    "team-view-team": true,
    "team-view-self": true,
    "team-add": true,
    "team-edit": true,
    "team-delete": false,
    "team-export": true,
    // Simplified frontend keys
    "employees-view": true,
    "employees-add": true,
    "employees-edit": true,
    "employees-delete": false,
    "team-view": true,

    // Attendance permissions
    "attendance-view-all": false,
    "attendance-view-team": true,
    "attendance-view-self": true,
    "attendance-add": true,
    "attendance-edit": true,
    "attendance-delete": false,
    "attendance-export": true,
    // Simplified frontend keys
    "attendance-view": true,

    // Leaves permissions
    "leaves-view-all": false,
    "leaves-view-team": true,
    "leaves-view-self": true,
    "leaves-add": true,
    "leaves-edit": true,
    "leaves-delete": false,
    "leaves-approve": true,
    "leaves-export": true,
    // Simplified frontend keys
    "leaves-view": true,

    // Payroll permissions
    "payroll-view-all": false,
    "payroll-view-team": true,
    "payroll-view-self": true,
    "payroll-add": true,
    "payroll-edit": true,
    "payroll-delete": false,
    "payroll-approve": true,
    "payroll-export": true,
    "payroll-download": true,
    // Simplified frontend keys
    "payroll-view": true,

    // Reports permissions
    "reports-view-all": false,
    "reports-view-team": true,
    "reports-view-self": true,
    "reports-add": true,
    "reports-edit": true,
    "reports-delete": false,
    "reports-approve": true,
    "reports-export": true,
    // Simplified frontend keys
    "reports-view": true,

    // Settings permissions (limited for managers)
    "settings-view": true,
    "settings-edit": false,
    "settings-manage-roles": false,
    "settings-manage-permissions": false,

    // Notifications permissions
    "notifications-view-all": false,
    "notifications-view-team": true,
    "notifications-view-self": true,
    "notifications-add": true,
    "notifications-edit": true,
    "notifications-delete": false,
    "notifications-export": true,
  },

  employee: {
    // Dashboard permissions - self only
    "dashboard-view-all": false,
    "dashboard-view-team": false,
    "dashboard-view-self": true,

    // Clients permissions - self only
    "clients-view-all": false,
    "clients-view-team": false,
    "clients-view-self": true,
    "clients-add": false,
    "clients-edit": false,
    "clients-delete": false,
    "clients-export": false,

    // Leads permissions - self with limited actions
    "leads-view-all": false,
    "leads-view-team": false,
    "leads-view-self": true,
    "leads-add": true,
    "leads-edit": false,
    "leads-delete": false,
    "leads-followup": true,
    "leads-export": false,
    // Simplified frontend keys
    "leads-view": true,

    // Tasks permissions - self with limited actions
    "tasks-view-all": false,
    "tasks-view-team": false,
    "tasks-view-self": true,
    "tasks-add": false,
    "tasks-edit": false,
    "tasks-delete": false,
    "tasks-export": false,

    // Calendar permissions - self with limited actions
    "calendar-view-all": false,
    "calendar-view-team": false,
    "calendar-view-self": true,
    "calendar-add": true,
    "calendar-edit": false,
    "calendar-delete": false,
    "calendar-export": false,

    // Team/Employee permissions - self only
    "team-view-all": false,
    "team-view-team": false,
    "team-view-self": true,
    "team-add": false,
    "team-edit": false,
    "team-delete": false,
    "team-export": false,
    // Simplified frontend keys (limited for employees)
    "employees-view": false,
    "employees-add": false,
    "employees-edit": false,
    "employees-delete": false,
    "team-view": false,

    // Attendance permissions - self with actions
    "attendance-view-all": false,
    "attendance-view-team": false,
    "attendance-view-self": true,
    "attendance-add": true,
    "attendance-edit": true,
    "attendance-delete": false,
    "attendance-export": false,
    // Simplified frontend keys
    "attendance-view": true,

    // Leaves permissions - self with actions
    "leaves-view-all": false,
    "leaves-view-team": false,
    "leaves-view-self": true,
    "leaves-add": true,
    "leaves-edit": false,
    "leaves-delete": false,
    "leaves-approve": false,
    "leaves-export": false,
    // Simplified frontend keys
    "leaves-view": true,

    // Payroll permissions - self view only
    "payroll-view-all": false,
    "payroll-view-team": false,
    "payroll-view-self": true,
    "payroll-add": false,
    "payroll-edit": false,
    "payroll-delete": false,
    "payroll-approve": false,
    "payroll-export": false,
    "payroll-download": false,
    // Simplified frontend keys
    "payroll-view": true,

    // Reports permissions - self only
    "reports-view-all": false,
    "reports-view-team": false,
    "reports-view-self": true,
    "reports-add": false,
    "reports-edit": false,
    "reports-delete": false,
    "reports-approve": false,
    "reports-export": false,
    // Simplified frontend keys
    "reports-view": true,

    // Settings permissions (no access for employees)
    "settings-view": false,
    "settings-edit": false,
    "settings-manage-roles": false,
    "settings-manage-permissions": false,

    // Notifications permissions - self only
    "notifications-view-all": false,
    "notifications-view-team": false,
    "notifications-view-self": true,
    "notifications-add": false,
    "notifications-edit": false,
    "notifications-delete": false,
    "notifications-export": false,
  },

  client: {
    // Dashboard permissions - self only
    "dashboard-view-all": false,
    "dashboard-view-team": false,
    "dashboard-view-self": true,

    // Clients permissions - none
    "clients-view-all": false,
    "clients-view-team": false,
    "clients-view-self": false,
    "clients-add": false,
    "clients-edit": false,
    "clients-delete": false,
    "clients-export": false,

    // Leads permissions - none
    "leads-view-all": false,
    "leads-view-team": false,
    "leads-view-self": false,
    "leads-add": false,
    "leads-edit": false,
    "leads-delete": false,
    "leads-followup": false,
    "leads-export": false,
    // Simplified frontend keys
    "leads-view": false,

    // Tasks permissions - self only (project-related)
    "tasks-view-all": false,
    "tasks-view-team": false,
    "tasks-view-self": true,
    "tasks-add": false,
    "tasks-edit": false,
    "tasks-delete": false,
    "tasks-export": false,

    // Calendar permissions - self only (project-related)
    "calendar-view-all": false,
    "calendar-view-team": false,
    "calendar-view-self": true,
    "calendar-add": false,
    "calendar-edit": false,
    "calendar-delete": false,
    "calendar-export": false,

    // Team permissions - none
    "team-view-all": false,
    "team-view-team": false,
    "team-view-self": false,
    "team-add": false,
    "team-edit": false,
    "team-delete": false,
    "team-export": false,

    // Attendance permissions - none
    "attendance-view-all": false,
    "attendance-view-team": false,
    "attendance-view-self": false,
    "attendance-add": false,
    "attendance-edit": false,
    "attendance-delete": false,
    "attendance-export": false,

    // Leaves permissions - none
    "leaves-view-all": false,
    "leaves-view-team": false,
    "leaves-view-self": false,
    "leaves-add": false,
    "leaves-edit": false,
    "leaves-delete": false,
    "leaves-approve": false,
    "leaves-export": false,

    // Payroll permissions - none
    "payroll-view-all": false,
    "payroll-view-team": false,
    "payroll-view-self": false,
    "payroll-add": false,
    "payroll-edit": false,
    "payroll-delete": false,
    "payroll-approve": false,
    "payroll-export": false,

    // Reports permissions - self only (project-related)
    "reports-view-all": false,
    "reports-view-team": false,
    "reports-view-self": true,
    "reports-add": false,
    "reports-edit": false,
    "reports-delete": false,
    "reports-export": false,

    // Notifications permissions - self only (project-related)
    "notifications-view-all": false,
    "notifications-view-team": false,
    "notifications-view-self": true,
    "notifications-add": false,
    "notifications-edit": false,
    "notifications-delete": false,
    "notifications-export": false,
  },
};

function mapToObject(maybeMap) {
  if (!maybeMap) return {};
  // Detect Mongoose Map (has get/set) and convert reliably, preserving false values
  if (
    typeof maybeMap.get === "function" &&
    typeof maybeMap.set === "function"
  ) {
    const obj = {};
    if (typeof maybeMap.forEach === "function") {
      maybeMap.forEach((v, k) => {
        obj[k] = v;
      });
      return obj;
    }
    if (typeof maybeMap.keys === "function") {
      for (const k of maybeMap.keys()) obj[k] = maybeMap.get(k);
      return obj;
    }
  }
  // Mongoose subdoc or other objects that expose toObject
  if (typeof maybeMap.toObject === "function") return maybeMap.toObject();
  // Native Map
  if (maybeMap instanceof Map) return Object.fromEntries(maybeMap);
  // Plain object
  if (typeof maybeMap === "object") return { ...maybeMap };
  return {};
}

/**
 * Middleware to check if user has specific permission
 * @param {string} permission - Permission to check (e.g., 'notifications-view-self')
 * @returns {Function} Express middleware
 */
const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      const userRole = req.user.role;
      const perms = await getUserPermissions(userRole);
      const hasPermission = perms && perms[permission] === true;

      if (!hasPermission) {
        // Log denied access attempt
        await AuditService.logAccessAttempt(
          req.user.id,
          req.originalUrl,
          permission,
          false,
          req
        );

        // Trigger security threat detection
        await AuditService.detectSecurityThreats(req.user.id, req);

        // Monitor for role escalation attempts
        await monitorRoleEscalation(req.user.id, permission, userRole, req);

        return res.status(403).json({
          error: "Access denied",
          message: `Insufficient permissions for ${permission}`,
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
};

/**
 * Get all permissions for a role (DB first, fallback to in-memory)
 * @param {string} role - User role
 * @returns {Object} Permissions object
 */
const getUserPermissions = async (role) => {
  const cacheKey = `permissions:${role}`;

  // Try cache first
  let permissions = await cacheService.get(cacheKey);
  if (permissions) {
    return permissions;
  }

  // Load from database
  const base = PERMISSIONS[role] || {};
  const roleDoc = await Role.findOne({ name: role }).select("permissions");

  if (roleDoc) {
    const fromDb = mapToObject(roleDoc.permissions);
    permissions = { ...base, ...fromDb };
  } else {
    permissions = base;
  }

  // Cache for 10 minutes (increased from 5 for better performance)
  await cacheService.set(cacheKey, permissions, 10 * 60 * 1000);

  return permissions;
};

/**
 * Check if user has specific permission
 * @param {string} role - User role
 * @param {string} permission - Permission to check
 * @returns {Promise<boolean>} Has permission
 */
const hasPermission = async (role, permission) => {
  const perms = await getUserPermissions(role);
  return perms && perms[permission] === true;
};

/**
 * Get scoping level for a resource based on user role
 * @param {string} role - User role
 * @param {string} resource - Resource name (e.g., 'notifications')
 * @returns {Promise<'all'|'team'|'self'|'none'>}
 */
const getScopeLevel = async (role, resource) => {
  const permissions = await getUserPermissions(role);
  if (permissions[`${resource}-view-all`]) return "all";
  if (permissions[`${resource}-view-team`]) return "team";
  if (permissions[`${resource}-view-self`]) return "self";
  return "none";
};

/**
 * Build MongoDB query filter based on user permissions and scope
 * @param {Object} user - User object with id, role, client, etc.
 * @param {string} resource - Resource name
 * @param {Object} baseQuery - Base query to extend
 * @returns {Object} MongoDB query object
 */
const buildScopeQuery = async (user, resource, baseQuery = {}) => {
  const scope = await getScopeLevel(user.role, resource);

  switch (scope) {
    case "all":
      return baseQuery;

    case "team":
      // For managers, show their team members' data (users who have this manager in reportingManagers)
      if (user.role === "manager") {
        const teamMembers = await User.find({
          reportingManagers: { $in: [user.id] },
        }).select("_id");
        const teamIds = teamMembers.map((m) => m._id);
        teamIds.push(user.id); // Include manager's own data

        return {
          ...baseQuery,
          $or: [
            { user: { $in: teamIds } },
            { assignedTo: { $in: teamIds } },
            { createdBy: { $in: teamIds } },
            { reportingManager: user.id }, // For tasks where manager is the reporting manager
            { _id: { $in: teamIds } }, // For user records themselves
          ],
        };
      }
      return { ...baseQuery, user: user.id };

    case "self":
      if (user.role === "client" && user.client) {
        // For client users, show only data related to their client and projects
        const clientQuery = {
          ...baseQuery,
          $or: [
            { user: user.id },
            { client: user.client },
            { assignedTo: user.id },
            { _id: user.id }, // For user record itself
          ],
        };

        // Add project-specific filtering if user has specific projects
        if (user.clientProjects && user.clientProjects.length > 0) {
          const activeProjects = user.clientProjects
            .filter((p) => p.isActive)
            .map((p) => p.projectId);

          if (activeProjects.length > 0) {
            clientQuery.$or.push({ projectId: { $in: activeProjects } });
          }
        }

        return clientQuery;
      }
      return {
        ...baseQuery,
        $or: [
          { user: user.id },
          { assignedTo: user.id },
          { createdBy: user.id },
          { _id: user.id }, // For user record itself
        ],
      };

    case "none":
    default:
      return { ...baseQuery, _id: null };
  }
};

/**
 * Get team member IDs for a manager (cached)
 * @param {string} managerId - Manager's user ID
 * @returns {Promise<Array<string>>} Array of team member IDs
 */
const getTeamMemberIds = async (managerId) => {
  const cacheKey = `team:${managerId}`;

  // Try cache first
  let teamIds = await cacheService.get(cacheKey);
  if (teamIds) {
    return teamIds;
  }

  // Use optimized database service for better performance
  const teamMembers = await databaseOptimizationService.getOptimizedTeamMembers(
    managerId,
    { limit: 100 } // Reasonable limit for team size
  );

  teamIds = teamMembers.map((m) => m._id.toString());
  teamIds.push(managerId); // Include manager

  // Cache for 5 minutes (increased for better performance)
  await cacheService.set(cacheKey, teamIds, 5 * 60 * 1000);

  return teamIds;
};

/**
 * Invalidate team cache for a manager
 * @param {string} managerId - Manager's user ID
 */
const invalidateTeamCache = async (managerId) => {
  await cacheService.delete(`team:${managerId}`);
  // Also invalidate any caches that might reference this manager
  await cacheService.invalidatePattern("team:*");
};

async function ensureDefaultRolesSeeded() {
  const names = Object.keys(PERMISSIONS);
  for (const name of names) {
    const exists = await Role.findOne({ name }).select("_id");
    if (!exists) {
      await Role.create({ name, permissions: PERMISSIONS[name] });
    }
  }
}

/**
 * Invalidate permission cache for a role
 * @param {string} role - Role name to invalidate
 */
const invalidatePermissionCache = async (role) => {
  if (role) {
    await cacheService.delete(`permissions:${role}`);
    await cacheService.intelligentInvalidation("role", role);
  } else {
    // Invalidate all permission caches
    await cacheService.invalidatePattern("permissions:*");
    await cacheService.intelligentInvalidation("permission", "all");
  }
};

/**
 * Check multiple permissions at once
 * @param {string} role - User role
 * @param {Array<string>} permissions - Array of permissions to check
 * @returns {Promise<Object>} Object with permission results
 */
const checkMultiplePermissions = async (role, permissions) => {
  const userPerms = await getUserPermissions(role);
  const results = {};

  for (const permission of permissions) {
    results[permission] = userPerms && userPerms[permission] === true;
  }

  return results;
};

/**
 * Get available actions for a resource based on user role (cached)
 * @param {string} role - User role
 * @param {string} resource - Resource name
 * @returns {Promise<Array<string>>} Available actions
 */
const getAvailableActions = async (role, resource) => {
  const cacheKey = `actions:${role}:${resource}`;

  // Try cache first
  let actions = await cacheService.get(cacheKey);
  if (actions) {
    return actions;
  }

  const permissions = await getUserPermissions(role);
  actions = [];

  const actionTypes = ["view", "add", "edit", "delete", "export", "approve"];

  for (const action of actionTypes) {
    const permKey = `${resource}-${action}`;
    if (permissions[permKey] === true) {
      actions.push(action);
    }

    // Check for scoped view permissions
    if (action === "view") {
      const scopes = [];
      if (permissions[`${resource}-view-all`]) scopes.push("all");
      if (permissions[`${resource}-view-team`]) scopes.push("team");
      if (permissions[`${resource}-view-self`]) scopes.push("self");
      if (scopes.length > 0) {
        actions.push({ action: "view", scopes });
      }
    }
  }

  // Cache for 10 minutes
  await cacheService.set(cacheKey, actions, 10 * 60 * 1000);

  return actions;
};

/**
 * Check if user can access specific client data
 * @param {Object} user - User object
 * @param {string} clientId - Client ID to check access for
 * @returns {boolean} Can access client data
 */
const canAccessClientData = (user, clientId) => {
  if (user.role === "admin") return true;
  if (
    user.role === "client" &&
    user.client &&
    user.client.toString() === clientId
  )
    return true;
  return false;
};

/**
 * Check if user can access specific project data
 * @param {Object} user - User object
 * @param {string} projectId - Project ID to check access for
 * @returns {boolean} Can access project data
 */
const canAccessProjectData = (user, projectId) => {
  if (user.role === "admin") return true;
  if (user.role === "manager") return true; // Managers can access all projects

  if (user.role === "client" && user.clientProjects) {
    return user.clientProjects.some(
      (p) => p.projectId === projectId && p.isActive
    );
  }

  return false;
};

/**
 * Build client-specific query filter
 * @param {Object} user - User object
 * @param {Object} baseQuery - Base query to extend
 * @returns {Object} MongoDB query object
 */
const buildClientScopeQuery = (user, baseQuery = {}) => {
  if (user.role === "admin") {
    return baseQuery;
  }

  if (user.role === "client" && user.client) {
    const query = {
      ...baseQuery,
      client: user.client,
    };

    // Add project filtering if user has specific projects
    if (user.clientProjects && user.clientProjects.length > 0) {
      const activeProjects = user.clientProjects
        .filter((p) => p.isActive)
        .map((p) => p.projectId);

      if (activeProjects.length > 0) {
        query.projectId = { $in: activeProjects };
      }
    }

    return query;
  }

  return baseQuery;
};

/**
 * Preload permissions for frequently accessed roles
 * @param {Array<string>} roles - Roles to preload
 */
const preloadFrequentPermissions = async (
  roles = ["admin", "manager", "employee", "client"]
) => {
  const operations = roles.map((role) => ({
    operation: "preload",
    role,
  }));

  for (const role of roles) {
    try {
      await getUserPermissions(role);
      console.log(`Preloaded permissions for role: ${role}`);
    } catch (error) {
      console.error(`Failed to preload permissions for role ${role}:`, error);
    }
  }
};

/**
 * Batch permission checks for multiple roles and permissions
 * @param {Array} checks - Array of {role, permission} objects
 * @returns {Promise<Object>} Results object
 */
const batchPermissionChecks = async (checks) => {
  const results = {};
  const rolePermissions = {};

  // Group checks by role to minimize database queries
  for (const check of checks) {
    if (!rolePermissions[check.role]) {
      rolePermissions[check.role] = await getUserPermissions(check.role);
    }

    const key = `${check.role}:${check.permission}`;
    results[key] = rolePermissions[check.role][check.permission] === true;
  }

  return results;
};

/**
 * Get optimized scope query with caching
 * @param {Object} user - User object
 * @param {string} resource - Resource name
 * @param {Object} baseQuery - Base query
 * @returns {Promise<Object>} Optimized query
 */
const getOptimizedScopeQuery = async (
  user,
  resource,
  baseQuery = {},
  options = {}
) => {
  const cacheKey = `scope:${user.id}:${resource}:${JSON.stringify(
    baseQuery
  )}:${JSON.stringify(options)}`;

  // Try cache first for complex scope queries
  let result = await cacheService.get(cacheKey);
  if (result) {
    return result;
  }

  // Use aggregation pipeline for complex queries with joins
  if (options.useAggregation) {
    result = databaseOptimizationService.buildOptimizedScopeQuery(
      user,
      resource,
      baseQuery,
      options
    );
  } else {
    result = await buildScopeQuery(user, resource, baseQuery);
  }

  // Cache scope queries for 3 minutes (shorter than permissions)
  await cacheService.set(cacheKey, result, 3 * 60 * 1000);

  return result;
};

/**
 * Warm up cache with frequently accessed data
 */
const warmUpCache = async () => {
  try {
    console.log("Warming up permission cache...");

    // Preload default role permissions
    await preloadFrequentPermissions();

    // Preload common team structures (top 10 managers)
    const managers = await User.find({ role: "manager", isActive: true })
      .limit(10)
      .select("_id")
      .lean();

    for (const manager of managers) {
      await getTeamMemberIds(manager._id.toString());
    }

    console.log("Cache warm-up completed");
  } catch (error) {
    console.error("Cache warm-up failed:", error);
  }
};

/**
 * Get cache performance metrics
 */
const getCacheMetrics = async () => {
  return await cacheService.getStats();
};

/**
 * Optimize database queries with proper indexing hints
 * @param {Object} query - MongoDB query
 * @param {string} collection - Collection name
 * @returns {Object} Optimized query with hints
 */
const optimizeQuery = (query, collection) => {
  const hints = {
    users: { role: 1, isActive: 1, reportingManagers: 1 },
    roles: { name: 1, isActive: 1 },
    auditlogs: { createdAt: -1, userId: 1, action: 1 },
  };

  return {
    ...query,
    hint: hints[collection] || {},
  };
};

module.exports = {
  requirePermission,
  getUserPermissions,
  hasPermission,
  getScopeLevel,
  buildScopeQuery,
  getTeamMemberIds,
  invalidatePermissionCache,
  invalidateTeamCache,
  checkMultiplePermissions,
  getAvailableActions,
  canAccessClientData,
  canAccessProjectData,
  buildClientScopeQuery,
  PERMISSIONS,
  ensureDefaultRolesSeeded,

  // New optimized functions
  preloadFrequentPermissions,
  batchPermissionChecks,
  getOptimizedScopeQuery,
  warmUpCache,
  getCacheMetrics,
  optimizeQuery,

  // Database optimization service access
  databaseOptimizationService,
};
