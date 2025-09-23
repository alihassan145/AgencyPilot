const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: [
        "role_change",
        "permission_update",
        "access_attempt",
        "user_created",
        "user_updated",
        "user_deleted",
        "role_created",
        "role_deleted",
        "login_success",
        "login_failed",
        "password_changed",
        "password_reset",
        "department_created",
        "department_updated",
        "department_deleted",
        "department_assignment",
        "team_assignment",
        "team_removal",
        "task_created",
        "task_updated",
        "task_deleted",
        "task_approval",
        "client_activity",
        "account_locked",
        "account_unlocked",
        "suspicious_activity",
        "role_escalation_attempt",
        "multiple_failed_logins",
        "unusual_access_pattern",
      ],
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    roleName: { type: String },
    resource: { type: String },
    permission: { type: String },
    oldValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
    granted: { type: Boolean },
    ipAddress: { type: String },
    userAgent: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Indexes for efficient querying
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetUserId: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

module.exports = { AuditLog };
