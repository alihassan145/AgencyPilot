const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const {
  PERMISSIONS,
  getUserPermissions,
  checkMultiplePermissions,
  getAvailableActions,
  invalidatePermissionCache,
} = require("../middleware/permissions");
const { Role } = require("../models/Role");
const { body, param, query } = require("express-validator");
const { validate } = require("../middleware/validate");

// Helper to normalize Mongoose Map/POJO to a plain object
function mapToPlain(val) {
  if (!val) return {};
  // Prefer explicit Mongoose Map detection (has get/set)
  if (typeof val.get === "function" && typeof val.set === "function") {
    const obj = {};
    // Mongoose Map supports forEach((v,k) => ...)
    if (typeof val.forEach === "function") {
      val.forEach((v, k) => {
        obj[k] = v;
      });
      return obj;
    }
    // Fallback via keys/get
    if (typeof val.keys === "function") {
      for (const k of val.keys()) obj[k] = val.get(k);
      return obj;
    }
  }
  // Mongoose subdoc or other objects that expose toObject
  if (typeof val.toObject === "function") return val.toObject();
  // Native Map
  if (val instanceof Map) return Object.fromEntries(val);
  // Plain object
  if (typeof val === "object") return { ...val };
  return {};
}

// Public for any authenticated user: get my permissions
router.get("/my", authenticate, async (req, res, next) => {
  try {
    const perms = await getUserPermissions(req.user.role);
    const actions = await getAvailableActions(req.user.role, "all");

    return res.json({
      role: req.user.role,
      permissions: perms,
      availableActions: actions,
      permissionCount: Object.values(perms).filter((p) => p === true).length,
      totalPermissions: Object.keys(perms).length,
    });
  } catch (err) {
    next(err);
  }
});

// Check multiple permissions at once (authenticated users)
router.post(
  "/check",
  authenticate,
  [
    body("permissions").isArray().notEmpty(),
    body("permissions.*").isString().trim().notEmpty(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { permissions } = req.body;
      const results = await checkMultiplePermissions(
        req.user.role,
        permissions
      );

      return res.json({
        role: req.user.role,
        results,
        checkedCount: permissions.length,
        grantedCount: Object.values(results).filter((p) => p === true).length,
      });
    } catch (err) {
      next(err);
    }
  }
);

// All management endpoints below are admin-only
router.use(authenticate, allowRoles("admin"));

// Get the full permissions matrix (DB-first merged with in-memory defaults)
router.get("/", async (req, res, next) => {
  try {
    const rolesFromDb = await Role.find({}).select("name permissions");
    const roleNames = new Set(Object.keys(PERMISSIONS));
    rolesFromDb.forEach((r) => roleNames.add(r.name));

    const matrix = {};
    for (const name of roleNames) {
      const base = PERMISSIONS[name] || {};
      const found = rolesFromDb.find((r) => r.name === name);
      const fromDb = found ? mapToPlain(found.permissions) : {};
      // Merge base and DB (DB overrides base); ensures complete key coverage for UI
      matrix[name] = { ...base, ...fromDb };
    }

    res.json({ roles: Array.from(roleNames), permissions: matrix });
  } catch (err) {
    next(err);
  }
});

// Get permissions for a specific role (dynamic, merged with in-memory defaults)
router.get(
  "/:role",
  [param("role").isString().trim().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const { role } = req.params;
      const base = PERMISSIONS[role] || {};
      const roleDoc = await Role.findOne({ name: role }).select("permissions");
      if (roleDoc) {
        const fromDb = mapToPlain(roleDoc.permissions);
        return res.json({ ...base, ...fromDb });
      }
      return res.json(base);
    } catch (err) {
      next(err);
    }
  }
);

// Create a new role by cloning from a base role (default: employee)
router.post(
  "/roles",
  [
    body("name").isString().trim().notEmpty(),
    body("base").optional().isString().trim(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, base = "employee" } = req.body;
      const key = String(name).trim();

      if (!key)
        return res.status(400).json({ message: "Role name is required" });
      const existing = await Role.findOne({ name: key }).select("_id");
      if (existing)
        return res.status(409).json({ message: "Role already exists" });

      const baseDoc = await Role.findOne({ name: base }).select("permissions");
      const basePerms = baseDoc
        ? mapToPlain(baseDoc.permissions)
        : PERMISSIONS[base] || {};

      const created = await Role.create({ name: key, permissions: basePerms });
      return res
        .status(201)
        .json({ role: created.name, permissions: basePerms });
    } catch (err) {
      next(err);
    }
  }
);

