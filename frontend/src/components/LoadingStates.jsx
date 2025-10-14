import React from "react";
import { DESIGN_TOKENS, COMPONENT_STYLES } from "../styles/roleDesignSystem";

// Skeleton Loading Components for Role Management

export function RoleCardSkeleton() {
  return (
    <div
      className="animate-pulse bg-white border border-gray-200 shadow-sm"
      style={{
        padding: DESIGN_TOKENS.spacing["2xl"],
        borderRadius: DESIGN_TOKENS.borderRadius.xl,
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-5">
          {/* Role Badge Skeleton */}
          <div
            className="bg-gray-200 rounded-full"
            style={{ width: "3.5rem", height: "3.5rem" }}
          />

          {/* Role Info Skeleton */}
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <div className="h-6 bg-gray-200 rounded w-32" />
              <div className="h-5 bg-gray-200 rounded w-16" />
            </div>
            <div className="h-4 bg-gray-200 rounded w-64 mb-3" />
            <div className="flex items-center space-x-6">
              <div className="h-3 bg-gray-200 rounded w-16" />
              <div className="h-3 bg-gray-200 rounded w-20" />
              <div className="h-3 bg-gray-200 rounded w-24" />
            </div>
          </div>
        </div>

        {/* Actions Skeleton */}
        <div className="flex items-center space-x-2">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="bg-gray-200 rounded-lg"
              style={{ width: "2.75rem", height: "2.75rem" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div
      className="animate-pulse bg-white border border-gray-200 shadow-sm"
      style={{
        padding: DESIGN_TOKENS.spacing["2xl"],
        borderRadius: DESIGN_TOKENS.borderRadius.xl,
      }}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="h-4 bg-gray-200 rounded w-20 mb-2" />
          <div className="h-8 bg-gray-200 rounded w-12 mb-2" />
          <div className="h-3 bg-gray-200 rounded w-16" />
        </div>
        <div
          className="bg-gray-200 rounded-xl"
          style={{ width: "3.5rem", height: "3.5rem" }}
        />
      </div>
    </div>
  );
}

export function PermissionMatrixSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div
        className="animate-pulse bg-gradient-to-r from-gray-300 to-gray-400 rounded-xl"
        style={{ height: "12rem" }}
      />

      {/* Bulk Actions Skeleton */}
      <div
        className="animate-pulse bg-gray-50 border border-gray-200 rounded-lg"
        style={{ padding: DESIGN_TOKENS.spacing.lg }}
      >
        <div className="h-4 bg-gray-200 rounded w-24 mb-4" />
        <div className="flex flex-wrap gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-6 bg-gray-200 rounded-full w-32" />
          ))}
        </div>
      </div>

      {/* Permission Groups Skeleton */}
      <div className="space-y-4">
        {[...Array(3)].map((_, groupIndex) => (
          <div
            key={groupIndex}
            className="animate-pulse bg-white border border-gray-200 rounded-lg shadow-sm"
          >
            {/* Group Header */}
            <div
              className="border-b border-gray-200"
              style={{ padding: DESIGN_TOKENS.spacing["2xl"] }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className="bg-gray-200 rounded-lg"
                    style={{ width: "2.5rem", height: "2.5rem" }}
                  />
                  <div>
                    <div className="h-5 bg-gray-200 rounded w-32 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-48" />
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="h-6 bg-gray-200 rounded-full w-24" />
                  <div className="flex space-x-1">
                    <div className="w-8 h-8 bg-gray-200 rounded-lg" />
                    <div className="w-8 h-8 bg-gray-200 rounded-lg" />
                  </div>
                </div>
              </div>
            </div>

            {/* Permission Items */}
            <div style={{ padding: DESIGN_TOKENS.spacing["2xl"] }}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[...Array(6)].map((_, itemIndex) => (
                  <div
                    key={itemIndex}
                    className="bg-gray-50 border border-gray-200 rounded-lg"
                    style={{ padding: DESIGN_TOKENS.spacing.lg }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <div className="h-4 bg-gray-200 rounded w-24" />
                          <div className="h-4 bg-gray-200 rounded-full w-12" />
                        </div>
                        <div className="h-3 bg-gray-200 rounded w-16" />
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="h-3 bg-gray-200 rounded w-12" />
                        <div className="w-6 h-6 bg-gray-200 rounded-full" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RoleManagementSkeleton() {
  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="h-8 bg-gray-200 rounded w-64 mb-2" />
            <div className="h-5 bg-gray-200 rounded w-96" />
          </div>
          <div className="h-12 bg-gray-200 rounded-lg w-32" />
        </div>

        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>

        {/* Analytics Card Skeleton */}
        <div
          className="bg-white border border-gray-200 rounded-lg shadow-sm mb-8"
          style={{ padding: DESIGN_TOKENS.spacing["2xl"] }}
        >
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-48 mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="text-center">
                  <div className="h-8 bg-gray-200 rounded w-16 mx-auto mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-24 mx-auto" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Roles List Skeleton */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div
            className="border-b border-gray-200"
            style={{ padding: DESIGN_TOKENS.spacing["2xl"] }}
          >
            <div className="animate-pulse h-6 bg-gray-200 rounded w-24" />
          </div>
          <div className="divide-y divide-gray-200">
            {[...Array(5)].map((_, i) => (
              <RoleCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Loading Spinner Component
export function LoadingSpinner({ size = "md", color = "indigo" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-12 h-12",
  };

  const colorClasses = {
    indigo: "text-indigo-600",
    blue: "text-blue-600",
    emerald: "text-emerald-600",
    slate: "text-slate-600",
  };

  return (
    <div className="flex items-center justify-center">
      <div
        className={`${sizeClasses[size]} ${colorClasses[color]} animate-spin`}
        style={{
          borderRadius: "50%",
          border: "2px solid currentColor",
          borderTopColor: "transparent",
        }}
      />
    </div>
  );
}

// Loading Overlay Component
export function LoadingOverlay({ message = "Loading..." }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div
        className="bg-white rounded-lg shadow-xl flex items-center space-x-4"
        style={{
          padding: DESIGN_TOKENS.spacing["2xl"],
          borderRadius: DESIGN_TOKENS.borderRadius.xl,
        }}
      >
        <LoadingSpinner size="lg" />
        <span className="text-lg font-medium text-gray-900">{message}</span>
      </div>
    </div>
  );
}

// Button Loading State
export function ButtonLoading({ children, loading, ...props }) {
  return (
    <button {...props} disabled={loading || props.disabled}>
      <div className="flex items-center justify-center">
        {loading && <LoadingSpinner size="sm" color="white" className="mr-2" />}
        {children}
      </div>
    </button>
  );
}

// Generic Card Loading Skeleton
export function CardSkeleton() {
  return (
    <div className="animate-pulse bg-white border border-gray-200 rounded-lg shadow-sm p-6">
      <div className="h-5 bg-gray-200 rounded w-32 mb-4" />
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
      </div>
    </div>
  );
}

// Generic Table Loading Skeleton
export function TableSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-8 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}

const LoadingStatesObj = {
  RoleCardSkeleton,
  StatCardSkeleton,
  PermissionMatrixSkeleton,
  RoleManagementSkeleton,
  LoadingSpinner,
  LoadingOverlay,
  ButtonLoading,
  Card: CardSkeleton,
  Table: TableSkeleton,
};

export const LoadingStates = LoadingStatesObj;
export default LoadingStatesObj;
