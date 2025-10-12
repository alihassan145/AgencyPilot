/**
 * Migration script for Role, Department, and AuditLog models
 * Creates collections with proper indexing for production deployment
 */

const mongoose = require("mongoose");

const migration = {
  version: "001",
  description:
    "Create Role, Department, and AuditLog models with proper indexing",

  async up() {
    const db = mongoose.connection.db;

    console.log(
      "Starting migration 001: Creating Role, Department, and AuditLog collections..."
    );

    // Create Role collection with indexes
    try {
      await db.createCollection("roles");
      console.log("✓ Created roles collection");

      // Create indexes for Role collection
      await db.collection("roles").createIndex({ name: 1 }, { unique: true });
      await db.collection("roles").createIndex({ isActive: 1 });
      await db.collection("roles").createIndex({ isCustom: 1 });
      await db.collection("roles").createIndex({ createdBy: 1 });
      await db.collection("roles").createIndex({ createdAt: 1 });
      console.log("✓ Created indexes for roles collection");
    } catch (error) {
      if (error.code !== 48) {
        // Collection already exists
        throw error;
      }
      console.log("⚠ Roles collection already exists, creating indexes only");
      await db.collection("roles").createIndex({ name: 1 }, { unique: true });
      await db.collection("roles").createIndex({ isActive: 1 });
      await db.collection("roles").createIndex({ isCustom: 1 });
      await db.collection("roles").createIndex({ createdBy: 1 });
      await db.collection("roles").createIndex({ createdAt: 1 });
    }

    // Create Department collection with indexes
    try {
      await db.createCollection("departments");
      console.log("✓ Created departments collection");

      // Create indexes for Department collection
      await db
        .collection("departments")
        .createIndex({ name: 1 }, { unique: true });
      await db.collection("departments").createIndex({ isActive: 1 });
      await db.collection("departments").createIndex({ manager: 1 });
      await db.collection("departments").createIndex({ createdBy: 1 });
      await db.collection("departments").createIndex({ createdAt: 1 });
      console.log("✓ Created indexes for departments collection");
    } catch (error) {
      if (error.code !== 48) {
        // Collection already exists
        throw error;
      }
      console.log(
        "⚠ Departments collection already exists, creating indexes only"
      );
      await db
        .collection("departments")
        .createIndex({ name: 1 }, { unique: true });
      await db.collection("departments").createIndex({ isActive: 1 });
      await db.collection("departments").createIndex({ manager: 1 });
      await db.collection("departments").createIndex({ createdBy: 1 });
      await db.collection("departments").createIndex({ createdAt: 1 });
    }

    // Create AuditLog collection with indexes
    try {
      await db.createCollection("auditlogs");
      console.log("✓ Created auditlogs collection");

      // Create indexes for AuditLog collection
      await db.collection("auditlogs").createIndex({ action: 1 });
      await db.collection("auditlogs").createIndex({ userId: 1 });
      await db.collection("auditlogs").createIndex({ targetUserId: 1 });
      await db.collection("auditlogs").createIndex({ roleName: 1 });
      await db.collection("auditlogs").createIndex({ resource: 1 });
      await db.collection("auditlogs").createIndex({ createdAt: 1 });
      await db.collection("auditlogs").createIndex({ granted: 1 });
      await db.collection("auditlogs").createIndex({ ipAddress: 1 });
      // Compound indexes for common queries
      await db
        .collection("auditlogs")
        .createIndex({ userId: 1, createdAt: -1 });
      await db
        .collection("auditlogs")
        .createIndex({ action: 1, createdAt: -1 });
      await db
        .collection("auditlogs")
        .createIndex({ granted: 1, createdAt: -1 });
      console.log("✓ Created indexes for auditlogs collection");
    } catch (error) {
      if (error.code !== 48) {
        // Collection already exists
        throw error;
      }
      console.log(
        "⚠ AuditLogs collection already exists, creating indexes only"
      );
      await db.collection("auditlogs").createIndex({ action: 1 });
      await db.collection("auditlogs").createIndex({ userId: 1 });
      await db.collection("auditlogs").createIndex({ targetUserId: 1 });
      await db.collection("auditlogs").createIndex({ roleName: 1 });
      await db.collection("auditlogs").createIndex({ resource: 1 });
      await db.collection("auditlogs").createIndex({ createdAt: 1 });
      await db.collection("auditlogs").createIndex({ granted: 1 });
      await db.collection("auditlogs").createIndex({ ipAddress: 1 });
      await db
        .collection("auditlogs")
        .createIndex({ userId: 1, createdAt: -1 });
      await db
        .collection("auditlogs")
        .createIndex({ action: 1, createdAt: -1 });
      await db
        .collection("auditlogs")
        .createIndex({ granted: 1, createdAt: -1 });
    }

    // Update existing User collection with new indexes
    try {
      await db.collection("users").createIndex({ role: 1 });
      await db.collection("users").createIndex({ department: 1 });
      await db.collection("users").createIndex({ isActive: 1 });
      await db.collection("users").createIndex({ mustChangePassword: 1 });
      await db.collection("users").createIndex({ lastLogin: 1 });
      await db.collection("users").createIndex({ createdBy: 1 });
      // Compound indexes for common queries
      await db.collection("users").createIndex({ role: 1, isActive: 1 });
      await db.collection("users").createIndex({ department: 1, isActive: 1 });
      console.log("✓ Updated indexes for users collection");
    } catch (error) {
      console.log("⚠ Error updating user indexes:", error.message);
    }

    console.log("✅ Migration 001 completed successfully");
  },

  async down() {
    const db = mongoose.connection.db;

    console.log("Rolling back migration 001...");

    // Drop collections (be careful in production)
    try {
      await db.collection("roles").drop();
      console.log("✓ Dropped roles collection");
    } catch (error) {
      console.log("⚠ Could not drop roles collection:", error.message);
    }

    try {
      await db.collection("departments").drop();
      console.log("✓ Dropped departments collection");
    } catch (error) {
      console.log("⚠ Could not drop departments collection:", error.message);
    }

    try {
      await db.collection("auditlogs").drop();
      console.log("✓ Dropped auditlogs collection");
    } catch (error) {
      console.log("⚠ Could not drop auditlogs collection:", error.message);
    }

    console.log("✅ Migration 001 rollback completed");
  },
};

module.exports = migration;
