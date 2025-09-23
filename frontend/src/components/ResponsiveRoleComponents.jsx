import React, { useState, useEffect } from "react";
import {
  FaBars,
  FaTimes,
  FaChevronDown,
  FaChevronUp,
  FaEllipsisV,
  FaFilter,
  FaSort,
} from "react-icons/fa";
import { DESIGN_TOKENS, COMPONENT_STYLES } from "../styles/roleDesignSystem";

// Mobile-First Role Card
export function MobileRoleCard({
  role,
  onEdit,
  onDelete,
  onViewPermissions,
  canManage = false,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className="bg-white border border-gray-200 shadow-sm"
      style={{
        borderRadius: DESIGN_TOKENS.borderRadius.lg,
        marginBottom: DESIGN_TOKENS.spacing.md,
      }}
    >
      {/* Main Card Content */}
      <div
        className="p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            {/* Role Avatar */}
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0"
              style={{ backgroundColor: role.color || "#6b7280" }}
            >
              {(role.displayName || role.name).charAt(0).toUpperCase()}
            </div>

            {/* Role Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-gray-900 truncate">
                  {role.displayName || role.name}
                </h3>
                {role.isCustom && (
                  <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                    Custom
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 truncate">
                {role.userCount || 0} users • {role.permissionCount || 0}{" "}
                permissions
              </p>
            </div>
          </div>

          {/* Expand/Collapse Button */}
          <div className="flex items-center space-x-2">
            {canManage && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowActions(!showActions);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <FaEllipsisV />
              </button>
            )}
            <FaChevronDown
              className={`text-gray-400 transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div
          className="border-t border-gray-100 p-4 bg-gray-50"
          style={{
            borderBottomLeftRadius: DESIGN_TOKENS.borderRadius.lg,
            borderBottomRightRadius: DESIGN_TOKENS.borderRadius.lg,
          }}
        >
          {role.description && (
            <p className="text-sm text-gray-700 mb-3">{role.description}</p>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-900">Type:</span>
              <span className="ml-2 text-gray-600">
                {role.isCustom ? "Custom" : "System"}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-900">Status:</span>
              <span className="ml-2 text-gray-600">
                {role.isActive !== false ? "Active" : "Inactive"}
              </span>
            </div>
            {role.createdAt && (
              <div className="col-span-2">
                <span className="font-medium text-gray-900">Created:</span>
                <span className="ml-2 text-gray-600">
                  {new Date(role.createdAt).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => onViewPermissions(role)}
              className="flex-1 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100"
            >
              View Permissions
            </button>
            {canManage && (
              <>
                <button
                  onClick={() => onEdit(role)}
                  className="flex-1 px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  Edit
                </button>
                {role.isCustom && (
                  <button
                    onClick={() => onDelete(role)}
                    className="flex-1 px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                  >
                    Delete
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Action Menu Overlay */}
      {showActions && (
        <div className="absolute right-4 top-16 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-32">
          <button
            onClick={() => {
              onViewPermissions(role);
              setShowActions(false);
            }}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 first:rounded-t-lg"
          >
            View Permissions
          </button>
          {canManage && (
            <>
              <button
                onClick={() => {
                  onEdit(role);
                  setShowActions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                Edit Role
              </button>
              {role.isCustom && (
                <button
                  onClick={() => {
                    onDelete(role);
                    setShowActions(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 last:rounded-b-lg"
                >
                  Delete Role
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Mobile Permission Matrix
export function MobilePermissionMatrix({
  permissions,
  onToggle,
  canEdit = false,
  groupedPermissions = {},
}) {
  const [activeGroup, setActiveGroup] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredGroups = Object.entries(groupedPermissions).filter(
    ([groupName]) => groupName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search permissions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <FaFilter className="absolute left-3 top-3 text-gray-400" />
      </div>

      {/* Permission Groups */}
      {filteredGroups.map(([groupName, groupPermissions]) => (
        <MobilePermissionGroup
          key={groupName}
          groupName={groupName}
          permissions={groupPermissions}
          isActive={activeGroup === groupName}
          onToggle={() =>
            setActiveGroup(activeGroup === groupName ? null : groupName)
          }
          onPermissionToggle={onToggle}
          canEdit={canEdit}
        />
      ))}
    </div>
  );
}

// Mobile Permission Group
function MobilePermissionGroup({
  groupName,
  permissions,
  isActive,
  onToggle,
  onPermissionToggle,
  canEdit,
}) {
  const grantedCount = permissions.filter((p) => p.granted).length;
  const totalCount = permissions.length;
  const percentage =
    totalCount > 0 ? Math.round((grantedCount / totalCount) * 100) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Group Header */}
      <button
        onClick={onToggle}
        className="w-full p-4 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-inset"
      >
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 capitalize">
              {groupName}
            </h3>
            <div className="flex items-center space-x-4 mt-1">
              <span className="text-sm text-gray-600">
                {grantedCount}/{totalCount} permissions
              </span>
              <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-24">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-900">
                {percentage}%
              </span>
            </div>
          </div>
          <FaChevronDown
            className={`text-gray-400 transition-transform duration-200 ${
              isActive ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Group Content */}
      {isActive && (
        <div className="border-t border-gray-100 p-4 space-y-3">
          {permissions.map((permission) => (
            <MobilePermissionItem
              key={permission.key}
              permission={permission}
              onToggle={onPermissionToggle}
              canEdit={canEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Mobile Permission Item
function MobilePermissionItem({ permission, onToggle, canEdit }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-900 text-sm">
          {permission.label || permission.key}
        </div>
        {permission.description && (
          <div className="text-xs text-gray-600 mt-1">
            {permission.description}
          </div>
        )}
      </div>

      <div className="flex items-center space-x-3">
        <span
          className={`text-xs font-semibold ${
            permission.granted ? "text-emerald-700" : "text-red-700"
          }`}
        >
          {permission.granted ? "GRANTED" : "DENIED"}
        </span>

        {canEdit && (
          <button
            onClick={() => onToggle(permission.key)}
            className={`w-12 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
              permission.granted ? "bg-emerald-500" : "bg-gray-300"
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${
                permission.granted ? "translate-x-6" : "translate-x-0.5"
              }`}
            />
          </button>
        )}
      </div>
    </div>
  );
}

// Mobile Stats Grid
export function MobileStatsGrid({ stats }) {
  return (
    <div className="grid grid-cols-2 gap-4 mb-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-white border border-gray-200 rounded-lg p-4 text-center"
        >
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {stat.value}
          </div>
          <div className="text-sm text-gray-600">{stat.label}</div>
          {stat.subtitle && (
            <div className="text-xs text-gray-500 mt-1">{stat.subtitle}</div>
          )}
        </div>
      ))}
    </div>
  );
}

// Mobile Navigation Drawer
export function MobileNavDrawer({ isOpen, onClose, children }) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-80 bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
          >
            <FaTimes />
          </button>
        </div>
        <div className="p-4 overflow-y-auto h-full pb-20">{children}</div>
      </div>
    </>
  );
}

// Mobile Filter Panel
export function MobileFilterPanel({
  isOpen,
  onClose,
  filters,
  onFilterChange,
  onClearFilters,
}) {
  return (
    <div
      className={`fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40 transform transition-transform duration-300 ease-in-out ${
        isOpen ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
          >
            <FaTimes />
          </button>
        </div>

        <div className="space-y-4 max-h-64 overflow-y-auto">
          {filters.map((filter, index) => (
            <div key={index}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {filter.label}
              </label>
              {filter.type === "select" ? (
                <select
                  value={filter.value}
                  onChange={(e) => onFilterChange(filter.key, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  {filter.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={filter.type}
                  value={filter.value}
                  onChange={(e) => onFilterChange(filter.key, e.target.value)}
                  placeholder={filter.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              )}
            </div>
          ))}
        </div>

        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClearFilters}
            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Clear All
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}

// Responsive Breakpoint Hook
export function useResponsive() {
  const [breakpoint, setBreakpoint] = useState("lg");

  useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth;
      if (width < 640) setBreakpoint("sm");
      else if (width < 768) setBreakpoint("md");
      else if (width < 1024) setBreakpoint("lg");
      else if (width < 1280) setBreakpoint("xl");
      else setBreakpoint("2xl");
    };

    updateBreakpoint();
    window.addEventListener("resize", updateBreakpoint);
    return () => window.removeEventListener("resize", updateBreakpoint);
  }, []);

  return {
    breakpoint,
    isMobile: breakpoint === "sm",
    isTablet: breakpoint === "md",
    isDesktop: ["lg", "xl", "2xl"].includes(breakpoint),
  };
}

export default {
  MobileRoleCard,
  MobilePermissionMatrix,
  MobileStatsGrid,
  MobileNavDrawer,
  MobileFilterPanel,
  useResponsive,
};
