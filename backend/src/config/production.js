/**
 * Production configuration with security hardening
 * Implements security best practices for production deployment
 */

const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const hpp = require("hpp");
const compression = require("compression");

const productionConfig = {
  // Security middleware configuration
  security: {
    // Helmet configuration for security headers
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'"],
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
      crossOriginEmbedderPolicy: false,
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
    },

    // Rate limiting configuration
    rateLimiting: {
      // General API rate limiting
      general: rateLimit({
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
        max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
        message: {
          error: "Too many requests from this IP, please try again later.",
          retryAfter: "15 minutes",
        },
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests:
          process.env.RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS === "true",
      }),

      // Strict rate limiting for authentication endpoints
      auth: rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 5, // 5 attempts per window
        message: {
          error: "Too many authentication attempts, please try again later.",
          retryAfter: "15 minutes",
        },
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: false,
      }),

      // Role management rate limiting
      roleManagement: rateLimit({
        windowMs: 5 * 60 * 1000, // 5 minutes
        max: 20, // 20 role operations per window
        message: {
          error: "Too many role management operations, please try again later.",
          retryAfter: "5 minutes",
        },
        standardHeaders: true,
        legacyHeaders: false,
      }),
    },

    // CORS configuration
    cors: {
      origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(",")
        : false,
      credentials: process.env.CORS_CREDENTIALS === "true",
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      exposedHeaders: ["X-Total-Count", "X-Page-Count"],
      maxAge: 86400, // 24 hours
    },
  },

  // Database configuration
  database: {
    uri: process.env.MONGODB_URI,
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE) || 10,
      serverSelectionTimeoutMS:
        parseInt(process.env.DB_SERVER_SELECTION_TIMEOUT) || 5000,
      socketTimeoutMS: parseInt(process.env.DB_SOCKET_TIMEOUT) || 45000,
      bufferMaxEntries: 0,
      bufferCommands: false,
      maxIdleTimeMS: 30000,
      retryWrites: true,
      w: "majority",
    },
  },

  // Redis configuration
  redis: {
    url: process.env.REDIS_URL,
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB) || 0,
    keyPrefix: process.env.REDIS_KEY_PREFIX || "agency-pro:",
    retryDelayOnFailover: 100,
    enableReadyCheck: true,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  },

  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: true, // HTTPS only
      httpOnly: true,
      maxAge: parseInt(process.env.SESSION_MAX_AGE) || 24 * 60 * 60 * 1000, // 24 hours
      sameSite: "strict",
    },
    name: "sessionId", // Don't use default session name
  },

  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
    algorithm: "HS256",
    issuer: "agency-pro",
    audience: "agency-pro-users",
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || "info",
    file: process.env.LOG_FILE || "logs/app.log",
    maxSize: process.env.LOG_MAX_SIZE || "10m",
    maxFiles: parseInt(process.env.LOG_MAX_FILES) || 5,
    format: "combined",
    colorize: false,
    timestamp: true,
  },

  // Security monitoring
  securityMonitoring: {
    enabled: process.env.SECURITY_MONITORING_ENABLED === "true",
    failedLoginThreshold: parseInt(process.env.FAILED_LOGIN_THRESHOLD) || 5,
    accountLockoutDuration:
      parseInt(process.env.ACCOUNT_LOCKOUT_DURATION) || 30 * 60 * 1000, // 30 minutes
    suspiciousActivityThreshold:
      parseInt(process.env.SUSPICIOUS_ACTIVITY_THRESHOLD) || 10,
    alertEmail: process.env.SECURITY_ALERT_EMAIL,
    logSecurityEvents: true,
  },

  // File upload security
  upload: {
    maxSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 10 * 1024 * 1024, // 10MB
    allowedTypes: process.env.UPLOAD_ALLOWED_TYPES
      ? process.env.UPLOAD_ALLOWED_TYPES.split(",")
      : ["image/jpeg", "image/png", "image/gif", "application/pdf"],
    destination: process.env.UPLOAD_DEST || "uploads/",
    sanitizeFilename: true,
    preserveExtension: true,
  },

  // Performance settings
  performance: {
    compression: {
      level: 6,
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers["x-no-compression"]) {
          return false;
        }
        return compression.filter(req, res);
      },
    },
    caching: {
      enabled: process.env.PERMISSION_CACHING_ENABLED === "true",
      ttl: 300, // 5 minutes
      checkPeriod: 60, // 1 minute
    },
  },
};

// Security middleware setup function
function setupSecurityMiddleware(app) {
  // Trust proxy (important for rate limiting behind reverse proxy)
  app.set("trust proxy", 1);

  // Helmet for security headers
  app.use(helmet(productionConfig.security.helmet));

  // Compression
  app.use(compression(productionConfig.performance.compression));

  // Body parsing security
  app.use(mongoSanitize()); // Prevent NoSQL injection
  app.use(xss()); // Clean user input from malicious HTML
  app.use(hpp()); // Prevent HTTP Parameter Pollution

  // Rate limiting
  app.use("/api/auth", productionConfig.security.rateLimiting.auth);
  app.use("/api/roles", productionConfig.security.rateLimiting.roleManagement);
  app.use("/api", productionConfig.security.rateLimiting.general);

  return app;
}

// Health check configuration
const healthCheck = {
  enabled: process.env.HEALTH_CHECK_ENABLED === "true",
  endpoint: "/health",
  checks: {
    database: true,
    redis: true,
    memory: true,
    disk: true,
  },
};

// Metrics configuration
const metrics = {
  enabled: process.env.METRICS_ENABLED === "true",
  port: parseInt(process.env.METRICS_PORT) || 9090,
  endpoint: "/metrics",
  collectDefaultMetrics: true,
  collectHttpMetrics: true,
};

module.exports = {
  ...productionConfig,
  setupSecurityMiddleware,
  healthCheck,
  metrics,
};
