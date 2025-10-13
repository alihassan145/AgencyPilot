const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    address: { type: String, trim: true },
    plan: { type: String, required: true, trim: true }, // Plan type for filtering
    startDate: { type: Date, required: true }, // Required field for plan start date
    expiryDate: { type: Date, required: true }, // Required field for plan expiry date
    price: { type: Number }, // Admin-only visible
    status: {
      type: String,
      enum: ["active", "expired", "suspended"],
      default: "active",
    },
    whatsappGroupLink: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Add validation to ensure startDate is before expiryDate
clientSchema.pre("save", function (next) {
  if (this.startDate && this.expiryDate && this.startDate >= this.expiryDate) {
    const error = new Error("Start Date must be before Expiry Date");
    error.name = "ValidationError";
    return next(error);
  }

  // Auto-update status based on expiry date
  if (this.expiryDate) {
    const now = new Date();
    if (this.expiryDate < now && this.status === "active") {
      this.status = "expired";
    } else if (this.expiryDate >= now && this.status === "expired") {
      this.status = "active";
    }
  }

  next();
});

// Add method to check if client plan is active
clientSchema.methods.isPlanActive = function () {
  const now = new Date();
  return this.status === "active" && this.expiryDate > now;
};

// Add method to get plan status with color coding
clientSchema.methods.getPlanStatusInfo = function () {
  const now = new Date();
  const daysUntilExpiry = Math.ceil(
    (this.expiryDate - now) / (1000 * 60 * 60 * 24)
  );

  if (this.status === "expired" || this.expiryDate < now) {
    return { status: "expired", color: "red", message: "Plan expired" };
  } else if (daysUntilExpiry <= 7) {
    return {
      status: "expiring",
      color: "yellow",
      message: `Expires in ${daysUntilExpiry} days`,
    };
  } else {
    return { status: "active", color: "green", message: "Plan active" };
  }
};

const Client = mongoose.model("Client", clientSchema);

module.exports = { Client };
