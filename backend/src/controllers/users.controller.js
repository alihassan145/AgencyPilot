const { User } = require("../models/User");
const { Department } = require("../models/Department");
const { Role } = require("../models/Role");
const { asyncHandler } = require("../utils/asyncHandler");
const { AuditService } = require("../services/audit.service");
const {
  invalidatePermissionCache,
  invalidateTeamCache,
} = require("../middleware/permissions");
const { cacheService } = require("../services/cache.service");
const bcrypt = require("bcryptjs");
const {
  validatePasswordStrength,
  generateSecurePassword,
} = require("../utils/passwordValidation");

const listUsers = asyncHandler(async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .populate("department reportingManagers client");
    res.json(users);
  } catch (error) {
    console.error("Error listing users:", error);
    res
      .status(500)
      .json({ message: "Failed to list users", error: error.message });
  }
});

const getMe = asyncHandler(async (req, res) => {
  try {
    const me = await User.findById(req.user.id)
      .select("-password")
      .populate("department reportingManagers client");
    res.json(me);
  } catch (error) {
    console.error("Error getting user profile:", error);
    res
      .status(500)
      .json({ message: "Failed to get user profile", error: error.message });
  }
});

/**
 * Update current user's profile (limited fields)
 */
const updateMe = asyncHandler(async (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;

    // Only allow updating specific fields for self-service
    const allowedUpdates = {};
    if (name) allowedUpdates.name = name;
    if (email) allowedUpdates.email = email;

    // Check if email is already taken by another user
    if (email) {
      const existingUser = await User.findOne({
        email,
        _id: { $ne: userId },
      });
      if (existingUser) {
        return res.status(400).json({
          message: "Email is already in use by another user",
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(userId, allowedUpdates, {
      new: true,
    })
      .select("-password")
      .populate("department reportingManagers client");

    // Log profile update
    await AuditService.logProfileUpdate(userId, allowedUpdates, req);

    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating user profile:", error);
    res
      .status(500)
      .json({ message: "Failed to update profile", error: error.message });
  }
});

const createUser = asyncHandler(async (req, res) => {
  try {
    const userData = req.body;

    // Check if user with email already exists
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User with this email already exists" });
    }

    // Validate role exists (support both old accessLevel format and new role format)
    let role = userData.role;
    if (!role && userData.accessLevel) {
      // Map old accessLevel to role for backward compatibility
      const roleMapping = {
        Admin: "admin",
        Manager: "manager",
        Employee: "employee",
        Client: "client",
      };
      role = roleMapping[userData.accessLevel] || "employee";
    }

    // Validate that the role exists in the system
    const roleExists = await Role.findOne({ name: role });
    if (
      !roleExists &&
      !["admin", "manager", "employee", "client"].includes(role)
    ) {
      return res.status(400).json({ message: "Invalid role specified" });
    }

    // Handle department lookup by name or ID
    let departmentId = null;
    if (userData.department) {
      if (typeof userData.department === "string") {
        const department = await Department.findOne({
          name: userData.department,
        });
        if (department) {
          departmentId = department._id;
        }
      } else {
        departmentId = userData.department;
      }
    }

    // Validate reporting managers exist
    let reportingManagers = [];
    if (
      userData.reportingManagers &&
      Array.isArray(userData.reportingManagers)
    ) {
      const validManagers = await User.find({
        _id: { $in: userData.reportingManagers },
        role: { $in: ["admin", "manager"] },
        isActive: true,
      }).select("_id");
      reportingManagers = validManagers.map((m) => m._id);
    }

    // Generate initial password or use provided one
    let initialPassword = userData.password || userData.initialPassword;
    let generatedPassword = null;

    if (!initialPassword) {
      initialPassword = generateSecurePassword(12);
      generatedPassword = initialPassword;
    } else {
      // Validate provided password strength
      const validation = validatePasswordStrength(initialPassword);
      if (!validation.isValid) {
        return res.status(400).json({
          message: "Initial password does not meet security requirements",
          errors: validation.errors,
          strength: validation.strength,
        });
      }
    }

    // Handle client projects for client users
    let clientProjects = [];
    if (role === "client" && userData.clientProjects) {
      clientProjects = userData.clientProjects.map((project) => ({
        projectId: project.projectId || project.id,
        projectName: project.projectName || project.name,
        isActive: project.isActive !== false,
      }));
    }

    const userPayload = {
      name: userData.name,
      email: userData.email,
      password: initialPassword,
      role: role,
      department: departmentId,
      reportingManagers: reportingManagers,
      client: userData.client || null,
      clientProjects: clientProjects,
      isActive: userData.status === "Active" || userData.isActive !== false,
      mustChangePassword: userData.mustChangePassword !== false, // Default to true
      createdBy: req.user.id,
    };

    // Create new user
    const newUser = await User.create(userPayload);

    // Log user creation
    await AuditService.logUserCreated(
      newUser._id,
      userPayload,
      req.user.id,
      req
    );

    const user = await User.findById(newUser._id)
      .select("-password")
      .populate("department reportingManagers client createdBy", "name email");

    const response = {
      ...user.toObject(),
    };

    // Only return generated password, not user-provided ones
    if (generatedPassword) {
      response.initialPassword = generatedPassword;
      response.note = "User must change password on first login";
    }

    res.status(201).json(response);
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({
      message: "Failed to create user",
      error: error.message,
    });
  }
});

// Helper function to generate initial password
function generateInitialPassword() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
  let password = "";
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

const updateUser = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const payload = { ...req.body };

    // Get current user for audit logging
    const currentUser = await User.findById(id).select("role name email");
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove password from payload (use separate endpoint for password changes)
    delete payload.password;

    // Handle role changes with validation and audit logging
    if (payload.role && payload.role !== currentUser.role) {
      // Validate new role exists
      const roleExists = await Role.findOne({ name: payload.role });
      if (
        !roleExists &&
        !["admin", "manager", "employee", "client"].includes(payload.role)
      ) {
        return res.status(400).json({ message: "Invalid role specified" });
      }

      // Prevent non-admins from changing roles to admin
      if (payload.role === "admin" && req.user.role !== "admin") {
        return res
          .status(403)
          .json({ message: "Only admins can assign admin role" });
      }

      // Log role change
      await AuditService.logRoleChange(
        id,
        currentUser.role,
        payload.role,
        req.user.id,
        req
      );
    }

    // Handle department lookup by name if department is provided
    if (payload.department && typeof payload.department === "string") {
      const department = await Department.findOne({ name: payload.department });
      if (department) {
        payload.department = department._id;
      } else {
        delete payload.department; // Remove invalid department
      }
    }

    // Validate reporting managers if provided
    if (payload.reportingManagers && Array.isArray(payload.reportingManagers)) {
      const validManagers = await User.find({
        _id: { $in: payload.reportingManagers },
        role: { $in: ["admin", "manager"] },
        isActive: true,
      }).select("_id");
      payload.reportingManagers = validManagers.map((m) => m._id);
    }

    // Handle client projects for client users
    if (payload.clientProjects && Array.isArray(payload.clientProjects)) {
      payload.clientProjects = payload.clientProjects.map((project) => ({
        projectId: project.projectId || project.id,
        projectName: project.projectName || project.name,
        isActive: project.isActive !== false,
      }));
    }

    // Handle accessLevel to role mapping for backward compatibility
    if (payload.accessLevel && !payload.role) {
      const roleMapping = {
        Admin: "admin",
        Manager: "manager",
        Employee: "employee",
        Client: "client",
      };
      payload.role = roleMapping[payload.accessLevel] || currentUser.role;
      delete payload.accessLevel;
    }

    const user = await User.findByIdAndUpdate(id, payload, { new: true })
      .select("-password")
      .populate("department reportingManagers client createdBy", "name email");

    // Invalidate relevant caches
    await cacheService.intelligentInvalidation("user", id);
    if (payload.reportingManagers || payload.role || payload.department) {
      await invalidateTeamCache();
    }

    res.json(user);
  } catch (error) {
    console.error("Error updating user:", error);
    res
      .status(500)
      .json({ message: "Failed to update user", error: error.message });
  }
});

