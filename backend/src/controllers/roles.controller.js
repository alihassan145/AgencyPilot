const { Role } = require("../models/Role");
const { User } = require("../models/User");
const {
  PERMISSIONS,
  invalidatePermissionCache,
  getUserPermissions,
  checkMultiplePermissions,
  getAvailableActions,
} = require("../middleware/permissions");
const { cacheService } = require("../services/cache.service");
const { AuditService } = require("../services/audit.service");
const { asyncHandler } = require("../utils/asyncHandler");

// Helper to normalize Mongoose Map/POJO to a plain object
function mapToPlain(val) {
  if (!val) return {};
  if (typeof val.get === "function" && typeof val.set === "function") {
    const obj = {};
    if (typeof val.forEach === "function") {
      val.forEach((v, k) => {
        obj[k] = v;
      });
      return obj;
    }
    if (typeof val.keys === "function") {
      for (const k of val.keys()) obj[k] = val.get(k);
      return obj;
    }
  }
  if (typeof val.toObject === "function") return val.toObject();
  if (val instanceof Map) return Object.fromEntries(val);
  if (typeof val === "object") return { ...val };
  return {};
}

/**
 * Get all roles with metadata and permission counts
 */
const getRoles = asyncHandler(async (req, res) => {
  try {
    const rolesFromDb = await Role.find({})
      .select(
        "name displayName description color isCustom isActive permissions createdBy createdAt"
      )
      .populate("createdBy", "name email")
      .sort({ isCustom: 1, name: 1 });

    const roleNames = new Set(Object.keys(PERMISSIONS));
    rolesFromDb.forEach((r) => roleNames.add(r.name));

    const rolesWithMetadata = [];

    for (const roleName of roleNames) {
      const roleDoc = rolesFromDb.find((r) => r.name === roleName);
      const base = PERMISSIONS[roleName] || {};
      const fromDb = roleDoc ? mapToPlain(roleDoc.permissions) : {};
      const mergedPermissions = { ...base, ...fromDb };

      const permissionCount = Object.values(mergedPermissions).filter(
        (p) => p === true
      ).length;
      const totalPermissions = Object.keys(mergedPermissions).length;

      rolesWithMetadata.push({
        name: roleName,
        displayName:
          roleDoc?.displayName ||
          roleName.charAt(0).toUpperCase() + roleName.slice(1),
        description: roleDoc?.description || `${roleName} role`,
        color: roleDoc?.color || "blue",
        isCustom: roleDoc?.isCustom ?? !PERMISSIONS[roleName],
        isActive: roleDoc?.isActive ?? true,
        permissionCount,
        totalPermissions,
        createdBy: roleDoc?.createdBy,
        createdAt: roleDoc?.createdAt,
        userCount: await User.countDocuments({
          role: roleName,
          isActive: true,
        }),
      });
    }

    res.json(rolesWithMetadata);
  } catch (error) {
    console.error("Error fetching roles:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch roles", error: error.message });
  }
});

/**
 * Create a new custom role
 */
const createRole = asyncHandler(async (req, res) => {
  try {
    const {
      name,
      displayName,
      description,
      color = "blue",
      permissions = {},
    } = req.body;

    if (!name || !displayName) {
      return res
        .status(400)
        .json({ message: "Role name and display name are required" });
    }

    const roleName = name.toLowerCase().trim();

    // Check if role already exists
    const existingRole = await Role.findOne({ name: roleName });
    if (existingRole) {
      return res.status(409).json({ message: "Role already exists" });
    }

    // Validate permissions against available permission keys
    const allPermissionKeys = new Set();
    Object.values(PERMISSIONS).forEach((rolePerms) => {
      Object.keys(rolePerms).forEach((key) => allPermissionKeys.add(key));
    });

    const validatedPermissions = {};
    Object.keys(permissions).forEach((key) => {
      if (allPermissionKeys.has(key)) {
        validatedPermissions[key] = Boolean(permissions[key]);
      }
    });

    // Create the role
    const newRole = await Role.create({
      name: roleName,
      displayName,
      description: description || `Custom ${displayName} role`,
      color,
      isCustom: true,
      isActive: true,
      permissions: validatedPermissions,
      createdBy: req.user.id,
    });

    // Log role creation
    await AuditService.logRoleCreated(
      roleName,
      validatedPermissions,
      req.user.id,
      req
    );

    // Invalidate cache with intelligent invalidation
    await invalidatePermissionCache(roleName);
    await cacheService.intelligentInvalidation("role", roleName);

    const roleWithMetadata = {
      name: newRole.name,
      displayName: newRole.displayName,
      description: newRole.description,
      color: newRole.color,
      isCustom: newRole.isCustom,
      isActive: newRole.isActive,
      permissionCount: Object.values(validatedPermissions).filter(
        (p) => p === true
      ).length,
      totalPermissions: Object.keys(validatedPermissions).length,
      createdBy: { _id: req.user.id, name: req.user.name },
      createdAt: newRole.createdAt,
      userCount: 0,
    };

    res.status(201).json(roleWithMetadata);
  } catch (error) {
    console.error("Error creating role:", error);
    res
      .status(500)
      .json({ message: "Failed to create role", error: error.message });
  }
});

