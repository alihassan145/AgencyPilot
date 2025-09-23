const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ROLES = ["admin", "manager", "employee", "client"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false },
    // Remove enum restriction to support dynamically created roles
    role: { type: String, required: true, default: "employee" },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    reportingManagers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    // Client-specific fields for project isolation
    clientProjects: [
      {
        projectId: { type: String, trim: true },
        projectName: { type: String, trim: true },
        isActive: { type: Boolean, default: true },
      },
    ],
    isActive: { type: Boolean, default: true },
    // New fields for enhanced role management
    mustChangePassword: { type: Boolean, default: false },
    lastLogin: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Security fields for account lockout
    isLocked: { type: Boolean, default: false },
    lockoutExpires: { type: Date },
    failedLoginAttempts: { type: Number, default: 0 },
    lastFailedLogin: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = { User, ROLES };
