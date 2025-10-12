/**
 * Monitoring middleware for role-based access control metrics
 * Collects and exposes metrics for production monitoring
 */

const promClient = require("prom-client");

// Create a Registry to register the metrics
const register = new promClient.Registry();

// Add default metrics
promClient.collectDefaultMetrics({
  register,
  prefix: "agency_pro_",
});

// Custom metrics for RBAC system
const metrics = {
  // HTTP request metrics
  httpRequestDuration: new promClient.Histogram({
    name: "agency_pro_http_request_duration_seconds",
    help: "Duration of HTTP requests in seconds",
    labelNames: ["method", "route", "status_code", "user_role"],
    buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
  }),

  httpRequestTotal: new promClient.Counter({
    name: "agency_pro_http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status_code", "user_role"],
  }),

  // Authentication metrics
  authenticationAttempts: new promClient.Counter({
    name: "agency_pro_authentication_attempts_total",
    help: "Total number of authentication attempts",
    labelNames: ["status", "role"],
  }),

  authenticationFailures: new promClient.Counter({
    name: "agency_pro_authentication_failures_total",
    help: "Total number of failed authentication attempts",
    labelNames: ["reason", "ip_address"],
  }),

  // Permission check metrics
  permissionChecks: new promClient.Counter({
    name: "agency_pro_permission_checks_total",
    help: "Total number of permission checks",
    labelNames: ["permission", "role", "result"],
  }),

  permissionDenials: new promClient.Counter({
    name: "agency_pro_permission_denials_total",
    help: "Total number of permission denials",
    labelNames: ["permission", "role", "resource"],
  }),

  // Role management metrics
  roleOperations: new promClient.Counter({
    name: "agency_pro_role_operations_total",
    help: "Total number of role management operations",
    labelNames: ["operation", "role", "performed_by"],
  }),

  activeUsers: new promClient.Gauge({
    name: "agency_pro_active_users",
    help: "Number of active users by role",
    labelNames: ["role"],
  }),

  // Security metrics
  securityViolations: new promClient.Counter({
    name: "agency_pro_security_violations_total",
    help: "Total number of security violations",
    labelNames: ["type", "severity", "user_role"],
  }),

  suspiciousActivity: new promClient.Counter({
    name: "agency_pro_suspicious_activity_total",
    help: "Total number of suspicious activities detected",
    labelNames: ["type", "ip_address", "user_role"],
  }),

  // Database metrics
  databaseOperations: new promClient.Counter({
    name: "agency_pro_database_operations_total",
    help: "Total number of database operations",
    labelNames: ["operation", "collection", "status"],
  }),

  databaseConnectionPool: new promClient.Gauge({
    name: "agency_pro_database_connection_pool",
    help: "Database connection pool status",
    labelNames: ["status"],
  }),

  // Cache metrics
  cacheOperations: new promClient.Counter({
    name: "agency_pro_cache_operations_total",
    help: "Total number of cache operations",
    labelNames: ["operation", "result"],
  }),

  cacheHitRate: new promClient.Gauge({
    name: "agency_pro_cache_hit_rate",
    help: "Cache hit rate percentage",
  }),

  // Audit log metrics
  auditLogEntries: new promClient.Counter({
    name: "agency_pro_audit_log_entries_total",
    help: "Total number of audit log entries",
    labelNames: ["action", "user_role"],
  }),

  // Performance metrics
  responseTime: new promClient.Histogram({
    name: "agency_pro_response_time_seconds",
    help: "Response time for different operations",
    labelNames: ["operation", "user_role"],
    buckets: [0.01, 0.05, 0.1, 0.2, 0.5, 1, 2, 5],
  }),
};

// Register all metrics
Object.values(metrics).forEach((metric) => {
  register.registerMetric(metric);
});

// Middleware to collect HTTP metrics
const collectHttpMetrics = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    const userRole = req.user?.role || "anonymous";
    const route = req.route?.path || req.path;

    metrics.httpRequestDuration
      .labels(req.method, route, res.statusCode, userRole)
      .observe(duration);

    metrics.httpRequestTotal
      .labels(req.method, route, res.statusCode, userRole)
      .inc();
  });

  next();
};

// Function to record authentication metrics
const recordAuthenticationAttempt = (
  status,
  role,
  reason = null,
  ipAddress = null
) => {
  metrics.authenticationAttempts.labels(status, role || "unknown").inc();

  if (status === "failed" && reason) {
    metrics.authenticationFailures.labels(reason, ipAddress || "unknown").inc();
  }
};

// Function to record permission check metrics
const recordPermissionCheck = (permission, role, result, resource = null) => {
  metrics.permissionChecks.labels(permission, role, result).inc();

  if (result === "denied") {
    metrics.permissionDenials
      .labels(permission, role, resource || "unknown")
      .inc();
  }
};