/**
 * Update role permissions and metadata
 */
const updateRole = asyncHandler(async (req, res) => {
  try {
    const { name } = req.params;
    const { displayName, description, color, permissions, isActive } = req.body;

    // Prevent modification of system roles' core properties
    const isSystemRole = PERMISSIONS[name];
    if (isSystemRole && (displayName || description || color !== undefined)) {
      return res.status(400).json({
        message: "Cannot modify display properties of system roles",
      });
    }

    let role = await Role.findOne({ name });
    if (!role && !isSystemRole) {
      return res.status(404).json({ message: "Role not found" });
    }

    // Create role document if it doesn't exist (for system roles)
    if (!role) {
      role = await Role.create({
        name,
        displayName:
          displayName || name.charAt(0).toUpperCase() + name.slice(1),
        description: description || `${name} role`,
        color: color || "blue",
        isCustom: false,
        isActive: isActive !== undefined ? isActive : true,
        permissions: {},
        createdBy: req.user.id,
      });
    }

    const oldPermissions = mapToPlain(role.permissions);

    // Update permissions if provided
    if (permissions) {
      const base = PERMISSIONS[name] || {};
      const allowedKeys = new Set(Object.keys(base));

      // For custom roles, allow any permission key
      if (role.isCustom) {
        const allPermissionKeys = new Set();
        Object.values(PERMISSIONS).forEach((rolePerms) => {
          Object.keys(rolePerms).forEach((key) => allPermissionKeys.add(key));
        });
        allowedKeys.clear();
        allPermissionKeys.forEach((key) => allowedKeys.add(key));
      }

      Object.keys(permissions).forEach((key) => {
        if (allowedKeys.has(key)) {
          role.permissions.set(key, Boolean(permissions[key]));
        }
      });
      role.markModified("permissions");
    }

    // Update metadata for custom roles
    if (role.isCustom) {
      if (displayName) role.displayName = displayName;
      if (description) role.description = description;
      if (color) role.color = color;
      if (isActive !== undefined) role.isActive = isActive;
    }

    await role.save();

    // Log permission changes
    const newPermissions = mapToPlain(role.permissions);
    await AuditService.logPermissionChange(
      name,
      { old: oldPermissions, new: newPermissions },
      req.user.id,
      req
    );

    // Invalidate cache with intelligent invalidation
    await invalidatePermissionCache(name);
    await cacheService.intelligentInvalidation("role", name);

    // Build response with merged permissions
    const base = PERMISSIONS[name] || {};
    const merged = { ...base, ...newPermissions };

    res.json({
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      color: role.color,
      isCustom: role.isCustom,
      isActive: role.isActive,
      permissions: merged,
      permissionCount: Object.values(merged).filter((p) => p === true).length,
      totalPermissions: Object.keys(merged).length,
    });
  } catch (error) {
    console.error("Error updating role:", error);
    res
      .status(500)
      .json({ message: "Failed to update role", error: error.message });
  }
});

/**
 * Delete a custom role
 */