const deleteUser = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    // Get user info for audit logging
    const user = await User.findById(id).select("name email role");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent deletion of the last admin
    if (user.role === "admin") {
      const adminCount = await User.countDocuments({
        role: "admin",
        isActive: true,
      });
      if (adminCount <= 1) {
        return res
          .status(400)
          .json({ message: "Cannot delete the last admin user" });
      }
    }

    await User.findByIdAndDelete(id);

    // Log user deletion
    await AuditService.logUserDeletion(id, user, req.user.id, req);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res
      .status(500)
      .json({ message: "Failed to delete user", error: error.message });
  }
});

/**
 * Reset user password (Admin only)
 */
const resetUserPassword = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword, mustChangePassword = true } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    let passwordToSet = newPassword;
    let generatedPassword = null;

    // Generate secure password if not provided
    if (!passwordToSet) {
      passwordToSet = generateSecurePassword(12);
      generatedPassword = passwordToSet;
    } else {
      // Validate provided password strength
      const validation = validatePasswordStrength(passwordToSet);
      if (!validation.isValid) {
        return res.status(400).json({
          message: "Password does not meet security requirements",
          errors: validation.errors,
          strength: validation.strength,
        });
      }
    }

    // Update user password
    user.password = passwordToSet;
    user.mustChangePassword = mustChangePassword;
    await user.save();

    // Log password reset
    await AuditService.logPasswordReset(id, req.user.id, req);

    const response = { message: "Password reset successfully" };
    if (generatedPassword) {
      response.newPassword = generatedPassword;
      response.note = "User must change password on next login";
    }

    res.json(response);
  } catch (error) {
    console.error("Error resetting password:", error);
    res
      .status(500)
      .json({ message: "Failed to reset password", error: error.message });
  }
});

