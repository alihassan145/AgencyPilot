const redis = require("redis");

// Enhanced cache service with Redis support and intelligent invalidation
class CacheService {
  constructor() {
    this.cache = new Map();
    this.ttl = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes
    this.redisClient = null;
    this.useRedis = false;
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0,
    };

    this.initRedis();
  }

  async initRedis() {
    try {
      const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
      this.redisClient = redis.createClient({ url: redisUrl });

      this.redisClient.on("error", (err) => {
        console.warn(
          "Redis connection error, falling back to in-memory cache:",
          err.message
        );
        this.useRedis = false;
      });

      this.redisClient.on("connect", () => {
        console.log("Redis connected successfully");
        this.useRedis = true;
      });

      await this.redisClient.connect();
    } catch (error) {
      console.warn(
        "Redis initialization failed, using in-memory cache:",
        error.message
      );
      this.useRedis = false;
    }
  }

  /**
   * Set a value in cache with TTL
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds
   */
  async set(key, value, ttl = this.defaultTTL) {
    try {
      this.stats.sets++;

      if (this.useRedis && this.redisClient) {
        const serialized = JSON.stringify(value);
        await this.redisClient.setEx(key, Math.floor(ttl / 1000), serialized);
      } else {
        // Fallback to in-memory cache
        this.cache.set(key, value);
        this.ttl.set(key, Date.now() + ttl);

        // Clean up expired entries periodically
        setTimeout(() => {
          if (this.ttl.get(key) && Date.now() > this.ttl.get(key)) {
            this.delete(key);
          }
        }, ttl);
      }
    } catch (error) {
      this.stats.errors++;
      console.error("Cache set error:", error);
      // Fallback to in-memory for this operation
      this.cache.set(key, value);
      this.ttl.set(key, Date.now() + ttl);
    }
  }

  /**
   * Get a value from cache
   * @param {string} key - Cache key
   * @returns {any} Cached value or null if expired/not found
   */
  async get(key) {
    try {
      if (this.useRedis && this.redisClient) {
        const value = await this.redisClient.get(key);
        if (value) {
          this.stats.hits++;
          return JSON.parse(value);
        } else {
          this.stats.misses++;
          return null;
        }
      } else {
        // Fallback to in-memory cache
        const expiry = this.ttl.get(key);
        if (expiry && Date.now() > expiry) {
          this.delete(key);
          this.stats.misses++;
          return null;
        }
        const value = this.cache.get(key);
        if (value !== undefined) {
          this.stats.hits++;
          return value;
        } else {
          this.stats.misses++;
          return null;
        }
      }
    } catch (error) {
      this.stats.errors++;
      console.error("Cache get error:", error);
      // Fallback to in-memory
      const value = this.cache.get(key);
      return value !== undefined ? value : null;
    }
  }

  /**
   * Delete a key from cache
   * @param {string} key - Cache key
   */
  async delete(key) {
    try {
      this.stats.deletes++;

      if (this.useRedis && this.redisClient) {
        await this.redisClient.del(key);
      }

      // Always clean up in-memory cache too
      this.cache.delete(key);
      this.ttl.delete(key);
    } catch (error) {
      this.stats.errors++;
      console.error("Cache delete error:", error);
      // Still clean up in-memory cache
      this.cache.delete(key);
      this.ttl.delete(key);
    }
  }

  /**
   * Clear all cache
   */
  async clear() {
    try {
      if (this.useRedis && this.redisClient) {
        await this.redisClient.flushDb();
      }

      this.cache.clear();
      this.ttl.clear();

      // Reset stats
      this.stats = {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        errors: 0,
      };
    } catch (error) {
      this.stats.errors++;
      console.error("Cache clear error:", error);
      // Still clear in-memory cache
      this.cache.clear();
      this.ttl.clear();
    }
  }

  /**
   * Invalidate cache entries by pattern
   * @param {string} pattern - Pattern to match (supports wildcards with Redis)
   */
  async invalidatePattern(pattern) {
    try {
      if (this.useRedis && this.redisClient) {
        // Use Redis SCAN for pattern matching
        const keys = await this.redisClient.keys(pattern);
        if (keys.length > 0) {
          await this.redisClient.del(keys);
        }
      }

      // Also clean up in-memory cache
      for (const key of this.cache.keys()) {
        if (key.includes(pattern.replace("*", ""))) {
          this.cache.delete(key);
          this.ttl.delete(key);
        }
      }
    } catch (error) {
      this.stats.errors++;
      console.error("Cache pattern invalidation error:", error);
      // Fallback to in-memory pattern matching
      for (const key of this.cache.keys()) {
        if (key.includes(pattern.replace("*", ""))) {
          this.cache.delete(key);
          this.ttl.delete(key);
        }
      }
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  async getStats() {
    try {
      let redisStats = {};

      if (this.useRedis && this.redisClient) {
        const info = await this.redisClient.info("memory");
        const keyCount = await this.redisClient.dbSize();

        redisStats = {
          redisConnected: true,
          redisKeyCount: keyCount,
          redisMemoryUsage: this.parseRedisMemoryInfo(info),
        };
      }

      return {
        ...this.stats,
        hitRate:
          this.stats.hits + this.stats.misses > 0
            ? (
                (this.stats.hits / (this.stats.hits + this.stats.misses)) *
                100
              ).toFixed(2) + "%"
            : "0%",
        inMemorySize: this.cache.size,
        inMemoryKeys: Array.from(this.cache.keys()),
        useRedis: this.useRedis,
        ...redisStats,
      };
    } catch (error) {
      console.error("Error getting cache stats:", error);
      return {
        ...this.stats,
        error: error.message,
        inMemorySize: this.cache.size,
        useRedis: this.useRedis,
      };
    }
  }

  parseRedisMemoryInfo(info) {
    const lines = info.split("\r\n");
    const memoryLine = lines.find((line) =>
      line.startsWith("used_memory_human:")
    );
    return memoryLine ? memoryLine.split(":")[1] : "unknown";
  }

  /**
   * Preload frequently accessed permissions
   * @param {Array<string>} roles - Roles to preload
   */
  async preloadPermissions(roles = ["admin", "manager", "employee", "client"]) {
    const { getUserPermissions } = require("../middleware/permissions");

    for (const role of roles) {
      try {
        await getUserPermissions(role);
        console.log(`Preloaded permissions for role: ${role}`);
      } catch (error) {
        console.error(`Failed to preload permissions for role ${role}:`, error);
      }
    }
  }

  /**
   * Intelligent cache invalidation based on data changes
   * @param {string} changeType - Type of change (role, user, permission)
   * @param {string} identifier - Specific identifier (role name, user id, etc.)
   */
  async intelligentInvalidation(changeType, identifier) {
    try {
      switch (changeType) {
        case "role":
          // Invalidate all permission caches for this role
          await this.invalidatePattern(`permissions:${identifier}*`);
          await this.invalidatePattern(`actions:${identifier}*`);
          break;

        case "user":
          // Invalidate team caches that might include this user
          await this.invalidatePattern("team:*");
          await this.invalidatePattern(`user:${identifier}*`);
          break;

        case "permission":
          // Invalidate all permission-related caches
          await this.invalidatePattern("permissions:*");
          await this.invalidatePattern("actions:*");
          break;

        case "team":
          // Invalidate team-related caches
          await this.invalidatePattern("team:*");
          break;

        default:
          console.warn(
            `Unknown change type for cache invalidation: ${changeType}`
          );
      }
    } catch (error) {
      console.error("Intelligent cache invalidation error:", error);
    }
  }

  /**
   * Batch operations for better performance
   * @param {Array} operations - Array of {operation, key, value, ttl}
   */
  async batch(operations) {
    if (this.useRedis && this.redisClient) {
      const pipeline = this.redisClient.multi();

      for (const op of operations) {
        switch (op.operation) {
          case "set":
            pipeline.setEx(
              op.key,
              Math.floor((op.ttl || this.defaultTTL) / 1000),
              JSON.stringify(op.value)
            );
            break;
          case "get":
            pipeline.get(op.key);
            break;
          case "delete":
            pipeline.del(op.key);
            break;
        }
      }

      return await pipeline.exec();
    } else {
      // Fallback to individual operations for in-memory cache
      const results = [];
      for (const op of operations) {
        switch (op.operation) {
          case "set":
            await this.set(op.key, op.value, op.ttl);
            results.push("OK");
            break;
          case "get":
            results.push(await this.get(op.key));
            break;
          case "delete":
            await this.delete(op.key);
            results.push(1);
            break;
        }
      }
      return results;
    }
  }

  /**
   * Close Redis connection gracefully
   */
  async close() {
    if (this.redisClient) {
      await this.redisClient.quit();
    }
  }
}

// Singleton instance
const cacheService = new CacheService();

module.exports = { CacheService, cacheService };
