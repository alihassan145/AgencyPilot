const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const routes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { securityMonitoring } = require("./middleware/securityMonitoring");
const swaggerUi = require("swagger-ui-express");
const { swaggerSpec } = require("./docs/swagger");

function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(morgan("dev"));

  // Monitoring middleware (if in production)
  if (process.env.NODE_ENV === "production") {
    const monitoring = require("./middleware/monitoring");
    app.use(monitoring.collectHttpMetrics);
    monitoring.startPeriodicUpdates();

    // Enhanced health and metrics endpoints
    app.get("/health", monitoring.getHealth);
    app.get("/metrics", monitoring.getMetrics);
  } else {
    // Basic health check for development
    app.get("/health", (req, res) => {
      res.json({ status: "ok", service: "agency-management-backend" });
    });
  }

  app.get("/api/docs.json", (req, res) => res.json(swaggerSpec));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Add security monitoring middleware
  app.use(securityMonitoring);

  // Add attendance tracking middleware for authenticated routes
  const {
    autoAttendanceTracking,
    addAttendanceContext,
  } = require("./middleware/attendanceTracking");
  app.use("/api", addAttendanceContext);
  app.use("/api", autoAttendanceTracking);

  app.use("/api", routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