/**
 * Bulk update user roles
 */
const bulkUpdateRoles = asyncHandler(async (req, res) => {
  try {
    const { userRoleUpdates } = req.body; // Array of { userId, newRole }

    if (!Array.isArray(userRoleUpdates) || userRoleUpdates.length === 0) {
      return res.status(400).json({ message: "Invalid user role updates" });
    }

    const results = [];
    const errors = [];

    for (const update of userRoleUpdates) {
      try {
        const { userId, newRole } = update;

        const user = await User.findById(userId);
        if (!user) {
          errors.push({ userId, error: "User not found" });
          continue;
        }

        // Validate role
        const roleExists = await Role.findOne({ name: newRole });
        if (
          !roleExists &&
          !["admin", "manager", "employee", "client"].includes(newRole)
        ) {
          errors.push({ userId, error: "Invalid role" });
          continue;
        }

        const oldRole = user.role;
        user.role = newRole;
        await user.save();

        // Invalidate caches for role change
        await cacheService.intelligentInvalidation("user", userId);
        await invalidateTeamCache();

        // Log role change
        await AuditService.logRoleChange(
          userId,
          oldRole,
          newRole,
          req.user.id,
          req
        );

        results.push({ userId, oldRole, newRole, success: true });
      } catch (error) {
        errors.push({ userId: update.userId, error: error.message });
      }
    }

    res.json({
      message: "Bulk role update completed",
      successful: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error("Error in bulk role update:", error);
    res
      .status(500)
      .json({ message: "Failed to update roles", error: error.message });
  }
});

/**
 * Get users by role
 */
const getUsersByRole = asyncHandler(async (req, res) => {
  try {
    const { role } = req.params;
    const { includeInactive = false } = req.query;

    const query = { role };
    if (!includeInactive) {
      query.isActive = true;
    }

    const users = await User.find(query)
      .select("-password")
      .populate("department reportingManagers client createdBy", "name email")
      .sort({ name: 1 });

    res.json({
      role,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Error getting users by role:", error);
    res
      .status(500)
      .json({ message: "Failed to get users by role", error: error.message });
  }
});

/**
 * Get user statistics
 */
const getUserStats = asyncHandler(async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const inactiveUsers = totalUsers - activeUsers;

    const roleDistribution = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const departmentDistribution = await User.aggregate([
      { $match: { department: { $ne: null } } },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "dept",
        },
      },
      { $unwind: "$dept" },
      { $group: { _id: "$dept.name", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const recentUsers = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("createdBy", "name email");

    res.json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      roleDistribution,
      departmentDistribution,
      recentUsers,
      lastUpdated: new Date(),
    });
  } catch (error) {
    console.error("Error getting user stats:", error);
    res
      .status(500)
      .json({ message: "Failed to get user statistics", error: error.message });
  }
});

/**
 * Get team members for a manager
 */
const getTeamMembers = asyncHandler(async (req, res) => {
  try {
    const { managerId } = req.params;

    // Verify manager exists and has appropriate role
    const manager = await User.findById(managerId);
    if (!manager) {
      return res.status(404).json({ message: "Manager not found" });
    }

    if (!["admin", "manager"].includes(manager.role)) {
      return res.status(400).json({ message: "User is not a manager" });
    }

    // Get team members (users who have this manager in reportingManagers)
    const teamMembers = await User.find({
      reportingManagers: { $in: [managerId] },
      isActive: true,
    })
      .select("-password")
      .populate("department reportingManagers", "name email")
      .sort({ name: 1 });

    // Get team statistics
    const teamStats = {
      totalMembers: teamMembers.length,
      roleDistribution: teamMembers.reduce((acc, member) => {
        acc[member.role] = (acc[member.role] || 0) + 1;
        return acc;
      }, {}),
      departmentDistribution: {},
    };

    // Calculate department distribution
    for (const member of teamMembers) {
      if (member.department) {
        const deptName = member.department.name || "Unknown";
        teamStats.departmentDistribution[deptName] =
          (teamStats.departmentDistribution[deptName] || 0) + 1;
      }
    }

    res.json({
      manager: {
        id: manager._id,
        name: manager.name,
        email: manager.email,
        role: manager.role,
      },
      teamMembers,
      teamStats,
    });
  } catch (error) {
    console.error("Error getting team members:", error);
    res
      .status(500)
      .json({ message: "Failed to get team members", error: error.message });
  }
});

/**
 * Assign team members to a manager
 */
const assignTeamMembers = asyncHandler(async (req, res) => {
  try {
    const { managerId } = req.params;
    const { userIds, replace = false } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: "User IDs array is required" });
    }

    // Verify manager exists and has appropriate role
    const manager = await User.findById(managerId);
    if (!manager) {
      return res.status(404).json({ message: "Manager not found" });
    }

    if (!["admin", "manager"].includes(manager.role)) {
      return res.status(400).json({ message: "User is not a manager" });
    }

    // Validate all users exist and are not managers themselves
    const users = await User.find({ _id: { $in: userIds }, isActive: true });
    if (users.length !== userIds.length) {
      return res
        .status(400)
        .json({ message: "Some users not found or inactive" });
    }

    const invalidUsers = users.filter((user) => user.role === "admin");
    if (invalidUsers.length > 0) {
      return res
        .status(400)
        .json({ message: "Cannot assign admin users to managers" });
    }

    let updatedCount = 0;

    for (const userId of userIds) {
      const user = await User.findById(userId);

      if (replace) {
        // Replace all reporting managers with just this manager
        user.reportingManagers = [managerId];
      } else {
        // Add manager if not already present
        if (!user.reportingManagers.includes(managerId)) {
          user.reportingManagers.push(managerId);
        }
      }

      await user.save();
      updatedCount++;

      // Log team assignment
      await AuditService.logTeamAssignment(userId, managerId, req.user.id, req);
    }

    res.json({
      message: `${updatedCount} users assigned to ${manager.name}`,
      managerId,
      assignedCount: updatedCount,
      mode: replace ? "replace" : "add",
    });
  } catch (error) {
    console.error("Error assigning team members:", error);
    res
      .status(500)
      .json({ message: "Failed to assign team members", error: error.message });
  }
});