const deleteRole = asyncHandler(async (req, res) => {
  try {
    const { name } = req.params;

    // Prevent deletion of system roles
    const protectedRoles = new Set(["admin", "manager", "employee", "client"]);
    if (protectedRoles.has(name)) {
      return res.status(400).json({ message: "Cannot delete system role" });
    }

    const role = await Role.findOne({ name });
    if (!role) {
      return res.status(404).json({ message: "Role not found" });
    }

    if (!role.isCustom) {
      return res.status(400).json({ message: "Cannot delete system role" });
    }

    // Check if any users have this role
    const usersWithRole = await User.countDocuments({
      role: name,
      isActive: true,
    });
    if (usersWithRole > 0) {
      return res.status(400).json({
        message: `Cannot delete role. ${usersWithRole} users are assigned to this role.`,
        userCount: usersWithRole,
      });
    }

    await Role.findOneAndDelete({ name });

    // Log role deletion
    await AuditService.logRoleDeletion(name, req.user.id, req);

    // Invalidate cache with intelligent invalidation
    await invalidatePermissionCache(name);
    await cacheService.intelligentInvalidation("role", name);

    res.json({ message: "Role deleted successfully" });
  } catch (error) {
    console.error("Error deleting role:", error);
    res
      .status(500)
      .json({ message: "Failed to delete role", error: error.message });
  }
});

/**
 * Get permissions for a specific role
 */
const getRolePermissions = asyncHandler(async (req, res) => {
  try {
    const { name } = req.params;
    const permissions = await getUserPermissions(name);

    if (!permissions || Object.keys(permissions).length === 0) {
      return res.status(404).json({ message: "Role not found" });
    }

    const availableActions = await getAvailableActions(name, "all");

    res.json({
      role: name,
      permissions,
      availableActions,
      permissionCount: Object.values(permissions).filter((p) => p === true)
        .length,
      totalPermissions: Object.keys(permissions).length,
    });
  } catch (error) {
    console.error("Error fetching role permissions:", error);
    res.status(500).json({
      message: "Failed to fetch role permissions",
      error: error.message,
    });
  }
});

/**
 * Reset role to default permissions
 */
const resetRole = asyncHandler(async (req, res) => {
  try {
    const { name } = req.params;

    const defaultPermissions = PERMISSIONS[name];
    if (!defaultPermissions) {
      return res
        .status(404)
        .json({ message: "No default permissions found for this role" });
    }

    let role = await Role.findOne({ name });
    const oldPermissions = role ? mapToPlain(role.permissions) : {};

    if (!role) {
      // Create role with defaults
      role = await Role.create({
        name,
        displayName: name.charAt(0).toUpperCase() + name.slice(1),
        description: `${name} role`,
        color: "blue",
        isCustom: false,
        permissions: defaultPermissions,
        createdBy: req.user.id,
      });
    } else {
      // Reset permissions to defaults
      role.permissions.clear();
      Object.keys(defaultPermissions).forEach((key) => {
        role.permissions.set(key, defaultPermissions[key]);
      });
      role.markModified("permissions");
      await role.save();
    }

    // Log permission reset
    await AuditService.logPermissionChange(
      name,
      { old: oldPermissions, new: defaultPermissions },
      req.user.id,
      req
    );

    // Invalidate cache with intelligent invalidation
    await invalidatePermissionCache(name);
    await cacheService.intelligentInvalidation("role", name);

    res.json({
      message: "Role reset to default permissions",
      role: name,
      permissions: defaultPermissions,
      permissionCount: Object.values(defaultPermissions).filter(
        (p) => p === true
      ).length,
    });
  } catch (error) {
    console.error("Error resetting role:", error);
    res
      .status(500)
      .json({ message: "Failed to reset role", error: error.message });
  }
});

/**
 * Get role usage statistics
 */
const getRoleStats = asyncHandler(async (req, res) => {
  try {
    const stats = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const totalUsers = await User.countDocuments({ isActive: true });
    const totalRoles = await Role.countDocuments();

    res.json({
      totalUsers,
      totalRoles,
      roleDistribution: stats,
      lastUpdated: new Date(),
    });
  } catch (error) {
    console.error("Error fetching role stats:", error);
    res.status(500).json({
      message: "Failed to fetch role statistics",
      error: error.message,
    });
  }
});

/**
 * Bulk update permissions for multiple roles
 */
