const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

let mongoServer;

beforeAll(async () => {
  // Start in-memory MongoDB instance
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();

  // Connect to the in-memory database
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  // Clean up
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clear all collections before each test
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

// Global test utilities
global.createTestUser = async (userData = {}) => {
  const { User } = require("../models/User");
  const bcrypt = require("bcryptjs");

  const defaultUser = {
    name: "Test User",
    email: "test@example.com",
    password: await bcrypt.hash("password123", 10),
    role: "employee",
    isActive: true,
  };

  return await User.create({ ...defaultUser, ...userData });
};

global.createTestRole = async (roleData = {}) => {
  const { Role } = require("../models/Role");

  const defaultRole = {
    name: "test-role",
    displayName: "Test Role",
    description: "Test role for testing",
    color: "blue",
    isCustom: true,
    isActive: true,
    permissions: {
      "dashboard-view-self": true,
      "tasks-view-self": true,
    },
  };

  return await Role.create({ ...defaultRole, ...roleData });
};

global.createTestDepartment = async (deptData = {}) => {
  const { Department } = require("../models/Department");

  const defaultDept = {
    name: "Test Department",
    description: "Test department for testing",
    isActive: true,
  };

  return await Department.create({ ...defaultDept, ...deptData });
};

// Mock JWT for testing
global.mockJWT = (userId, role = "employee") => {
  const jwt = require("jsonwebtoken");
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET || "test-secret",
    { expiresIn: "1h" }
  );
};

// Suppress console.error during tests unless explicitly needed
const originalError = console.error;
beforeEach(() => {
  console.error = jest.fn();
});

afterEach(() => {
  console.error = originalError;
});