/**
 * Get team hierarchy for the organization
 */
const getTeamHierarchy = asyncHandler(async (req, res) => {
  try {
    // Get all managers and admins
    const managers = await User.find({
      role: { $in: ["admin", "manager"] },
      isActive: true,
    })
      .select("name email role department")
      .populate("department", "name")
      .sort({ role: 1, name: 1 });

    const hierarchy = [];

    for (const manager of managers) {
      // Get team members for this manager
      const teamMembers = await User.find({
        reportingManagers: { $in: [manager._id] },
        isActive: true,
      })
        .select("name email role department")
        .populate("department", "name")
        .sort({ name: 1 });

      hierarchy.push({
        manager: {
          id: manager._id,
          name: manager.name,
          email: manager.email,
          role: manager.role,
          department: manager.department,
        },
        teamMembers: teamMembers.map((member) => ({
          id: member._id,
          name: member.name,
          email: member.email,
          role: member.role,
          department: member.department,
        })),
        teamSize: teamMembers.length,
      });
    }

    // Get users without managers
    const usersWithoutManagers = await User.find({
      reportingManagers: { $size: 0 },
      role: { $nin: ["admin"] },
      isActive: true,
    })
      .select("name email role department")
      .populate("department", "name")
      .sort({ name: 1 });

    res.json({
      hierarchy,
      usersWithoutManagers: usersWithoutManagers.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
      })),
      totalManagers: managers.length,
      totalUnassigned: usersWithoutManagers.length,
    });
  } catch (error) {
    console.error("Error getting team hierarchy:", error);
    res
      .status(500)
      .json({ message: "Failed to get team hierarchy", error: error.message });
  }
});

