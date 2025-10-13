require("dotenv").config();
const http = require("http");
const { createApp } = require("./app");
const { connectToDatabase } = require("./config/db");
const {
  ensureDefaultRolesSeeded,
  warmUpCache,
} = require("./middleware/permissions");
const { cacheService } = require("./services/cache.service");
const leadSchedulerService = require("./services/leadScheduler.service");

const PORT = process.env.PORT || 5001;

async function start() {
  let dbReady = false;
  try {
    await connectToDatabase();
    dbReady = true;
    console.log("✅ Database connected successfully");

    // Seed default roles when DB is connected
    await ensureDefaultRolesSeeded();

    // Warm up cache with frequently accessed data
    setTimeout(() => {
      warmUpCache().catch((error) => {
        console.warn("Cache warm-up failed:", error.message);
      });
    }, 2000); // Wait 2 seconds after server start

    // Start lead scheduler service
    leadSchedulerService.start();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("❌ Database connection failed:", error.message);
    console.warn(
      "Starting server without DB. Some routes will not work until DB is available."
    );
  }

  const app = createApp();
  const server = http.createServer(app);

  // Graceful shutdown handling
  process.on("SIGTERM", async () => {
    console.log("SIGTERM received, shutting down gracefully");
    leadSchedulerService.stop();
    await cacheService.close();
    server.close(() => {
      console.log("Server closed");
      process.exit(0);
    });
  });

  process.on("SIGINT", async () => {
    console.log("SIGINT received, shutting down gracefully");
    leadSchedulerService.stop();
    await cacheService.close();
    server.close(() => {
      console.log("Server closed");
      process.exit(0);
    });
  });

  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(
      `Server listening on port ${PORT}${dbReady ? "" : " (DB not connected)"}`
    );
  });
}

start();
