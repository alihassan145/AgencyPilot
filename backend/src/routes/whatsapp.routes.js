const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  getConfigurations,
  getActiveConfiguration,
  createConfiguration,
  updateConfiguration,
  deleteConfiguration,
  testConfiguration,
  sendManualNotification,
  getNotificationHistory,
} = require("../controllers/whatsapp.controller");

// All routes require authentication and admin role
router.use(authenticate);
router.use(allowRoles("admin"));

// Get all WhatsApp configurations
router.get("/configurations", getConfigurations);

// Get active WhatsApp configuration
router.get("/configuration/active", getActiveConfiguration);

// Create new WhatsApp configuration
router.post("/configuration", createConfiguration);

// Update WhatsApp configuration
router.put("/configuration/:id", updateConfiguration);

// Delete WhatsApp configuration
router.delete("/configuration/:id", deleteConfiguration);

// Test WhatsApp configuration
router.post("/test", testConfiguration);

// Send manual WhatsApp notification
router.post("/send", sendManualNotification);

// Get WhatsApp notification history
router.get("/history", getNotificationHistory);

module.exports = router;