/**
 * Bulk department assignment
 */
const bulkAssignDepartments = asyncHandler(async (req, res) => {
  try {
    const { userDepartmentUpdates } = req.body; // Array of { userId, departmentId }

    if (
      !Array.isArray(userDepartmentUpdates) ||
      userDepartmentUpdates.length === 0
    ) {
      return res
        .status(400)
        .json({ message: "Invalid user department updates" });
    }

    const results = [];
    const errors = [];

    for (const update of userDepartmentUpdates) {
      try {
        const { userId, departmentId } = update;

        const user = await User.findById(userId);
        if (!user) {
          errors.push({ userId, error: "User not found" });
          continue;
        }

        // Validate department exists if provided
        if (departmentId) {
          const department = await Department.findById(departmentId);
          if (!department) {
            errors.push({ userId, error: "Department not found" });
            continue;
          }
        }

        const oldDepartment = user.department;
        user.department = departmentId || null;
        await user.save();

        // Log department assignment
        await AuditService.logDepartmentAssignment(
          userId,
          oldDepartment,
          departmentId,
          req.user.id,
          req
        );

        results.push({
          userId,
          oldDepartment,
          newDepartment: departmentId,
          success: true,
        });
      } catch (error) {
        errors.push({ userId: update.userId, error: error.message });
      }
    }

    res.json({
      message: "Bulk department assignment completed",
      successful: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error("Error in bulk department assignment:", error);
    res
      .status(500)
      .json({ message: "Failed to assign departments", error: error.message });
  }
});

/**
 * Import users from CSV/JSON data
 */
const importUsers = asyncHandler(async (req, res) => {
  try {
    const { users, options = {} } = req.body;
    const { skipDuplicates = true, updateExisting = false } = options;

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ message: "Users array is required" });
    }

    const results = [];
    const errors = [];
    const skipped = [];

    for (const userData of users) {
      try {
        const {
          name,
          email,
          role = "employee",
          department,
          password,
        } = userData;

        if (!name || !email) {
          errors.push({
            email: email || "unknown",
            error: "Name and email are required",
          });
          continue;
        }

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          if (skipDuplicates && !updateExisting) {
            skipped.push({ email, reason: "User already exists" });
            continue;
          } else if (updateExisting) {
            // Update existing user
            const updates = { name, role };
            if (department) {
              const dept = await Department.findOne({ name: department });
              if (dept) updates.department = dept._id;
            }

            await User.findByIdAndUpdate(existingUser._id, updates);
            results.push({
              email,
              action: "updated",
              userId: existingUser._id,
            });
            continue;
          } else {
            errors.push({ email, error: "User already exists" });
            continue;
          }
        }

        // Validate role
        const roleExists = await Role.findOne({ name: role });
        if (
          !roleExists &&
          !["admin", "manager", "employee", "client"].includes(role)
        ) {
          errors.push({ email, error: "Invalid role specified" });
          continue;
        }

        // Handle department lookup
        let departmentId = null;
        if (department) {
          const dept = await Department.findOne({ name: department });
          if (dept) departmentId = dept._id;
        }

        // Create user
        const initialPassword = password || generateInitialPassword();
        const newUser = await User.create({
          name,
          email,
          password: initialPassword,
          role,
          department: departmentId,
          isActive: true,
          mustChangePassword: !password, // Force change if password was generated
          createdBy: req.user.id,
        });

        // Log user creation
        await AuditService.logUserCreated(
          newUser._id,
          { name, email, role },
          req.user.id,
          req
        );

        results.push({
          email,
          action: "created",
          userId: newUser._id,
          ...(password ? {} : { initialPassword }),
        });
      } catch (error) {
        errors.push({
          email: userData.email || "unknown",
          error: error.message,
        });
      }
    }

    res.json({
      message: "User import completed",
      total: users.length,
      successful: results.length,
      failed: errors.length,
      skipped: skipped.length,
      results,
      errors,
      skipped,
    });
  } catch (error) {
    console.error("Error importing users:", error);
    res
      .status(500)
      .json({ message: "Failed to import users", error: error.message });
  }
});

