import React, { useState } from "react";
import { RESPONSIVE_TABLES, TOUCH_FRIENDLY } from "../styles/responsiveSystem";

/**
 * ResponsiveTable - Mobile-friendly table component
 */
export function ResponsiveTable({
  columns = [],
  data = [],
  keyField = "id",
  className = "",
  mobileCardView = true,
  loading = false,
  emptyMessage = "No data available",
  onRowClick,
}) {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc");

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedData = React.useMemo(() => {
    if (!sortField) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, sortField, sortDirection]);

  if (loading) {
    return <TableSkeleton columns={columns} />;
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-4xl mb-4">📄</div>
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`${RESPONSIVE_TABLES.wrapper} ${className}`}>
      {/* Desktop Table View */}
      <table className={`${RESPONSIVE_TABLES.table} hidden sm:table`}>
        <thead className="bg-gray-50">
          <tr>
            {columns.map((column, index) => (
              <TableHeader
                key={index}
                column={column}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
              />
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {sortedData.map((row, index) => (
            <TableRow
              key={row[keyField] || index}
              row={row}
              columns={columns}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            />
          ))}
        </tbody>
      </table>

      {/* Mobile Card View */}
      {mobileCardView && (
        <div className="sm:hidden space-y-4">
          {sortedData.map((row, index) => (
            <MobileCard
              key={row[keyField] || index}
              row={row}
              columns={columns}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * TableHeader - Sortable table header cell
 */
function TableHeader({ column, sortField, sortDirection, onSort }) {
  const isSortable = column.sortable !== false;
  const isActive = sortField === column.field;

  return (
    <th
      className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
        column.className || ""
      } ${column.hideOnMobile ? RESPONSIVE_TABLES.hideOnMobile : ""}`}
    >
      {isSortable ? (
        <button
          onClick={() => onSort(column.field)}
          className={`${TOUCH_FRIENDLY.focus} flex items-center space-x-1 hover:text-gray-700 transition-colors`}
        >
          <span>{column.header}</span>
          <div className="flex flex-col">
            <svg
              className={`w-3 h-3 ${
                isActive && sortDirection === "asc"
                  ? "text-gray-900"
                  : "text-gray-400"
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
            <svg
              className={`w-3 h-3 -mt-1 ${
                isActive && sortDirection === "desc"
                  ? "text-gray-900"
                  : "text-gray-400"
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </button>
      ) : (
        column.header
      )}
    </th>
  );
}

/**
 * TableRow - Desktop table row
 */
function TableRow({ row, columns, onClick }) {
  return (
    <tr
      className={`${
        onClick
          ? "cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition-colors"
          : ""
      }`}
      onClick={onClick}
    >
      {columns.map((column, index) => (
        <td
          key={index}
          className={`px-6 py-4 whitespace-nowrap text-sm ${
            column.className || "text-gray-900"
          } ${column.hideOnMobile ? RESPONSIVE_TABLES.hideOnMobile : ""}`}
        >
          {column.render
            ? column.render(row[column.field], row)
            : row[column.field]}
        </td>
      ))}
    </tr>
  );
}

/**
 * MobileCard - Mobile card view for table data
 */
function MobileCard({ row, columns, onClick }) {
  return (
    <div
      className={`bg-white border border-gray-200 rounded-lg p-4 ${
        onClick
          ? `cursor-pointer ${TOUCH_FRIENDLY.hover} ${TOUCH_FRIENDLY.focus} transition-colors`
          : ""
      }`}
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      role={onClick ? "button" : undefined}
    >
      <div className="space-y-3">
        {columns
          .filter((column) => !column.hideOnMobile)
          .map((column, index) => (
            <div key={index} className="flex justify-between items-start">
              <div className="text-sm font-medium text-gray-500 flex-shrink-0 mr-4">
                {column.header}
              </div>
              <div className="text-sm text-gray-900 text-right flex-1 min-w-0">
                {column.render
                  ? column.render(row[column.field], row)
                  : row[column.field]}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

/**
 * TableSkeleton - Loading skeleton for table
 */
function TableSkeleton({ columns, rows = 5 }) {
  return (
    <div className="animate-pulse">
      {/* Desktop skeleton */}
      <div className="hidden sm:block">
        <div className="bg-gray-50 rounded-t-lg p-4">
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }}
          >
            {columns.map((_, index) => (
              <div key={index} className="h-4 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
        <div className="bg-white divide-y divide-gray-200">
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div key={rowIndex} className="p-4">
              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns: `repeat(${columns.length}, 1fr)`,
                }}
              >
                {columns.map((_, colIndex) => (
                  <div key={colIndex} className="h-4 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile skeleton */}
      <div className="sm:hidden space-y-4">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="bg-white border border-gray-200 rounded-lg p-4"
          >
            <div className="space-y-3">
              {columns.slice(0, 3).map((_, colIndex) => (
                <div key={colIndex} className="flex justify-between">
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ResponsiveTablePagination - Pagination component for tables
 */
export function ResponsiveTablePagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  itemsPerPage = 10,
  onPageChange,
  onItemsPerPageChange,
  className = "",
}) {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const getVisiblePages = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, "...");
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push("...", totalPages);
    } else {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  };

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${className}`}
    >
      {/* Items info */}
      <div className="text-sm text-gray-700">
        Showing <span className="font-medium">{startItem}</span> to{" "}
        <span className="font-medium">{endItem}</span> of{" "}
        <span className="font-medium">{totalItems}</span> results
      </div>

      {/* Pagination controls */}
      <div className="flex items-center space-x-2">
        {/* Items per page selector */}
        <select
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange?.(Number(e.target.value))}
          className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
        </select>

        {/* Page navigation */}
        <nav className="flex items-center space-x-1">
          <button
            onClick={() => onPageChange?.(currentPage - 1)}
            disabled={currentPage <= 1}
            className={`${TOUCH_FRIENDLY.button} px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors`}
          >
            Previous
          </button>

          <div className="hidden sm:flex items-center space-x-1">
            {getVisiblePages().map((page, index) => (
              <button
                key={index}
                onClick={() =>
                  typeof page === "number" ? onPageChange?.(page) : undefined
                }
                disabled={page === "..."}
                className={`${
                  TOUCH_FRIENDLY.button
                } px-3 py-1 text-sm border rounded-md transition-colors ${
                  page === currentPage
                    ? "bg-blue-600 text-white border-blue-600"
                    : page === "..."
                    ? "border-transparent cursor-default"
                    : "border-gray-300 hover:bg-gray-50"
                }`}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => onPageChange?.(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className={`${TOUCH_FRIENDLY.button} px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors`}
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  );
}

export default {
  ResponsiveTable,
  ResponsiveTablePagination,
};
