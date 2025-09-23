import React, { useState, useEffect, useRef } from "react";
import {
  FaChevronDown,
  FaUser,
  FaUsers,
  FaShieldAlt,
  FaCrown,
  FaCheck,
  FaExchangeAlt,
  FaInfoCircle,
  FaTimes,
  FaEye,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { usePermissions } from "../hooks/usePermissions";
import { useRoles } from "../hooks/useRoles";
import {
  getRoleColor,
  getRoleColorClass,
  COMPONENT_STYLES,
  DESIGN_TOKENS,
} from "../styles/roleDesignSystem";

// Main Role Selector Component
export default function RoleSelector({
  showInHeader = true,
  allowSwitching = false,
  onRoleSwitch,
  className = "",
}) {
  const { user, updateUser } = useAuth();
  const { hasPerm, getPermissionSummary } = usePermissions();
  const { getRoleByName, getRoleColor, getRoleDisplayName } = useRoles();

  const [isOpen, setIsOpen] = useState(false);
  const [showPermissionSummary, setShowPermissionSummary] = useState(false);
  const dropdownRef = useRef(null);

  const currentRole = getRoleByName(user?.role);
  const canSwitchRoles =
    hasPerm("settings-manage-roles") || user?.role === "admin";
  const shouldShowSwitching = allowSwitching && canSwitchRoles;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (showInHeader) {
    return (
      <HeaderRoleIndicator
        currentRole={currentRole}
        user={user}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        showPermissionSummary={showPermissionSummary}
        setShowPermissionSummary={setShowPermissionSummary}
        shouldShowSwitching={shouldShowSwitching}
        onRoleSwitch={onRoleSwitch}
        dropdownRef={dropdownRef}
        className={className}
      />
    );
  }

  return (
    <StandaloneRoleSelector
      currentRole={currentRole}
      user={user}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      shouldShowSwitching={shouldShowSwitching}
      onRoleSwitch={onRoleSwitch}
      dropdownRef={dropdownRef}
      className={className}
    />
  );
}

// Header Role Indicator Component
function HeaderRoleIndicator({
  currentRole,
  user,
  isOpen,
  setIsOpen,
  showPermissionSummary,
  setShowPermissionSummary,
  shouldShowSwitching,
  onRoleSwitch,
  dropdownRef,
  className,
}) {
  const roleColor = getRoleColor(currentRole?.name || user?.role);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Role Indicator Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} ${COMPONENT_STYLES.button.variants.secondary} space-x-2`}
        style={{ transition: DESIGN_TOKENS.transitions.normal }}
      >
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold shadow-sm`}
          style={{ backgroundColor: roleColor.primary }}
        >
          {(currentRole?.displayName || user?.role || "U")
            .charAt(0)
            .toUpperCase()}
        </div>
        <div className="text-left hidden sm:block">
          <div className="text-sm font-medium text-gray-900">
            {currentRole?.displayName || user?.role || "Unknown"}
          </div>
          <div className="text-xs text-gray-500">{user?.name || "User"}</div>
        </div>
        <FaChevronDown
          className={`text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={`${COMPONENT_STYLES.card.base} absolute right-0 mt-2 w-80 shadow-xl z-50`}
          style={{
            boxShadow: DESIGN_TOKENS.shadows.xl,
            borderRadius: DESIGN_TOKENS.borderRadius.xl,
          }}
        >
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center space-x-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-semibold shadow-md`}
                style={{ backgroundColor: roleColor.primary }}
              >
                {(currentRole?.displayName || user?.role || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-gray-900 text-base">
                  {user?.name || "Unknown User"}
                </div>
                <div
                  className="text-sm font-medium"
                  style={{ color: roleColor.text }}
                >
                  {currentRole?.displayName || user?.role || "Unknown Role"}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {user?.email}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Role Information */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-3">
                Current Role
              </h4>
              <div
                className="rounded-lg p-4 border"
                style={{
                  backgroundColor: roleColor.light,
                  borderColor: roleColor.border,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="font-semibold"
                    style={{ color: roleColor.text }}
                  >
                    {currentRole?.displayName || user?.role}
                  </span>
                  <RoleTypeBadge role={currentRole} />
                </div>
                {currentRole?.description && (
                  <p className="text-sm text-gray-700 mt-2">
                    {currentRole.description}
                  </p>
                )}
              </div>
            </div>

            {/* Permission Summary Button */}
            <button
              onClick={() => setShowPermissionSummary(true)}
              className={`${COMPONENT_STYLES.button.base} w-full justify-between p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700`}
              style={{
                borderRadius: DESIGN_TOKENS.borderRadius.lg,
                transition: DESIGN_TOKENS.transitions.normal,
              }}
            >
              <div className="flex items-center space-x-3">
                <FaEye className="text-slate-600" />
                <span className="text-sm font-medium">View Permissions</span>
              </div>
              <FaChevronDown className="text-slate-500" />
            </button>

            {/* Role Switching */}
            {shouldShowSwitching && (
              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">
                  Admin Actions
                </h4>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onRoleSwitch?.();
                  }}
                  className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.variants.ghost} w-full justify-start space-x-3 p-3`}
                  style={{
                    borderRadius: DESIGN_TOKENS.borderRadius.lg,
                    transition: DESIGN_TOKENS.transitions.normal,
                  }}
                >
                  <FaExchangeAlt className="text-gray-500" />
                  <span>Switch Role (Testing)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Permission Summary Modal */}
      <PermissionSummaryModal
        open={showPermissionSummary}
        onClose={() => setShowPermissionSummary(false)}
        role={currentRole}
        user={user}
      />
    </div>
  );
}

// Standalone Role Selector Component
function StandaloneRoleSelector({
  currentRole,
  user,
  isOpen,
  setIsOpen,
  shouldShowSwitching,
  onRoleSwitch,
  dropdownRef,
  className,
}) {
  const roleColor = getRoleColorClass(currentRole?.color || "blue");

  return (
    <div className={`${className}`} ref={dropdownRef}>
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold ${roleColor}`}
            >
              {(currentRole?.displayName || user?.role || "U")
                .charAt(0)
                .toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-gray-900">
                {currentRole?.displayName || user?.role || "Unknown Role"}
              </div>
              <div className="text-sm text-gray-600">
                {currentRole?.description || "No description available"}
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <RoleTypeBadge role={currentRole} />
                {currentRole?.userCount && (
                  <span className="text-xs text-gray-500">
                    {currentRole.userCount} users
                  </span>
                )}
              </div>
            </div>
          </div>

          {shouldShowSwitching && (
            <button
              onClick={onRoleSwitch}
              className="px-3 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors"
            >
              <FaExchangeAlt className="mr-1" />
              Switch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Role Type Badge Component
function RoleTypeBadge({ role }) {
  if (!role) return null;

  const isSystemRole = !role.isCustom;
  const isProtectedRole = ["admin"].includes(role.name);

  if (isProtectedRole) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
        <FaCrown className="mr-1" />
        Protected
      </span>
    );
  }

  if (isSystemRole) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
        <FaShieldAlt className="mr-1" />
        System
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
      <FaUser className="mr-1" />
      Custom
    </span>
  );
}

// Permission Summary Modal Component
function PermissionSummaryModal({ open, onClose, role, user }) {
  const { getPermissionSummary, serverPerms } = usePermissions();
  const summary = getPermissionSummary();
  
  // Lock body scroll when modal is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000]">
      <div
        className="absolute inset-0 bg-black bg-opacity-60"
        onClick={onClose}
      ></div>

      <div className="relative flex items-center justify-center min-h-screen px-4 sm:px-6">
        <div className="w-full max-w-2xl p-6 my-8 max-h-[80vh] overflow-y-auto text-left transition-all transform bg-white shadow-xl rounded-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Permission Summary
              </h3>
              <p className="text-gray-600 mt-1">
                Current permissions for {role?.displayName || user?.role}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          {/* Role Information */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="flex items-center space-x-3">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold ${getRoleColorClass(
                  role?.color || "blue"
                )}`}
              >
                {(role?.displayName || user?.role || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-gray-900">
                  {role?.displayName || user?.role || "Unknown Role"}
                </div>
                <div className="text-sm text-gray-600">
                  {role?.description || "No description available"}
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <RoleTypeBadge role={role} />
                  {role?.createdAt && (
                    <span className="text-xs text-gray-500">
                      Created {new Date(role.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Permission Statistics */}
          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {summary.total}
                </div>
                <div className="text-sm text-blue-700">Total</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {summary.granted}
                </div>
                <div className="text-sm text-green-700">Granted</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {summary.denied}
                </div>
                <div className="text-sm text-red-700">Denied</div>
              </div>
              <div className="text-center p-3 bg-indigo-50 rounded-lg">
                <div className="text-2xl font-bold text-indigo-600">
                  {summary.percentage}%
                </div>
                <div className="text-sm text-indigo-700">Coverage</div>
              </div>
            </div>
          )}

          {/* Permission Breakdown */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Permission Breakdown</h4>

            {serverPerms ? (
              <div className="max-h-64 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {Object.entries(serverPerms).map(([key, granted]) => (
                    <div
                      key={key}
                      className={`flex items-center justify-between p-2 rounded text-sm ${
                        granted
                          ? "bg-green-50 text-green-800"
                          : "bg-red-50 text-red-800"
                      }`}
                    >
                      <span className="font-medium">
                        {formatPermissionName(key)}
                      </span>
                      <span className="flex items-center">
                        {granted ? (
                          <FaCheck className="text-green-600" />
                        ) : (
                          <FaTimes className="text-red-600" />
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FaInfoCircle className="mx-auto text-2xl mb-2" />
                <p>Permission details not available</p>
              </div>
            )}
          </div>

          {/* Welcome Message */}
          <div className="mt-6 p-4 bg-indigo-50 rounded-lg">
            <h4 className="font-medium text-indigo-900 mb-2">
              Welcome, {user?.name}!
            </h4>
            <p className="text-sm text-indigo-700">
              {getRoleWelcomeMessage(role?.name || user?.role)}
            </p>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Role Switching Modal Component
export function RoleSwitchingModal({ open, onClose, onSwitch }) {
  const { roles } = useRoles();
  const { user, updateUser } = useAuth();
  const [selectedRole, setSelectedRole] = useState(user?.role);

  const availableRoles = roles.filter((role) => role.isActive !== false);

  const handleSwitch = () => {
    if (selectedRole && selectedRole !== user?.role) {
      onSwitch?.(selectedRole);
    }
    onClose();
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000]">
      <div
        className="absolute inset-0 bg-black bg-opacity-60"
        onClick={onClose}
      ></div>

      <div className="relative flex items-center justify-center min-h-screen px-4 sm:px-6">
        <div className="w-full max-w-md p-6 my-8 max-h-[80vh] overflow-y-auto text-left transition-all transform bg-white shadow-xl rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Switch Role</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-4">
              Select a role to temporarily switch to for testing purposes. This
              will update your permissions and interface.
            </p>

            <div className="space-y-2">
              {availableRoles.map((role) => (
                <button
                  key={role.name}
                  onClick={() => setSelectedRole(role.name)}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                    selectedRole === role.name
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${getRoleColorClass(
                      role.color
                    )}`}
                  >
                    {(role.displayName || role.name).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-medium text-gray-900">
                      {role.displayName || role.name}
                    </div>
                    <div className="text-sm text-gray-600">
                      {role.description || "No description"}
                    </div>
                  </div>
                  {selectedRole === role.name && (
                    <FaCheck className="text-indigo-600" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSwitch}
              disabled={!selectedRole || selectedRole === user?.role}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              Switch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper Functions - Updated to use design system

function formatPermissionName(key) {
  return key
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getRoleWelcomeMessage(roleName) {
  const messages = {
    admin:
      "You have full administrative access to all system features and data. Use your permissions responsibly.",
    manager:
      "You can manage your team and access team-level data. Check your specific permissions for detailed access levels.",
    employee:
      "You have access to your personal data and assigned tasks. Contact your manager for additional access needs.",
    client:
      "You can view project-related information and communicate with your agency team. Your access is limited to your projects.",
  };

  return (
    messages[roleName] ||
    "Welcome to the system! Your permissions determine what features and data you can access."
  );
}
