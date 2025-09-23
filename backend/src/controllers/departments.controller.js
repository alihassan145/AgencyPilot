const { Department } = require("../models/Department");
const { User } = require("../models/User");
const { asyncHandler } = require("../utils/asyncHandler");
const { AuditService } = require("../services/audit.service");

/**
 * Get all departments with user counts and manager info
 */
const getDepartments = asyncHandler(async (req, res) => {
  try {
    const { includeInactive = false } = req.query;

    const query = {};
    if (!includeInactive) {
      query.isActive = true;
    }

    const departments = await Department.find(query)
      .populate("manager createdBy", "name email")
      .sort({ name: 1 });

    // Get user counts for each department
    const departmentsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const userCount = await User.countDocuments({
          department: dept._id,
          isActive: true,
        });

        const activeUserCount = await User.countDocuments({
          department: dept._id,
          isActive: true,
        });

        return {
          ...dept.toObject(),
          userCount,
          activeUserCount,
        };
      })
    );

    res.json(departmentsWithCounts);
  } catch (error) {
    console.error("Error fetching departments:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch departments", error: error.message });
  }
});

/**
 * Get a single department by ID
 */
const getDepartment = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findById(id).populate(
      "manager createdBy",
      "name email"
    );

    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    // Get users in this department
    const users = await User.find({ department: id, isActive: true })
      .select("name email role")
      .sort({ name: 1 });

    res.json({
      ...department.toObject(),
      users,
      userCount: users.length,
    });
  } catch (error) {
    console.error("Error fetching department:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch department", error: error.message });
  }
});

/**
 * Create a new department
 */
const createDepartment = asyncHandler(async (req, res) => {
  try {
    const { name, description, manager } = req.body;

    // Check if department with same name already exists
    const existingDept = await Department.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
    });

    if (existingDept) {
      return res
        .status(409)
        .json({ message: "Department with this name already exists" });
    }

    // Validate manager if provided
    if (manager) {
      const managerUser = await User.findById(manager);
      if (!managerUser) {
        return res.status(400).json({ message: "Invalid manager specified" });
      }
      if (!["admin", "manager"].includes(managerUser.role)) {
        return res
          .status(400)
          .json({ message: "Manager must have admin or manager role" });
      }
    }

    const department = await Department.create({
      name: name.trim(),
      description: description?.trim(),
      manager: manager || null,
      isActive: true,
      createdBy: req.user.id,
    });

    // Log department creation
    await AuditService.logDepartmentCreated(
      department._id,
      department.name,
      req.user.id,
      req
    );

    const populatedDept = await Department.findById(department._id).populate(
      "manager createdBy",
      "name email"
    );

    res.status(201).json({
      ...populatedDept.toObject(),
      userCount: 0,
      activeUserCount: 0,
    });
  } catch (error) {
    console.error("Error creating department:", error);
    res
      .status(500)
      .json({ message: "Failed to create department", error: error.message });
  }
});

/**
 * Update a department
 */
const updateDepartment = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, manager, isActive } = req.body;

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    // Check for name conflicts if name is being changed
    if (name && name !== department.name) {
      const existingDept = await Department.findOne({
        name: { $regex: new RegExp(`^${name}$`, "i") },
        _id: { $ne: id },
      });

      if (existingDept) {
        return res
          .status(409)
          .json({ message: "Department with this name already exists" });
      }
    }

    // Validate manager if provided
    if (manager) {
      const managerUser = await User.findById(manager);
      if (!managerUser) {
        return res.status(400).json({ message: "Invalid manager specified" });
      }
      if (!["admin", "manager"].includes(managerUser.role)) {
        return res
          .status(400)
          .json({ message: "Manager must have admin or manager role" });
      }
    }

    const oldValues = {
      name: department.name,
      description: department.description,
      manager: department.manager,
      isActive: department.isActive,
    };

    // Update department
    if (name) department.name = name.trim();
    if (description !== undefined) department.description = description?.trim();
    if (manager !== undefined) department.manager = manager || null;
    if (isActive !== undefined) department.isActive = isActive;

    await department.save();

    // Log department update
    await AuditService.logDepartmentUpdated(
      id,
      oldValues,
      req.body,
      req.user.id,
      req
    );

    const updatedDept = await Department.findById(id).populate(
      "manager createdBy",
      "name email"
    );

    const userCount = await User.countDocuments({
      department: id,
      isActive: true,
    });

    res.json({
      ...updatedDept.toObject(),
      userCount,
      activeUserCount: userCount,
    });
  } catch (error) {
    console.error("Error updating department:", error);
    res
      .status(500)
      .json({ message: "Failed to update department", error: error.message });
  }
});

/**
 * Delete a department
 */
const deleteDepartment = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    // Check if department has users
    const userCount = await User.countDocuments({
      department: id,
      isActive: true,
    });
    if (userCount > 0) {
      return res.status(400).json({
        message: `Cannot delete department. ${userCount} users are assigned to this department.`,
        userCount,
      });
    }

    await Department.findByIdAndDelete(id);

    // Log department deletion
    await AuditService.logDepartmentDeleted(
      id,
      department.name,
      req.user.id,
      req
    );

    res.json({ message: "Department deleted successfully" });
  } catch (error) {
    console.error("Error deleting department:", error);
    res
      .status(500)
      .json({ message: "Failed to delete department", error: error.message });
  }
});

/**
 * Get department statistics
 */
const getDepartmentStats = asyncHandler(async (req, res) => {
  try {
    const totalDepartments = await Department.countDocuments();
    const activeDepartments = await Department.countDocuments({
      isActive: true,
    });

    // Get user distribution by department
    const userDistribution = await User.aggregate([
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
          _id: { id: "$dept._id", name: "$dept.name" },
          userCount: { $sum: 1 },
          roles: { $push: "$role" },
        },
      },
      { $sort: { userCount: -1 } },
    ]);

    // Get departments without users
    const departmentsWithoutUsers = await Department.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "department",
          as: "users",
        },
      },
      { $match: { users: { $size: 0 }, isActive: true } },
      { $project: { name: 1, description: 1 } },
    ]);

    res.json({
      totalDepartments,
      activeDepartments,
      inactiveDepartments: totalDepartments - activeDepartments,
      userDistribution,
      departmentsWithoutUsers,
      lastUpdated: new Date(),
    });
  } catch (error) {
    console.error("Error getting department stats:", error);
    res
      .status(500)
      .json({
        message: "Failed to get department statistics",
        error: error.message,
      });
  }
});

/**
 * Assign users to department
 */
const assignUsersToDepartment = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { userIds } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: "User IDs array is required" });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    // Validate all users exist
    const users = await User.find({ _id: { $in: userIds }, isActive: true });
    if (users.length !== userIds.length) {
      return res
        .status(400)
        .json({ message: "Some users not found or inactive" });
    }

    // Update users' department
    await User.updateMany({ _id: { $in: userIds } }, { department: id });

    // Log department assignments
    for (const userId of userIds) {
      await AuditService.logDepartmentAssignment(userId, id, req.user.id, req);
    }

    res.json({
      message: `${userIds.length} users assigned to ${department.name}`,
      assignedCount: userIds.length,
    });
  } catch (error) {
    console.error("Error assigning users to department:", error);
    res
      .status(500)
      .json({ message: "Failed to assign users", error: error.message });
  }
});

module.exports = {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentStats,
  assignUsersToDepartment,
};