// Update permissions for a specific role (partial update)
router.put(
  "/:role",
  [param("role").isString().trim().notEmpty(), body("updates").isObject()],
  validate,
  async (req, res, next) => {
    try {
      const { role } = req.params;
      const { updates } = req.body;

      // Determine base to validate allowed keys
      const base = PERMISSIONS[role];
      if (!base) return res.status(404).json({ message: "Role not found" });
      const allowedKeys = new Set(Object.keys(base));

      let roleDoc = await Role.findOne({ name: role }).select(
        "permissions name"
      );
      // Initialize doc if not in DB
      if (!roleDoc) {
        roleDoc = await Role.create({ name: role, permissions: {} });
      }

      // Apply updates directly to Mongoose Map to ensure persistence
      Object.keys(updates || {}).forEach((k) => {
        if (allowedKeys.has(k)) {
          roleDoc.permissions.set(k, Boolean(updates[k]));
        }
      });

      roleDoc.markModified("permissions");
      await roleDoc.save();

      // Build merged snapshot for response
      const merged = { ...base, ...mapToPlain(roleDoc.permissions) };

      return res.json({ role: roleDoc.name, permissions: merged });
    } catch (err) {
      next(err);
    }
  }
);

// Delete a custom role (system roles are protected)
router.delete(
  "/:role",
  [param("role").isString().trim().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const { role } = req.params;
      const protectedRoles = new Set([
        "admin",
        "manager",
        "employee",
        "client",
      ]);
      if (protectedRoles.has(role))
        return res.status(400).json({ message: "Cannot delete system role" });

      const result = await Role.findOneAndDelete({ name: role });
      if (!result) return res.status(404).json({ message: "Role not found" });

      return res.json({ message: "Role deleted" });
    } catch (err) {
      next(err);
    }
  }
);

// Get available actions for a role and resource
router.get(
  "/actions/:role/:resource",
  [
    param("role").isString().trim().notEmpty(),
    param("resource").isString().trim().notEmpty(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { role, resource } = req.params;
      const actions = await getAvailableActions(role, resource);

      return res.json({
        role,
        resource,
        actions,
        actionCount: actions.length,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Get permission definitions (all available permissions)
router.get("/definitions", async (req, res, next) => {
  try {
    const definitions = {};
    const allPermissions = new Set();

    // Collect all permission keys from all roles
    Object.values(PERMISSIONS).forEach((rolePerms) => {
      Object.keys(rolePerms).forEach((key) => allPermissions.add(key));
    });

    // Group permissions by module
    const modules = {};
    allPermissions.forEach((permission) => {
      const parts = permission.split("-");
      const module = parts[0];
      const action = parts.slice(1).join("-");

      if (!modules[module]) {
        modules[module] = [];
      }
      modules[module].push({
        key: permission,
        action,
        description: generatePermissionDescription(permission),
      });
    });

    return res.json({
      modules,
      totalPermissions: allPermissions.size,
      moduleCount: Object.keys(modules).length,
    });
  } catch (err) {
    next(err);
  }
});

// Invalidate permission cache (admin only)
router.post(
  "/cache/invalidate",
  [body("role").optional().isString().trim()],
  validate,
  async (req, res, next) => {
    try {
      const { role } = req.body;

      if (role) {
        invalidatePermissionCache(role);
      } else {
        invalidatePermissionCache(); // Invalidate all
      }

      return res.json({
        message: role
          ? `Cache invalidated for role: ${role}`
          : "All permission caches invalidated",
        timestamp: new Date(),
      });
    } catch (err) {
      next(err);
    }
  }
);

// Helper function to generate permission descriptions
function generatePermissionDescription(permission) {
  const descriptions = {
    "dashboard-view-all": "View all dashboard data across the organization",
    "dashboard-view-team": "View dashboard data for team members",
    "dashboard-view-self": "View personal dashboard data only",
    "clients-view-all": "View all client records",
    "clients-view-team": "View team-assigned client records",
    "clients-view-self": "View personally assigned client records",
    "clients-add": "Create new client records",
    "clients-edit": "Modify existing client records",
    "clients-delete": "Delete client records",
    "clients-export": "Export client data",
    "leads-view-all": "View all lead records",
    "leads-view-team": "View team-assigned lead records",
    "leads-view-self": "View personally assigned lead records",
    "leads-add": "Create new lead records",
    "leads-edit": "Modify existing lead records",
    "leads-delete": "Delete lead records",
    "leads-followup": "Update lead follow-up status",
    "leads-export": "Export lead data",
    "tasks-view-all": "View all task records",
    "tasks-view-team": "View team-assigned task records",
    "tasks-view-self": "View personally assigned task records",
    "tasks-add": "Create new task records",
    "tasks-edit": "Modify existing task records",
    "tasks-delete": "Delete task records",
    "tasks-export": "Export task data",
    "team-view-all": "View all team member records",
    "team-view-team": "View team member records within scope",
    "team-view-self": "View personal team information",
    "team-add": "Add new team members",
    "team-edit": "Modify team member information",
    "team-delete": "Remove team members",
    "team-export": "Export team data",
  };

  return (
    descriptions[permission] || `Permission: ${permission.replace(/-/g, " ")}`
  );
}

module.exports = router;