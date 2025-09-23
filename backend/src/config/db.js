const mongoose = require("mongoose");
const {
  databaseOptimizationService,
} = require("../services/database.optimization.service");

async function connectToDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set");
  }

  mongoose.set("strictQuery", true);

  // Enhanced connection options for better performance
  const connectionOptions = {
    dbName: process.env.MONGO_DB || undefined,
    maxPoolSize: 10, // Maximum number of connections in the pool
    minPoolSize: 2, // Minimum number of connections in the pool
    maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
    serverSelectionTimeoutMS: 5000, // How long to try selecting a server
    socketTimeoutMS: 45000, // How long to wait for a response
    bufferCommands: false, // Disable mongoose buffering
  };

  await mongoose.connect(mongoUri, connectionOptions);

  // eslint-disable-next-line no-console
  console.log("Connected to MongoDB with optimized settings");

  // Setup database optimizations
  try {
    await databaseOptimizationService.setupConnectionPool();
    await databaseOptimizationService.createOptimizedIndexes();
  } catch (error) {
    console.warn("Database optimization setup failed:", error.message);
  }
}

module.exports = { connectToDatabase };
