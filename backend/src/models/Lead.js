const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    contactPerson: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      enum: [
        "website",
        "referral",
        "social_media",
        "cold_call",
        "email_campaign",
        "other",
      ],
      default: "other",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["new", "contacted", "inprogress", "converted", "lost"],
      default: "new",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    followUpDate: {
      type: Date,
    },
    estimatedValue: {
      type: Number,
      min: 0,
    },
    notes: [
      {
        content: {
          type: String,
          required: true,
        },
        createdBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    convertedToClient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
    },
    convertedAt: {
      type: Date,
    },
    lostReason: {
      type: String,
      enum: [
        "budget",
        "timeline",
        "competitor",
        "no_response",
        "not_interested",
        "other",
      ],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    activities: [
      {
        type: {
          type: String,
          enum: [
            "created",
            "updated",
            "status_changed",
            "assigned",
            "note_added",
            "converted",
            "follow_up_scheduled",
            "reminder_sent",
            "viewed",
            "contacted",
          ],
          required: true,
        },
        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        metadata: {
          type: mongoose.Schema.Types.Mixed,
          default: {},
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
leadSchema.index({ status: 1, assignedTo: 1 });
leadSchema.index({ followUpDate: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ convertedAt: 1 });

// Virtual for conversion rate calculation
leadSchema.virtual("isConverted").get(function () {
  return this.status === "converted" && this.convertedToClient;
});

// Pre-save middleware to set convertedAt when status changes to converted
leadSchema.pre("save", function (next) {
  if (
    this.isModified("status") &&
    this.status === "converted" &&
    !this.convertedAt
  ) {
    this.convertedAt = new Date();
  }
  next();
});

module.exports = mongoose.model("Lead", leadSchema);
