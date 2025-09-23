import "@testing-library/jest-dom";
import { beforeAll, afterEach, afterAll, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";

// Mock server for API calls
export const server = setupServer(
  // Default handlers
  http.get("/api/auth/me", () => {
    return HttpResponse.json({
      id: "test-user-id",
      name: "Test User",
      email: "test@example.com",
      role: "employee",
    });
  }),

  http.get("/api/permissions/my", () => {
    return HttpResponse.json({
      permissions: {
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
        "team-view-all": false,
      },
      role: "employee",
    });
  }),

  http.get("/api/roles", () => {
    return HttpResponse.json([
      {
        name: "admin",
        displayName: "Administrator",
        description: "Full system access",
        color: "red",
        isCustom: false,
        isActive: true,
        permissionCount: 50,
        totalPermissions: 50,
        userCount: 1,
      },
      {
        name: "manager",
        displayName: "Manager",
        description: "Team management access",
        color: "blue",
        isCustom: false,
        isActive: true,
        permissionCount: 30,
        totalPermissions: 50,
        userCount: 3,
      },
      {
        name: "employee",
        displayName: "Employee",
        description: "Basic user access",
        color: "green",
        isCustom: false,
        isActive: true,
        permissionCount: 15,
        totalPermissions: 50,
        userCount: 10,
      },
    ]);
  }),

  http.get("/api/roles/:name/permissions", ({ params }) => {
    const rolePermissions = {
      admin: {
        "dashboard-view-all": true,
        "team-view-all": true,
        "settings-manage-roles": true,
        "tasks-add": true,
        "tasks-edit": true,
        "tasks-delete": true,
      },
      manager: {
        "dashboard-view-team": true,
        "team-view-team": true,
        "tasks-add": true,
        "tasks-edit": true,
        "tasks-delete": false,
      },
      employee: {
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
        "tasks-edit": false,
        "tasks-delete": false,
      },
    };

    return HttpResponse.json({
      role: params.name,
      permissions: rolePermissions[params.name] || {},
      permissionCount: Object.values(rolePermissions[params.name] || {}).filter(
        (p) => p
      ).length,
      totalPermissions: Object.keys(rolePermissions[params.name] || {}).length,
    });
  })
);

// Start server before all tests
beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

// Clean up after each test case
afterEach(() => {
  cleanup();
  server.resetHandlers();
});

// Close server after all tests
afterAll(() => {
  server.close();
});

// Mock window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Global test utilities
global.createMockUser = (overrides = {}) => ({
  id: "test-user-id",
  name: "Test User",
  email: "test@example.com",
  role: "employee",
  isActive: true,
  ...overrides,
});

global.createMockPermissions = (overrides = {}) => ({
  "dashboard-view-self": true,
  "tasks-view-self": true,
  "tasks-add": false,
  "team-view-all": false,
  "settings-manage-roles": false,
  ...overrides,
});

global.createMockRole = (overrides = {}) => ({
  name: "test-role",
  displayName: "Test Role",
  description: "Test role for testing",
  color: "blue",
  isCustom: true,
  isActive: true,
  permissionCount: 5,
  totalPermissions: 10,
  userCount: 2,
  ...overrides,
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;

// Mock sessionStorage
const sessionStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.sessionStorage = sessionStorageMock;