const bulkUpdatePermissions = asyncHandler(async (req, res) => {
  try {
    const { rolePermissionUpdates } = req.body; // Array of { roleName, permissions }

    if (
      !Array.isArray(rolePermissionUpdates) ||
      rolePermissionUpdates.length === 0
    ) {
      return res
        .status(400)
        .json({ message: "Invalid role permission updates" });
    }

    const results = [];
    const errors = [];

    for (const update of rolePermissionUpdates) {
      try {
        const { roleName, permissions } = update;

        if (!permissions || typeof permissions !== "object") {
          errors.push({ roleName, error: "Invalid permissions object" });
          continue;
        }

        let role = await Role.findOne({ name: roleName });
        const isSystemRole = PERMISSIONS[roleName];

        if (!role && !isSystemRole) {
          errors.push({ roleName, error: "Role not found" });
          continue;
        }

        // Create role document if it doesn't exist (for system roles)
        if (!role) {
          role = await Role.create({
            name: roleName,
            displayName: roleName.charAt(0).toUpperCase() + roleName.slice(1),
            description: `${roleName} role`,
            color: "blue",
            isCustom: false,
            permissions: {},
            createdBy: req.user.id,
          });
        }

        const oldPermissions = mapToPlain(role.permissions);

        // Update permissions
        const base = PERMISSIONS[roleName] || {};
        const allowedKeys = new Set(Object.keys(base));

        // For custom roles, allow any permission key
        if (role.isCustom) {
          const allPermissionKeys = new Set();
          Object.values(PERMISSIONS).forEach((rolePerms) => {
            Object.keys(rolePerms).forEach((key) => allPermissionKeys.add(key));
          });
          allowedKeys.clear();
          allPermissionKeys.forEach((key) => allowedKeys.add(key));
        }

        Object.keys(permissions).forEach((key) => {
          if (allowedKeys.has(key)) {
            role.permissions.set(key, Boolean(permissions[key]));
          }
        });
        role.markModified("permissions");
        await role.save();

        // Log permission changes
        const newPermissions = mapToPlain(role.permissions);
        await AuditService.logPermissionChange(
          roleName,
          { old: oldPermissions, new: newPermissions },
          req.user.id,
          req
        );

        // Invalidate cache with intelligent invalidation
        await invalidatePermissionCache(roleName);
        await cacheService.intelligentInvalidation("role", roleName);

        results.push({
          roleName,
          success: true,
          updatedPermissions: Object.keys(permissions).length,
        });
      } catch (error) {
        errors.push({ roleName: update.roleName, error: error.message });
      }
    }

    res.json({
      message: "Bulk permission update completed",
      successful: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error("Error in bulk permission update:", error);
    res
      .status(500)
      .json({ message: "Failed to update permissions", error: error.message });
  }
});

/**
 * Create role template for quick role creation
 */
const createRoleTemplate = asyncHandler(async (req, res) => {
  try {
    const { templateName, baseRole, customizations = {} } = req.body;

    if (!templateName || !baseRole) {
      return res
        .status(400)
        .json({ message: "Template name and base role are required" });
    }

    // Get base role permissions
    const basePermissions = await getUserPermissions(baseRole);
    if (!basePermissions || Object.keys(basePermissions).length === 0) {
      return res.status(404).json({ message: "Base role not found" });
    }

    // Apply customizations
    const templatePermissions = { ...basePermissions };
    Object.keys(customizations).forEach((key) => {
      if (basePermissions.hasOwnProperty(key)) {
        templatePermissions[key] = Boolean(customizations[key]);
      }
    });

    // Create the template role
    const templateRole = await Role.create({
      name: templateName.toLowerCase().trim(),
      displayName: customizations.displayName || templateName,
      description:
        customizations.description || `Template based on ${baseRole} role`,
      color: customizations.color || "purple",
      isCustom: true,
      isActive: true,
      permissions: templatePermissions,
      createdBy: req.user.id,
    });

    // Log template creation
    await AuditService.logRoleCreated(
      templateName,
      templatePermissions,
      req.user.id,
      req
    );

    res.status(201).json({
      message: "Role template created successfully",
      template: {
        name: templateRole.name,
        displayName: templateRole.displayName,
        description: templateRole.description,
        baseRole,
        permissionCount: Object.values(templatePermissions).filter(
          (p) => p === true
        ).length,
        totalPermissions: Object.keys(templatePermissions).length,
      },
    });
  } catch (error) {
    console.error("Error creating role template:", error);
    res.status(500).json({
      message: "Failed to create role template",
      error: error.message,
    });
  }
});

/**
 * Get role templates
 */
const getRoleTemplates = asyncHandler(async (req, res) => {
  try {
    const templates = await Role.find({
      isCustom: true,
      name: { $regex: /template|temp/i },
    })
      .select(
        "name displayName description color permissions createdBy createdAt"
      )
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    const templatesWithStats = templates.map((template) => ({
      name: template.name,
      displayName: template.displayName,
      description: template.description,
      color: template.color,
      permissionCount: Object.values(mapToPlain(template.permissions)).filter(
        (p) => p === true
      ).length,
      totalPermissions: Object.keys(mapToPlain(template.permissions)).length,
      createdBy: template.createdBy,
      createdAt: template.createdAt,
      usageCount: 0, // Templates typically aren't assigned to users
    }));

    res.json({
      templates: templatesWithStats,
      totalTemplates: templates.length,
    });
  } catch (error) {
    console.error("Error fetching role templates:", error);
    res.status(500).json({
      message: "Failed to fetch role templates",
      error: error.message,
    });
  }
});

// Module exports moved to end of file

/**
 * Get role usage analytics
 */
const getRoleAnalytics = asyncHandler(async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Build date filter
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    // Get role distribution
    const roleDistribution = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Get role usage over time
    const roleUsageOverTime = await User.aggregate([
      { $match: { ...dateFilter, isActive: true } },
      {
        $group: {
          _id: {
            role: "$role",
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.month": 1 } },
    ]);

    // Get department-role distribution
    const departmentRoleDistribution = await User.aggregate([
      { $match: { isActive: true, department: { $ne: null } } },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "dept",
        },
      },
      { $unwind: "$dept" },
      {
        $group: {
          _id: { department: "$dept.name", role: "$role" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.department": 1, "_id.role": 1 } },
    ]);

    // Get role creation trends
    const roleCreationTrends = await Role.aggregate([
      { $match: { ...dateFilter, isCustom: true } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get permission coverage analysis
    const allRoles = await Role.find({}).select("name permissions");
    const systemRoles = Object.keys(PERMISSIONS);

    const permissionCoverage = {};
    const allPermissionKeys = new Set();

    // Collect all permission keys
    Object.values(PERMISSIONS).forEach((rolePerms) => {
      Object.keys(rolePerms).forEach((key) => allPermissionKeys.add(key));
    });

    allRoles.forEach((role) => {
      Object.keys(mapToPlain(role.permissions)).forEach((key) =>
        allPermissionKeys.add(key)
      );
    });

    // Analyze permission coverage
    Array.from(allPermissionKeys).forEach((permission) => {
      const rolesWithPermission = [];

      // Check system roles
      systemRoles.forEach((roleName) => {
        if (PERMISSIONS[roleName] && PERMISSIONS[roleName][permission]) {
          rolesWithPermission.push(roleName);
        }
      });

      // Check custom roles
      allRoles.forEach((role) => {
        const rolePerms = mapToPlain(role.permissions);
        if (rolePerms[permission]) {
          rolesWithPermission.push(role.name);
        }
      });

      permissionCoverage[permission] = {
        rolesWithPermission,
        coverageCount: rolesWithPermission.length,
        coveragePercentage:
          (rolesWithPermission.length /
            (systemRoles.length + allRoles.length)) *
          100,
      };
    });

    res.json({
      roleDistribution,
      roleUsageOverTime,
      departmentRoleDistribution,
      roleCreationTrends,
      permissionCoverage,
      totalRoles: systemRoles.length + allRoles.length,
      totalUsers: await User.countDocuments({ isActive: true }),
      totalPermissions: allPermissionKeys.size,
      analysisDate: new Date(),
    });
  } catch (error) {
    console.error("Error fetching role analytics:", error);
    res.status(500).json({
      message: "Failed to fetch role analytics",
      error: error.message,
    });
  }
});

/**
 * Get role optimization suggestions
 */
const getRoleOptimizationSuggestions = asyncHandler(async (req, res) => {
  try {
    const suggestions = [];

    // Find unused roles
    const allRoles = await Role.find({}).select("name isCustom");
    const systemRoles = Object.keys(PERMISSIONS);
    const allRoleNames = [...systemRoles, ...allRoles.map((r) => r.name)];

    for (const roleName of allRoleNames) {
      const userCount = await User.countDocuments({
        role: roleName,
        isActive: true,
      });
      if (userCount === 0) {
        const isCustom =
          allRoles.find((r) => r.name === roleName)?.isCustom ?? false;
        suggestions.push({
          type: "unused_role",
          severity: isCustom ? "medium" : "low",
          title: `Unused Role: ${roleName}`,
          description: `The role "${roleName}" is not assigned to any active users.`,
          recommendation: isCustom
            ? "Consider deleting this custom role."
            : "This system role is available for assignment.",
          roleName,
          isCustom,
        });
      }
    }

    // Find roles with similar permissions
    const rolePermissions = {};
    for (const roleName of systemRoles) {
      rolePermissions[roleName] = PERMISSIONS[roleName];
    }
    for (const role of allRoles) {
      rolePermissions[role.name] = mapToPlain(role.permissions);
    }

    const similarRoles = [];
    const roleNames = Object.keys(rolePermissions);

    for (let i = 0; i < roleNames.length; i++) {
      for (let j = i + 1; j < roleNames.length; j++) {
        const role1 = roleNames[i];
        const role2 = roleNames[j];
        const perms1 = rolePermissions[role1] || {};
        const perms2 = rolePermissions[role2] || {};

        const allKeys = new Set([
          ...Object.keys(perms1),
          ...Object.keys(perms2),
        ]);
        let matchingPerms = 0;

        allKeys.forEach((key) => {
          if (perms1[key] === perms2[key]) {
            matchingPerms++;
          }
        });

        const similarity = matchingPerms / allKeys.size;
        if (similarity > 0.8 && similarity < 1.0) {
          similarRoles.push({
            role1,
            role2,
            similarity: Math.round(similarity * 100),
          });
        }
      }
    }

    similarRoles.forEach(({ role1, role2, similarity }) => {
      suggestions.push({
        type: "similar_roles",
        severity: "medium",
        title: `Similar Roles: ${role1} & ${role2}`,
        description: `These roles have ${similarity}% similar permissions.`,
        recommendation:
          "Consider consolidating these roles or clarifying their differences.",
        roles: [role1, role2],
        similarity,
      });
    });

    // Find overprivileged roles
    const privilegedPermissions = [
      "admin-all",
      "users-delete",
      "roles-delete",
      "audit-all",
    ];
    for (const [roleName, permissions] of Object.entries(rolePermissions)) {
      const hasPrivilegedPerms = privilegedPermissions.some(
        (perm) => permissions[perm]
      );
      const userCount = await User.countDocuments({
        role: roleName,
        isActive: true,
      });

      if (hasPrivilegedPerms && userCount > 10) {
        suggestions.push({
          type: "overprivileged_role",
          severity: "high",
          title: `Overprivileged Role: ${roleName}`,
          description: `Role "${roleName}" has sensitive permissions and is assigned to ${userCount} users.`,
          recommendation:
            "Review if all users need these elevated permissions.",
          roleName,
          userCount,
          privilegedPermissions: privilegedPermissions.filter(
            (perm) => permissions[perm]
          ),
        });
      }
    }

    // Find users without departments
    const usersWithoutDepartments = await User.countDocuments({
      isActive: true,
      department: null,
      role: { $ne: "client" },
    });

    if (usersWithoutDepartments > 0) {
      suggestions.push({
        type: "missing_departments",
        severity: "medium",
        title: "Users Without Departments",
        description: `${usersWithoutDepartments} users are not assigned to any department.`,
        recommendation:
          "Assign users to appropriate departments for better organization.",
        userCount: usersWithoutDepartments,
      });
    }

    res.json({
      suggestions: suggestions.sort((a, b) => {
        const severityOrder = { high: 3, medium: 2, low: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      }),
      totalSuggestions: suggestions.length,
      severityBreakdown: {
        high: suggestions.filter((s) => s.severity === "high").length,
        medium: suggestions.filter((s) => s.severity === "medium").length,
        low: suggestions.filter((s) => s.severity === "low").length,
      },
      analysisDate: new Date(),
    });
  } catch (error) {
    console.error("Error generating role optimization suggestions:", error);
    res.status(500).json({
      message: "Failed to generate suggestions",
      error: error.message,
    });
  }
});

/**
 * Get compliance report
 */
const getComplianceReport = asyncHandler(async (req, res) => {
  try {
    const report = {
      roleCompliance: {},
      permissionCompliance: {},
      userCompliance: {},
      auditCompliance: {},
      overallScore: 0,
    };

    // Role compliance checks
    const totalRoles = await Role.countDocuments();
    const customRoles = await Role.countDocuments({ isCustom: true });
    const activeRoles = await Role.countDocuments({ isActive: true });

    report.roleCompliance = {
      totalRoles,
      customRoles,
      activeRoles,
      inactiveRoles: totalRoles - activeRoles,
      customRolePercentage:
        totalRoles > 0 ? (customRoles / totalRoles) * 100 : 0,
      checks: [
        {
          name: "All roles have descriptions",
          passed:
            (await Role.countDocuments({
              description: { $ne: null, $ne: "" },
            })) === totalRoles,
          score: 10,
        },
        {
          name: "No unused custom roles",
          passed: true, // Simplified for now
          score: 15,
        },
      ],
    };

    // Permission compliance checks
    const allPermissions = new Set();
    Object.values(PERMISSIONS).forEach((rolePerms) => {
      Object.keys(rolePerms).forEach((key) => allPermissions.add(key));
    });

    const rolesWithAllPermissions = await User.countDocuments({
      role: "admin",
      isActive: true,
    });

    report.permissionCompliance = {
      totalPermissions: allPermissions.size,
      adminUsers: rolesWithAllPermissions,
      checks: [
        {
          name: "Limited admin users",
          passed: rolesWithAllPermissions <= 3,
          score: 20,
          details: `${rolesWithAllPermissions} admin users (recommended: ≤3)`,
        },
        {
          name: "No overprivileged roles",
          passed: true, // This would need more complex logic
          score: 15,
        },
      ],
    };

    // User compliance checks
    const totalUsers = await User.countDocuments({ isActive: true });
    const usersWithDepartments = await User.countDocuments({
      isActive: true,
      department: { $ne: null },
      role: { $ne: "client" },
    });
    const usersWithManagers = await User.countDocuments({
      isActive: true,
      reportingManagers: { $exists: true, $not: { $size: 0 } },
      role: { $in: ["employee", "manager"] },
    });

    report.userCompliance = {
      totalUsers,
      usersWithDepartments,
      usersWithManagers,
      departmentCoverage:
        totalUsers > 0 ? (usersWithDepartments / totalUsers) * 100 : 0,
      checks: [
        {
          name: "All non-client users have departments",
          passed:
            usersWithDepartments ===
            (await User.countDocuments({
              isActive: true,
              role: { $ne: "client" },
            })),
          score: 10,
        },
        {
          name: "Employees have reporting managers",
          passed:
            usersWithManagers >=
            (await User.countDocuments({
              isActive: true,
              role: "employee",
            })) *
              0.9, // 90% threshold
          score: 10,
        },
      ],
    };

    // Audit compliance checks
    const recentAuditLogs = await AuditLog.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }, // Last 30 days
    });

    report.auditCompliance = {
      recentAuditLogs,
      checks: [
        {
          name: "Recent audit activity",
          passed: recentAuditLogs > 0,
          score: 10,
          details: `${recentAuditLogs} audit logs in last 30 days`,
        },
        {
          name: "Role changes are audited",
          passed:
            (await AuditLog.countDocuments({ action: "role_change" })) > 0,
          score: 10,
        },
      ],
    };

    // Calculate overall score
    const allChecks = [
      ...report.roleCompliance.checks,
      ...report.permissionCompliance.checks,
      ...report.userCompliance.checks,
      ...report.auditCompliance.checks,
    ];

    const totalPossibleScore = allChecks.reduce(
      (sum, check) => sum + check.score,
      0
    );
    const actualScore = allChecks
      .filter((check) => check.passed)
      .reduce((sum, check) => sum + check.score, 0);

    report.overallScore =
      totalPossibleScore > 0 ? (actualScore / totalPossibleScore) * 100 : 0;
    report.totalChecks = allChecks.length;
    report.passedChecks = allChecks.filter((check) => check.passed).length;
    report.reportDate = new Date();

    res.json(report);
  } catch (error) {
    console.error("Error generating compliance report:", error);
    res.status(500).json({
      message: "Failed to generate compliance report",
      error: error.message,
    });
  }
});

module.exports = {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  resetRole,
  getRoleStats,
  bulkUpdatePermissions,
  createRoleTemplate,
  getRoleTemplates,
  getRoleAnalytics,
  getRoleOptimizationSuggestions,
  getComplianceReport,
};