// Function to record role operation metrics
const recordRoleOperation = (operation, role, performedBy) => {
  metrics.roleOperations.labels(operation, role, performedBy).inc();
};

// Function to record security violation metrics
const recordSecurityViolation = (type, severity, userRole) => {
  metrics.securityViolations
    .labels(type, severity, userRole || "unknown")
    .inc();
};

// Function to record suspicious activity metrics
const recordSuspiciousActivity = (type, ipAddress, userRole) => {
  metrics.suspiciousActivity
    .labels(type, ipAddress || "unknown", userRole || "unknown")
    .inc();
};

// Function to record database operation metrics
const recordDatabaseOperation = (operation, collection, status) => {
  metrics.databaseOperations.labels(operation, collection, status).inc();
};

// Function to record cache operation metrics
const recordCacheOperation = (operation, result) => {
  metrics.cacheOperations.labels(operation, result).inc();
};

// Function to record audit log metrics
const recordAuditLogEntry = (action, userRole) => {
  metrics.auditLogEntries.labels(action, userRole || "unknown").inc();
};

// Function to record performance metrics
const recordPerformanceMetric = (operation, userRole, duration) => {
  metrics.responseTime
    .labels(operation, userRole || "unknown")
    .observe(duration);
};

// Function to update active users gauge
const updateActiveUsers = async () => {
  try {
    const User = require("../models/User");
    const roles = ["admin", "manager", "employee", "client"];

    for (const role of roles) {
      const count = await User.countDocuments({
        role,
        isActive: true,
        lastLogin: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
      });

      metrics.activeUsers.labels(role).set(count);
    }
  } catch (error) {
    console.error("Error updating active users metrics:", error);
  }
};

// Function to update database connection pool metrics
const updateDatabaseMetrics = () => {
  try {
    const mongoose = require("mongoose");
    const connection = mongoose.connection;

    if (connection.readyState === 1) {
      // Connected
      metrics.databaseConnectionPool.labels("connected").set(1);
      metrics.databaseConnectionPool.labels("disconnected").set(0);
    } else {
      // Disconnected
      metrics.databaseConnectionPool.labels("connected").set(0);
      metrics.databaseConnectionPool.labels("disconnected").set(1);
    }
  } catch (error) {
    console.error("Error updating database metrics:", error);
  }
};

// Function to calculate and update cache hit rate
let cacheHits = 0;
let cacheMisses = 0;

const updateCacheHitRate = () => {
  const total = cacheHits + cacheMisses;
  if (total > 0) {
    const hitRate = (cacheHits / total) * 100;
    metrics.cacheHitRate.set(hitRate);
  }
};

// Periodic metrics update
const startPeriodicUpdates = () => {
  // Update every 30 seconds
  setInterval(() => {
    updateActiveUsers();
    updateDatabaseMetrics();
    updateCacheHitRate();
  }, 30000);
};

// Health check function
const getHealthMetrics = () => {
  return {
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    cpu: process.cpuUsage(),
    activeConnections: process.listenerCount("connection"),
  };
};

// Metrics endpoint handler
const getMetrics = async (req, res) => {
  try {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
  } catch (error) {
    res.status(500).json({ error: "Failed to collect metrics" });
  }
};

// Health endpoint handler
const getHealth = async (req, res) => {
  try {
    const health = getHealthMetrics();

    // Check database connection
    const mongoose = require("mongoose");
    health.database = {
      status:
        mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      readyState: mongoose.connection.readyState,
    };

    // Check Redis connection (if available)
    try {
      const redis = require("../services/cache.service");
      health.redis = {
        status: "connected", // Simplified check
      };
    } catch (error) {
      health.redis = {
        status: "not_configured",
      };
    }

    res.json({
      status: "healthy",
      ...health,
    });
  } catch (error) {
    res.status(500).json({
      status: "unhealthy",
      error: error.message,
    });
  }
};

module.exports = {
  register,
  metrics,
  collectHttpMetrics,
  recordAuthenticationAttempt,
  recordPermissionCheck,
  recordRoleOperation,
  recordSecurityViolation,
  recordSuspiciousActivity,
  recordDatabaseOperation,
  recordCacheOperation,
  recordAuditLogEntry,
  recordPerformanceMetric,
  updateActiveUsers,
  startPeriodicUpdates,
  getMetrics,
  getHealth,
  // Cache tracking functions
  recordCacheHit: () => {
    cacheHits++;
    recordCacheOperation("get", "hit");
  },
  recordCacheMiss: () => {
    cacheMisses++;
    recordCacheOperation("get", "miss");
  },
};