/**
 * Export users to JSON format
 */
const exportUsers = asyncHandler(async (req, res) => {
  try {
    const { format = "json", includeInactive = false, roles = [] } = req.query;

    const query = {};
    if (!includeInactive) query.isActive = true;
    if (roles.length > 0) query.role = { $in: roles };

    const users = await User.find(query)
      .select("-password")
      .populate("department reportingManagers createdBy", "name email")
      .sort({ name: 1 });

    const exportData = users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department?.name || null,
      reportingManagers: user.reportingManagers?.map((m) => m.name) || [],
      isActive: user.isActive,
      createdAt: user.createdAt,
      createdBy: user.createdBy?.name || null,
    }));

    if (format === "csv") {
      // Convert to CSV format
      const csvHeaders = [
        "ID",
        "Name",
        "Email",
        "Role",
        "Department",
        "Reporting Managers",
        "Active",
        "Created At",
        "Created By",
      ];
      const csvRows = exportData.map((user) => [
        user.id,
        user.name,
        user.email,
        user.role,
        user.department || "",
        user.reportingManagers.join("; "),
        user.isActive ? "Yes" : "No",
        user.createdAt,
        user.createdBy || "",
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map((row) => row.map((field) => `"${field}"`).join(","))
        .join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="users-export-${
          new Date().toISOString().split("T")[0]
        }.csv"`
      );
      res.send(csvContent);
    } else {
      res.json({
        exportDate: new Date(),
        totalUsers: exportData.length,
        filters: { includeInactive, roles },
        users: exportData,
      });
    }
  } catch (error) {
    console.error("Error exporting users:", error);
    res
      .status(500)
      .json({ message: "Failed to export users", error: error.message });
  }
});

// Module exports moved to end of file
/**
 * Advanced user filtering with multiple criteria
 */
