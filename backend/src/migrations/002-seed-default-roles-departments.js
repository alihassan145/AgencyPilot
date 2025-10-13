/**
 * Migration script to seed default roles and departments
 * Ensures production environment has required base data
 */

const mongoose = require("mongoose");

const migration = {
  version: "002",
  description: "Seed default roles and departments",

  async up() {
    const db = mongoose.connection.db;

    console.log(
      "Starting migration 002: Seeding default roles and departments..."
    );

    // Default roles with permissions
    const defaultRoles = [
      {
        name: "admin",
        displayName: "Administrator",
        description: "Full system access with all permissions",
        color: "red",
        isCustom: false,
        isActive: true,
        permissions: new Map([
          // Dashboard permissions
          ["dashboard-view", true],
          ["dashboard-all", true],

          // Client permissions
          ["clients-view", true],
          ["clients-add", true],
          ["clients-edit", true],
          ["clients-delete", true],
          ["clients-export", true],
          ["clients-all", true],

          // Task permissions
          ["tasks-view", true],
          ["tasks-add", true],
          ["tasks-edit", true],
          ["tasks-delete", true],
          ["tasks-assign", true],
          ["tasks-all", true],

          // Team permissions
          ["team-view", true],
          ["team-add", true],
          ["team-edit", true],
          ["team-delete", true],
          ["team-all", true],

          // Attendance permissions
          ["attendance-view", true],
          ["attendance-edit", true],
          ["attendance-all", true],

          // Leave permissions
          ["leaves-view", true],
          ["leaves-approve", true],
          ["leaves-all", true],

          // Payroll permissions
          ["payroll-view", true],
          ["payroll-edit", true],
          ["payroll-all", true],

          // Report permissions
          ["reports-view", true],
          ["reports-export", true],
          ["reports-all", true],

          // Role management permissions
          ["roles-view", true],
          ["roles-add", true],
          ["roles-edit", true],
          ["roles-delete", true],

          // Audit permissions
          ["audit-view", true],
          ["audit-export", true],
        ]),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "manager",
        displayName: "Manager",
        description: "Team management with departmental access",
        color: "orange",
        isCustom: false,
        isActive: true,
        permissions: new Map([
          // Dashboard permissions
          ["dashboard-view", true],
          ["dashboard-team", true],

          // Client permissions
          ["clients-view", true],
          ["clients-team", true],

          // Task permissions
          ["tasks-view", true],
          ["tasks-add", true],
          ["tasks-edit", true],
          ["tasks-assign", true],
          ["tasks-team", true],

          // Team permissions
          ["team-view", true],
          ["team-team", true],

          // Attendance permissions
          ["attendance-view", true],
          ["attendance-team", true],

          // Leave permissions
          ["leaves-view", true],
          ["leaves-approve", true],
          ["leaves-team", true],

          // Report permissions
          ["reports-view", true],
          ["reports-team", true],
        ]),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "employee",
        displayName: "Employee",
        description: "Standard employee access to personal data",
        color: "blue",
        isCustom: false,
        isActive: true,
        permissions: new Map([
          // Dashboard permissions
          ["dashboard-view", true],
          ["dashboard-self", true],

          // Task permissions
          ["tasks-view", true],
          ["tasks-self", true],

          // Attendance permissions
          ["attendance-view", true],
          ["attendance-self", true],

          // Leave permissions
          ["leaves-view", true],
          ["leaves-self", true],

          // Report permissions
          ["reports-view", true],
          ["reports-self", true],
        ]),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "client",
        displayName: "Client",
        description: "Client access to project-related information",
        color: "green",
        isCustom: false,
        isActive: true,
        permissions: new Map([
          // Dashboard permissions
          ["dashboard-view", true],
          ["dashboard-self", true],

          // Task permissions (view only, with approval required for additions)
          ["tasks-view", true],
          ["tasks-self", true],

          // Calendar permissions
          ["calendar-view", true],
          ["calendar-self", true],

          // Report permissions
          ["reports-view", true],
          ["reports-self", true],

          // Notification permissions
          ["notifications-view", true],
          ["notifications-self", true],
        ]),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    // Insert default roles
    for (const role of defaultRoles) {
      try {
        const existingRole = await db
          .collection("roles")
          .findOne({ name: role.name });
        if (!existingRole) {
          await db.collection("roles").insertOne(role);
          console.log(`✓ Created default role: ${role.name}`);
        } else {
          console.log(`⚠ Role ${role.name} already exists, skipping`);
        }
      } catch (error) {
        console.log(`✗ Error creating role ${role.name}:`, error.message);
      }
    }

    // Default departments
    const defaultDepartments = [
      {
        name: "Creative",
        description: "Creative design and content development",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "SEO",
        description: "Search engine optimization and digital marketing",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Operations",
        description: "Operations and project management",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Marketing",
        description: "Marketing and business development",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Support",
        description: "Customer support and client services",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Development",
        description: "Software development and engineering",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    // Insert default departments
    for (const department of defaultDepartments) {
      try {
        const existingDept = await db
          .collection("departments")
          .findOne({ name: department.name });
        if (!existingDept) {
          await db.collection("departments").insertOne(department);
          console.log(`✓ Created default department: ${department.name}`);
        } else {
          console.log(
            `⚠ Department ${department.name} already exists, skipping`
          );
        }
      } catch (error) {
        console.log(
          `✗ Error creating department ${department.name}:`,
          error.message
        );
      }
    }

    console.log("✅ Migration 002 completed successfully");
  },

  async down() {
    const db = mongoose.connection.db;

    console.log("Rolling back migration 002...");

    // Remove default roles
    const defaultRoleNames = ["admin", "manager", "employee", "client"];
    for (const roleName of defaultRoleNames) {
      try {
        await db
          .collection("roles")
          .deleteOne({ name: roleName, isCustom: false });
        console.log(`✓ Removed default role: ${roleName}`);
      } catch (error) {
        console.log(`⚠ Could not remove role ${roleName}:`, error.message);
      }
    }

    // Remove default departments
    const defaultDeptNames = [
      "Creative",
      "SEO",
      "Operations",
      "Marketing",
      "Support",
      "Development",
    ];
    for (const deptName of defaultDeptNames) {
      try {
        await db.collection("departments").deleteOne({ name: deptName });
        console.log(`✓ Removed default department: ${deptName}`);
      } catch (error) {
        console.log(
          `⚠ Could not remove department ${deptName}:`,
          error.message
        );
      }
    }

    console.log("✅ Migration 002 rollback completed");
  },
};

module.exports = migration;
