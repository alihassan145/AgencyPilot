const express = require("express");
const {
  requirePermission,
  databaseOptimizationService,
} = require("../middleware/permissions");
const { authenticate: requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/database/performance:
 *   get:
 *     summary: Get database performance statistics
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Database performance statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 collections:
 *                   type: number
 *                 dataSize:
 *                   type: number
 *                 indexSize:
 *                   type: number
 *                 connections:
 *                   type: object
 */
router.get(
  "/performance",
  requireAuth,
  requirePermission("settings-view"),
  async (req, res) => {
    try {
      const stats = await databaseOptimizationService.getPerformanceStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({
        error: "Failed to get performance stats",
        message: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/database/slow-queries:
 *   get:
 *     summary: Analyze slow database queries
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Slow query analysis
 */
router.get(
  "/slow-queries",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      const analysis = await databaseOptimizationService.analyzeSlowQueries();
      res.json({ queries: analysis });
    } catch (error) {
      res.status(500).json({
        error: "Failed to analyze slow queries",
        message: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/database/optimize-indexes:
 *   post:
 *     summary: Create or update database indexes
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Indexes optimized successfully
 */
router.post(
  "/optimize-indexes",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      await databaseOptimizationService.createOptimizedIndexes();
      res.json({ message: "Database indexes optimized successfully" });
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to optimize indexes", message: error.message });
    }
  }
);

/**
 * @swagger
 * /api/database/cleanup-audit:
 *   post:
 *     summary: Cleanup old audit log entries
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               daysToKeep:
 *                 type: number
 *                 default: 90
 *     responses:
 *       200:
 *         description: Audit logs cleaned up successfully
 */
router.post(
  "/cleanup-audit",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      const { daysToKeep = 90 } = req.body;
      const deletedCount =
        await databaseOptimizationService.cleanupOldAuditLogs(daysToKeep);
      res.json({
        message: "Audit logs cleaned up successfully",
        deletedCount,
        daysToKeep,
      });
    } catch (error) {
      res.status(500).json({
        error: "Failed to cleanup audit logs",
        message: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/database/pagination-test:
 *   get:
 *     summary: Test efficient pagination performance
 *     tags: [Database]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: cursor
 *         schema:
 *           type: string
 *         description: Pagination cursor
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *           default: 20
 *         description: Number of results per page
 *     responses:
 *       200:
 *         description: Paginated results with performance metrics
 */
router.get(
  "/pagination-test",
  requireAuth,
  requirePermission("settings-view"),
  async (req, res) => {
    try {
      const { cursor, limit = 20 } = req.query;
      const { User } = require("../models/User");

      const startTime = Date.now();
      const result = await databaseOptimizationService.efficientPagination(
        User,
        { isActive: true },
        {
          limit: parseInt(limit),
          cursor,
          sortField: "_id",
          sortOrder: 1,
          select: "name email role createdAt",
        }
      );
      const queryTime = Date.now() - startTime;

      res.json({
        ...result,
        performance: {
          queryTime: `${queryTime}ms`,
          efficient: queryTime < 100,
        },
      });
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to test pagination", message: error.message });
    }
  }
);

module.exports = router;
