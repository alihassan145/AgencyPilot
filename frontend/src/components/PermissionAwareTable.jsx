import React, { useState, useMemo } from "react";
import { useDataFiltering } from "../utils/dataFiltering";
import { AccessLevelIndicator } from "./DataFilteringComponents";

/**
 * PermissionAwareTable - A comprehensive table component that handles
 * permission-based data filtering, column visibility, and action buttons
 */
export default function PermissionAwareTable({
  resource,
  data = [],
  columns = [],
  loading = false,
  onEdit = null,
  onDelete = null,
  onView = null,
  onBulkAction = null,
  searchable = true,
  filterable = true,
  exportable = true,
  selectable = false,
  className = "",
  emptyMessage = "No data available",
  loadingMessage = "Loading...",
  title = null,
  subtitle = null,
}) {
  const {
    processData,
    getColumns,
    getAvailableActions,
    accessLevel,
    userRole,
  } = useDataFiltering(resource);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [filters, setFilters] = useState({});

  const actions = getAvailableActions();
  const visibleColumns = getColumns(columns);

  // Process and filter data
  const processedData = useMemo(() => {
    let filtered = processData(data);

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter((item) =>
        Object.values(item).some((value) =>
          String(value).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Apply column filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        filtered = filtered.filter((item) =>
          String(item[key]).toLowerCase().includes(String(value).toLowerCase())
        );
      }
    });

    // Apply sorting
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue < bValue) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }

    return filtered;
  }, [data, searchTerm, filters, sortConfig, processData]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedItems(processedData.map((item) => item.id || item._id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (itemId, checked) => {
    if (checked) {
      setSelectedItems((prev) => [...prev, itemId]);
    } else {
      setSelectedItems((prev) => prev.filter((id) => id !== itemId));
    }
  };

  const handleExport = () => {
    const csvContent = [
      visibleColumns
        .filter((col) => col.key !== "actions")
        .map((col) => col.label)
        .join(","),
      ...processedData.map((item) =>
        visibleColumns
          .filter((col) => col.key !== "actions")
          .map((col) => `"${item[col.key] || ""}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${resource}_export.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) return "↕️";
    return sortConfig.direction === "asc" ? "↑" : "↓";
  };

  const renderCell = (item, column) => {
    if (column.render) {
      return column.render(item, { onEdit, onDelete, onView });
    }

    const value = item[column.key];

    // Handle different data types
    if (value === null || value === undefined) return "-";
    if (typeof value === "boolean") return value ? "✅" : "❌";
    if (value instanceof Date) return value.toLocaleDateString();
    if (typeof value === "object" && value.name) return value.name;

    return String(value);
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow ${className}`}>
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-500">{loadingMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      {/* Header */}
      {(title ||
        subtitle ||
        searchable ||
        actions.canCreate ||
        actions.canExport) && (
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              {title && (
                <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                  <span>{title}</span>
                  <AccessLevelIndicator resource={resource} />
                </h2>
              )}
              {subtitle && <p className="text-gray-600 mt-1">{subtitle}</p>}
            </div>

            <div className="flex items-center space-x-3">
              {actions.canExport && exportable && (
                <button
                  onClick={handleExport}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
                >
                  <span>📊</span>
                  <span>Export</span>
                </button>
              )}

              {selectedItems.length > 0 && onBulkAction && (
                <button
                  onClick={() => onBulkAction(selectedItems)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
                >
                  <span>⚡</span>
                  <span>Bulk Actions ({selectedItems.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Search and Filters */}
          {(searchable || filterable) && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
              {searchable && (
                <div>
                  <input
                    type="text"
                    placeholder={`Search ${resource}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              )}

              {filterable &&
                visibleColumns.slice(0, 3).map(
                  (column) =>
                    column.filterable !== false &&
                    column.key !== "actions" && (
                      <div key={column.key}>
                        <input
                          type="text"
                          placeholder={`Filter by ${column.label}...`}
                          value={filters[column.key] || ""}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              [column.key]: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                      </div>
                    )
                )}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {selectable && (
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={
                      selectedItems.length === processedData.length &&
                      processedData.length > 0
                    }
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                </th>
              )}

              {visibleColumns.map((column) => (
                <th
                  key={column.key}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide cursor-pointer hover:bg-gray-100"
                  onClick={() =>
                    column.sortable !== false && handleSort(column.key)
                  }
                >
                  <div className="flex items-center space-x-1">
                    <span>{column.label}</span>
                    {column.sortable !== false && (
                      <span className="text-gray-400">
                        {getSortIcon(column.key)}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {processedData.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + (selectable ? 1 : 0)}
                  className="px-6 py-8 text-center text-gray-500"
                >
                  <div className="flex flex-col items-center">
                    <div className="text-4xl mb-2">📋</div>
                    <p>{emptyMessage}</p>
                    {accessLevel && (
                      <p className="text-sm mt-1">
                        Showing data with {accessLevel} access level
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              processedData.map((item, index) => {
                const itemId = item.id || item._id || index;
                const isSelected = selectedItems.includes(itemId);

                return (
                  <tr
                    key={itemId}
                    className={`hover:bg-gray-50 transition-colors ${
                      isSelected ? "bg-indigo-50" : ""
                    }`}
                  >
                    {selectable && (
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) =>
                            handleSelectItem(itemId, e.target.checked)
                          }
                          className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                        />
                      </td>
                    )}

                    {visibleColumns.map((column) => (
                      <td
                        key={column.key}
                        className="px-6 py-4 whitespace-nowrap"
                      >
                        <div
                          className={
                            column.className || "text-sm text-gray-900"
                          }
                        >
                          {renderCell(item, column)}
                        </div>
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {processedData.length > 0 && (
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div>
              Showing {processedData.length} of {data.length} {resource}
              {accessLevel && ` (${accessLevel} access)`}
            </div>

            {selectedItems.length > 0 && (
              <div>{selectedItems.length} selected</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Simplified table component for basic use cases
 */
export function SimplePermissionTable({
  resource,
  data,
  columns,
  onEdit,
  onDelete,
  title,
  ...props
}) {
  return (
    <PermissionAwareTable
      resource={resource}
      data={data}
      columns={columns}
      onEdit={onEdit}
      onDelete={onDelete}
      title={title}
      searchable={true}
      filterable={false}
      selectable={false}
      {...props}
    />
  );
}

/**
 * Card-based view for mobile-friendly display
 */
export function PermissionAwareCards({
  resource,
  data = [],
  renderCard,
  loading = false,
  className = "",
  emptyMessage = "No data available",
}) {
  const { processData, accessLevel } = useDataFiltering(resource);
  const processedData = processData(data);

  if (loading) {
    return (
      <div
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
      >
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (processedData.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-2">📋</div>
        <p className="text-gray-500">{emptyMessage}</p>
        {accessLevel && (
          <p className="text-sm text-gray-400 mt-1">
            Showing data with {accessLevel} access level
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
    >
      {processedData.map((item, index) => (
        <div key={item.id || item._id || index}>{renderCard(item)}</div>
      ))}
    </div>
  );
}
