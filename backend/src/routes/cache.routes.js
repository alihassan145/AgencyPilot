const express = require("express");
const {
  requirePermission,
  getCacheMetrics,
  warmUpCache,
} = require("../middleware/permissions");
const { cacheService } = require("../services/cache.service");
const { authenticate: requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * @swagger
 * /api/cache/stats:
 *   get:
 *     summary: Get cache performance statistics
 *     tags: [Cache]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cache statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 hits:
 *                   type: number
 *                 misses:
 *                   type: number
 *                 hitRate:
 *                   type: string
 *                 useRedis:
 *                   type: boolean
 */
router.get(
  "/stats",
  requireAuth,
  requirePermission("settings-view"),
  async (req, res) => {
    try {
      const stats = await getCacheMetrics();
      res.json(stats);
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to get cache stats", message: error.message });
    }
  }
);

/**
 * @swagger
 * /api/cache/warm-up:
 *   post:
 *     summary: Warm up cache with frequently accessed data
 *     tags: [Cache]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cache warm-up initiated
 */
router.post(
  "/warm-up",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      // Run warm-up in background
      warmUpCache().catch((error) => {
        console.error("Background cache warm-up failed:", error);
      });

      res.json({ message: "Cache warm-up initiated" });
    } catch (error) {
      res.status(500).json({
        error: "Failed to initiate cache warm-up",
        message: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/cache/clear:
 *   delete:
 *     summary: Clear all cache entries
 *     tags: [Cache]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cache cleared successfully
 */
router.delete(
  "/clear",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      await cacheService.clear();
      res.json({ message: "Cache cleared successfully" });
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to clear cache", message: error.message });
    }
  }
);

/**
 * @swagger
 * /api/cache/invalidate:
 *   post:
 *     summary: Invalidate cache entries by pattern
 *     tags: [Cache]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               pattern:
 *                 type: string
 *                 description: Pattern to match for cache invalidation
 *     responses:
 *       200:
 *         description: Cache invalidated successfully
 */
router.post(
  "/invalidate",
  requireAuth,
  requirePermission("settings-manage-permissions"),
  async (req, res) => {
    try {
      const { pattern } = req.body;

      if (!pattern) {
        return res.status(400).json({ error: "Pattern is required" });
      }

      await cacheService.invalidatePattern(pattern);
      res.json({ message: `Cache invalidated for pattern: ${pattern}` });
    } catch (error) {
      res
        .status(500)
        .json({ error: "Failed to invalidate cache", message: error.message });
    }
  }
);

module.exports = router;