const getAdvancedUserFiltering = asyncHandler(async (req, res) => {
  try {
    const {
      roles = [],
      departments = [],
      permissions = [],
      isActive,
      hasManager,
      createdAfter,
      createdBefore,
      lastLoginAfter,
      lastLoginBefore,
      search,
      sortBy = "name",
      sortOrder = "asc",
      page = 1,
      limit = 50,
    } = req.query;

    // Build filter query
    const filter = {};

    // Role filter
    if (roles.length > 0) {
      filter.role = { $in: Array.isArray(roles) ? roles : [roles] };
    }

    // Department filter
    if (departments.length > 0) {
      filter.department = {
        $in: Array.isArray(departments) ? departments : [departments],
      };
    }

    // Active status filter
    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    // Manager filter
    if (hasManager !== undefined) {
      if (hasManager === "true") {
        filter.reportingManagers = { $exists: true, $not: { $size: 0 } };
      } else {
        filter.$or = [
          { reportingManagers: { $exists: false } },
          { reportingManagers: { $size: 0 } },
        ];
      }
    }

    // Date filters
    if (createdAfter || createdBefore) {
      filter.createdAt = {};
      if (createdAfter) filter.createdAt.$gte = new Date(createdAfter);
      if (createdBefore) filter.createdAt.$lte = new Date(createdBefore);
    }

    if (lastLoginAfter || lastLoginBefore) {
      filter.lastLogin = {};
      if (lastLoginAfter) filter.lastLogin.$gte = new Date(lastLoginAfter);
      if (lastLoginBefore) filter.lastLogin.$lte = new Date(lastLoginBefore);
    }

    // Search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Build aggregation pipeline
    const pipeline = [
      { $match: filter },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "department",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "reportingManagers",
          foreignField: "_id",
          as: "reportingManagers",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "createdBy",
          foreignField: "_id",
          as: "createdBy",
        },
      },
      {
        $addFields: {
          department: { $arrayElemAt: ["$department", 0] },
          createdBy: { $arrayElemAt: ["$createdBy", 0] },
        },
      },
      {
        $project: {
          password: 0,
          "reportingManagers.password": 0,
          "createdBy.password": 0,
        },
      },
    ];

    // Permission-based filtering (if specified)
    if (permissions.length > 0) {
      // This would require loading user permissions and filtering
      // For now, we'll skip this complex filtering
    }

    // Add sorting
    const sortObj = {};
    sortObj[sortBy] = sortOrder === "desc" ? -1 : 1;
    pipeline.push({ $sort: sortObj });

    // Add pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: parseInt(limit) });

    // Execute aggregation
    const users = await User.aggregate(pipeline);

    // Get total count for pagination
    const totalPipeline = [{ $match: filter }, { $count: "total" }];
    const totalResult = await User.aggregate(totalPipeline);
    const total = totalResult.length > 0 ? totalResult[0].total : 0;

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
      filters: {
        roles: Array.isArray(roles) ? roles : [roles].filter(Boolean),
        departments: Array.isArray(departments)
          ? departments
          : [departments].filter(Boolean),
        permissions: Array.isArray(permissions)
          ? permissions
          : [permissions].filter(Boolean),
        isActive,
        hasManager,
        search,
        dateRange: {
          createdAfter,
          createdBefore,
          lastLoginAfter,
          lastLoginBefore,
        },
      },
    });
  } catch (error) {
    console.error("Error in advanced user filtering:", error);
    res
      .status(500)
      .json({ message: "Failed to filter users", error: error.message });
  }
});

/**
 * Get user analytics and insights
 */
const getUserAnalytics = asyncHandler(async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Build date filter
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    // User growth over time
    const userGrowth = await User.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Role distribution
    const roleDistribution = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Department distribution
    const departmentDistribution = await User.aggregate([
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
      { $group: { _id: "$dept.name", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Activity metrics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const inactiveUsers = totalUsers - activeUsers;

    const usersWithManagers = await User.countDocuments({
      isActive: true,
      reportingManagers: { $exists: true, $not: { $size: 0 } },
    });

    const usersWithoutDepartments = await User.countDocuments({
      isActive: true,
      department: null,
      role: { $ne: "client" },
    });

    // Recent activity
    const recentUsers = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("createdBy", "name email");

    const recentLogins = await User.find({
      lastLogin: { $ne: null },
    })
      .select("name email role lastLogin")
      .sort({ lastLogin: -1 })
      .limit(10);

    res.json({
      summary: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        usersWithManagers,
        usersWithoutDepartments,
        managerCoverage:
          totalUsers > 0 ? (usersWithManagers / totalUsers) * 100 : 0,
        departmentCoverage:
          totalUsers > 0
            ? ((totalUsers - usersWithoutDepartments) / totalUsers) * 100
            : 0,
      },
      trends: {
        userGrowth,
        roleDistribution,
        departmentDistribution,
      },
      recentActivity: {
        recentUsers,
        recentLogins,
      },
      analysisDate: new Date(),
    });
  } catch (error) {
    console.error("Error generating user analytics:", error);
    res.status(500).json({
      message: "Failed to generate user analytics",
      error: error.message,
    });
  }
});

module.exports = {
  listUsers,
  getMe,
  updateMe,
  createUser,
  updateUser,
  deleteUser,
  resetUserPassword,
  bulkUpdateRoles,
  getUsersByRole,
  getUserStats,
  getTeamMembers,
  assignTeamMembers,
  getTeamHierarchy,
  bulkAssignDepartments,
  importUsers,
  exportUsers,
  getAdvancedUserFiltering,
  getUserAnalytics,
};
