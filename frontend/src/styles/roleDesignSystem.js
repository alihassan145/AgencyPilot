// Role-Based Design System
// Centralized color palette, design tokens, and styling utilities for role-based components

// Global Color Palette - Base colors used throughout the application
export const GLOBAL_COLORS = {
  // Primary brand colors
  primary: {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bfdbfe",
    300: "#93c5fd",
    400: "#60a5fa",
    500: "#3b82f6",
    600: "#2563eb",
    700: "#1d4ed8",
    800: "#1e40af",
    900: "#1e3a8a",
  },

  // Semantic colors
  success: {
    50: "#ecfdf5",
    100: "#d1fae5",
    200: "#a7f3d0",
    300: "#6ee7b7",
    400: "#34d399",
    500: "#10b981",
    600: "#059669",
    700: "#047857",
    800: "#065f46",
    900: "#064e3b",
  },

  warning: {
    50: "#fffbeb",
    100: "#fef3c7",
    200: "#fde68a",
    300: "#fcd34d",
    400: "#fbbf24",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
    800: "#92400e",
    900: "#78350f",
  },

  error: {
    50: "#fef2f2",
    100: "#fee2e2",
    200: "#fecaca",
    300: "#fca5a5",
    400: "#f87171",
    500: "#ef4444",
    600: "#dc2626",
    700: "#b91c1c",
    800: "#991b1b",
    900: "#7f1d1d",
  },

  // Neutral colors
  gray: {
    50: "#f9fafb",
    100: "#f3f4f6",
    200: "#e5e7eb",
    300: "#d1d5db",
    400: "#9ca3af",
    500: "#6b7280",
    600: "#4b5563",
    700: "#374151",
    800: "#1f2937",
    900: "#111827",
  },
};

// Role Color Palette - Standardized across all components
export const ROLE_COLORS = {
  admin: {
    primary: GLOBAL_COLORS.error[600],
    light: GLOBAL_COLORS.error[50],
    medium: GLOBAL_COLORS.error[200],
    dark: GLOBAL_COLORS.error[800],
    text: GLOBAL_COLORS.error[900],
    border: GLOBAL_COLORS.error[300],
    hover: GLOBAL_COLORS.error[100],
    gradient: "from-red-500 to-red-600",
    tailwind: {
      bg: "bg-red-600",
      bgLight: "bg-red-50",
      bgMedium: "bg-red-200",
      bgDark: "bg-red-800",
      text: "text-red-900",
      textLight: "text-red-700",
      border: "border-red-300",
      hover: "hover:bg-red-100",
      ring: "ring-red-500",
      focus: "focus:ring-red-500",
    },
  },
  manager: {
    primary: GLOBAL_COLORS.warning[600],
    light: GLOBAL_COLORS.warning[50],
    medium: GLOBAL_COLORS.warning[200],
    dark: GLOBAL_COLORS.warning[800],
    text: GLOBAL_COLORS.warning[900],
    border: GLOBAL_COLORS.warning[300],
    hover: GLOBAL_COLORS.warning[100],
    gradient: "from-orange-500 to-orange-600",
    tailwind: {
      bg: "bg-orange-600",
      bgLight: "bg-orange-50",
      bgMedium: "bg-orange-200",
      bgDark: "bg-orange-800",
      text: "text-orange-900",
      textLight: "text-orange-700",
      border: "border-orange-300",
      hover: "hover:bg-orange-100",
      ring: "ring-orange-500",
      focus: "focus:ring-orange-500",
    },
  },
  employee: {
    primary: GLOBAL_COLORS.primary[600],
    light: GLOBAL_COLORS.primary[50],
    medium: GLOBAL_COLORS.primary[200],
    dark: GLOBAL_COLORS.primary[800],
    text: GLOBAL_COLORS.primary[900],
    border: GLOBAL_COLORS.primary[300],
    hover: GLOBAL_COLORS.primary[100],
    gradient: "from-blue-500 to-blue-600",
    tailwind: {
      bg: "bg-blue-600",
      bgLight: "bg-blue-50",
      bgMedium: "bg-blue-200",
      bgDark: "bg-blue-800",
      text: "text-blue-900",
      textLight: "text-blue-700",
      border: "border-blue-300",
      hover: "hover:bg-blue-100",
      ring: "ring-blue-500",
      focus: "focus:ring-blue-500",
    },
  },
  client: {
    primary: GLOBAL_COLORS.success[600],
    light: GLOBAL_COLORS.success[50],
    medium: GLOBAL_COLORS.success[200],
    dark: GLOBAL_COLORS.success[800],
    text: GLOBAL_COLORS.success[900],
    border: GLOBAL_COLORS.success[300],
    hover: GLOBAL_COLORS.success[100],
    gradient: "from-emerald-500 to-emerald-600",
    tailwind: {
      bg: "bg-emerald-600",
      bgLight: "bg-emerald-50",
      bgMedium: "bg-emerald-200",
      bgDark: "bg-emerald-800",
      text: "text-emerald-900",
      textLight: "text-emerald-700",
      border: "border-emerald-300",
      hover: "hover:bg-emerald-100",
      ring: "ring-emerald-500",
      focus: "focus:ring-emerald-500",
    },
  },
  // Additional colors for custom roles
  purple: {
    primary: "#7c3aed", // violet-600
    light: "#f5f3ff", // violet-50
    medium: "#c4b5fd", // violet-200
    dark: "#5b21b6", // violet-800
    text: "#4c1d95", // violet-900
    border: "#a78bfa", // violet-300
    hover: "#ede9fe", // violet-100
    gradient: "from-violet-500 to-violet-600",
    tailwind: {
      bg: "bg-violet-600",
      bgLight: "bg-violet-50",
      bgMedium: "bg-violet-200",
      bgDark: "bg-violet-800",
      text: "text-violet-900",
      textLight: "text-violet-700",
      border: "border-violet-300",
      hover: "hover:bg-violet-100",
      ring: "ring-violet-500",
      focus: "focus:ring-violet-500",
    },
  },
  indigo: {
    primary: "#4f46e5", // indigo-600
    light: "#eef2ff", // indigo-50
    medium: "#c7d2fe", // indigo-200
    dark: "#3730a3", // indigo-800
    text: "#312e81", // indigo-900
    border: "#a5b4fc", // indigo-300
    hover: "#e0e7ff", // indigo-100
    gradient: "from-indigo-500 to-indigo-600",
    tailwind: {
      bg: "bg-indigo-600",
      bgLight: "bg-indigo-50",
      bgMedium: "bg-indigo-200",
      bgDark: "bg-indigo-800",
      text: "text-indigo-900",
      textLight: "text-indigo-700",
      border: "border-indigo-300",
      hover: "hover:bg-indigo-100",
      ring: "ring-indigo-500",
      focus: "focus:ring-indigo-500",
    },
  },
  slate: {
    primary: "#475569", // slate-600
    light: "#f8fafc", // slate-50
    medium: "#cbd5e1", // slate-200
    dark: "#334155", // slate-800
    text: "#0f172a", // slate-900
    border: "#94a3b8", // slate-300
    hover: "#f1f5f9", // slate-100
    gradient: "from-slate-500 to-slate-600",
    tailwind: {
      bg: "bg-slate-600",
      bgLight: "bg-slate-50",
      bgMedium: "bg-slate-200",
      bgDark: "bg-slate-800",
      text: "text-slate-900",
      textLight: "text-slate-700",
      border: "border-slate-300",
      hover: "hover:bg-slate-100",
      ring: "ring-slate-500",
      focus: "focus:ring-slate-500",
    },
  },
};

// Permission Access Level Colors
export const ACCESS_LEVEL_COLORS = {
  all: {
    primary: "#2563eb", // blue-600
    light: "#eff6ff", // blue-50
    text: "#1e3a8a", // blue-900
    border: "#93c5fd", // blue-300
    tailwind: {
      bg: "bg-blue-600",
      bgLight: "bg-blue-50",
      text: "text-blue-900",
      textLight: "text-blue-700",
      border: "border-blue-300",
    },
  },
  team: {
    primary: "#059669", // emerald-600
    light: "#ecfdf5", // emerald-50
    text: "#064e3b", // emerald-900
    border: "#6ee7b7", // emerald-300
    tailwind: {
      bg: "bg-emerald-600",
      bgLight: "bg-emerald-50",
      text: "text-emerald-900",
      textLight: "text-emerald-700",
      border: "border-emerald-300",
    },
  },
  self: {
    primary: "#d97706", // amber-600
    light: "#fffbeb", // amber-50
    text: "#92400e", // amber-800
    border: "#fcd34d", // amber-300
    tailwind: {
      bg: "bg-amber-600",
      bgLight: "bg-amber-50",
      text: "text-amber-800",
      textLight: "text-amber-700",
      border: "border-amber-300",
    },
  },
  none: {
    primary: "#6b7280", // gray-500
    light: "#f9fafb", // gray-50
    text: "#374151", // gray-700
    border: "#d1d5db", // gray-300
    tailwind: {
      bg: "bg-gray-500",
      bgLight: "bg-gray-50",
      text: "text-gray-700",
      textLight: "text-gray-600",
      border: "border-gray-300",
    },
  },
};

// Design Tokens
export const DESIGN_TOKENS = {
  // Spacing
  spacing: {
    xs: "0.25rem", // 4px
    sm: "0.5rem", // 8px
    md: "0.75rem", // 12px
    lg: "1rem", // 16px
    xl: "1.5rem", // 24px
    "2xl": "2rem", // 32px
    "3xl": "3rem", // 48px
  },

  // Border Radius
  borderRadius: {
    sm: "0.25rem", // 4px
    md: "0.375rem", // 6px
    lg: "0.5rem", // 8px
    xl: "0.75rem", // 12px
    "2xl": "1rem", // 16px
    full: "9999px",
  },

  // Typography
  typography: {
    fontSizes: {
      xs: "0.75rem", // 12px
      sm: "0.875rem", // 14px
      base: "1rem", // 16px
      lg: "1.125rem", // 18px
      xl: "1.25rem", // 20px
      "2xl": "1.5rem", // 24px
      "3xl": "1.875rem", // 30px
    },
    fontWeights: {
      normal: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
    },
    lineHeights: {
      tight: "1.25",
      normal: "1.5",
      relaxed: "1.75",
    },
  },

  // Shadows
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  },

  // Transitions
  transitions: {
    fast: "150ms ease-in-out",
    normal: "200ms ease-in-out",
    slow: "300ms ease-in-out",
  },
};

// Component Style Presets - Unified design patterns
export const COMPONENT_STYLES = {
  // Button Styles - Consistent across all components
  button: {
    base: "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed",
    sizes: {
      xs: "px-2.5 py-1.5 text-xs",
      sm: "px-3 py-2 text-sm",
      md: "px-4 py-2.5 text-sm",
      lg: "px-6 py-3 text-base",
      xl: "px-8 py-4 text-base",
    },
    variants: {
      primary: `text-white bg-gradient-to-r ${GLOBAL_COLORS.primary[600]} hover:from-blue-600 hover:to-blue-700 shadow-sm hover:shadow-md focus:ring-blue-500`,
      secondary: `text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 shadow-sm focus:ring-gray-500`,
      success: `text-white bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 shadow-sm hover:shadow-md focus:ring-green-500`,
      warning: `text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-sm hover:shadow-md focus:ring-orange-500`,
      danger: `text-white bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-sm hover:shadow-md focus:ring-red-500`,
      ghost:
        "text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:ring-gray-500",
      outline:
        "text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-500",
    },
  },

  // Card Styles - Consistent elevation and spacing
  card: {
    base: "bg-white rounded-lg border shadow-sm transition-shadow duration-200",
    variants: {
      default: "border-gray-200",
      elevated: "border-gray-200 shadow-md hover:shadow-lg",
      interactive:
        "border-gray-200 hover:shadow-md hover:border-gray-300 cursor-pointer",
      success: "border-green-200 bg-green-50",
      warning: "border-orange-200 bg-orange-50",
      error: "border-red-200 bg-red-50",
    },
    padding: {
      none: "",
      sm: "p-4",
      md: "p-6",
      lg: "p-8",
    },
    radius: {
      sm: "rounded",
      md: "rounded-lg",
      lg: "rounded-xl",
    },
  },

  // Badge Styles - Consistent status indicators
  badge: {
    base: "inline-flex items-center font-medium rounded-full",
    sizes: {
      xs: "px-2 py-0.5 text-xs",
      sm: "px-2.5 py-0.5 text-xs",
      md: "px-3 py-1 text-sm",
      lg: "px-4 py-1.5 text-sm",
    },
    variants: {
      default: `bg-gray-100 text-gray-800`,
      primary: `bg-blue-100 text-blue-800`,
      success: `bg-green-100 text-green-800`,
      warning: `bg-orange-100 text-orange-800`,
      error: `bg-red-100 text-red-800`,
      info: `bg-indigo-100 text-indigo-800`,
    },
  },

  // Input Styles - Consistent form elements
  input: {
    base: "block w-full rounded-lg border shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0",
    sizes: {
      sm: "px-3 py-2 text-sm",
      md: "px-3 py-2.5 text-sm",
      lg: "px-4 py-3 text-base",
    },
    variants: {
      default: `border-gray-300 focus:border-blue-500 focus:ring-blue-500`,
      error: `border-red-300 focus:border-red-500 focus:ring-red-500`,
      success: `border-green-300 focus:border-green-500 focus:ring-green-500`,
      warning: `border-orange-300 focus:border-orange-500 focus:ring-orange-500`,
    },
  },

  // Loading States - Consistent loading indicators
  loading: {
    spinner:
      "animate-spin rounded-full border-2 border-gray-300 border-t-blue-600",
    skeleton: "animate-pulse bg-gray-200 rounded",
    shimmer:
      "animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200",
  },

  // Error States - Consistent error messaging
  error: {
    container: "rounded-lg border border-red-200 bg-red-50 p-4",
    icon: "text-red-400",
    title: "text-red-800 font-medium",
    message: "text-red-700",
  },

  // Success States - Consistent success messaging
  success: {
    container: "rounded-lg border border-green-200 bg-green-50 p-4",
    icon: "text-green-400",
    title: "text-green-800 font-medium",
    message: "text-green-700",
  },
};

// Utility Functions
export const getRoleColor = (roleName) => {
  const normalizedRole = roleName?.toLowerCase();
  return ROLE_COLORS[normalizedRole] || ROLE_COLORS.slate;
};

export const getRoleColorClass = (roleName, variant = "bg") => {
  const roleColor = getRoleColor(roleName);
  return roleColor.tailwind[variant] || roleColor.tailwind.bg;
};

export const getAccessLevelColor = (level) => {
  return ACCESS_LEVEL_COLORS[level] || ACCESS_LEVEL_COLORS.none;
};

export const getAccessLevelColorClass = (level, variant = "bg") => {
  const levelColor = getAccessLevelColor(level);
  return levelColor.tailwind[variant] || levelColor.tailwind.bg;
};

// Animation Presets
export const ANIMATIONS = {
  fadeIn: "animate-in fade-in duration-200",
  fadeOut: "animate-out fade-out duration-200",
  slideIn: "animate-in slide-in-from-bottom-4 duration-300",
  slideOut: "animate-out slide-out-to-bottom-4 duration-300",
  scaleIn: "animate-in zoom-in-95 duration-200",
  scaleOut: "animate-out zoom-out-95 duration-200",
};

// Responsive Breakpoints
export const BREAKPOINTS = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
};

// Z-Index Scale
export const Z_INDEX = {
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modal: 40,
  popover: 50,
  tooltip: 60,
  toast: 70,
};

export default {
  ROLE_COLORS,
  ACCESS_LEVEL_COLORS,
  DESIGN_TOKENS,
  COMPONENT_STYLES,
  ANIMATIONS,
  BREAKPOINTS,
  Z_INDEX,
  getRoleColor,
  getRoleColorClass,
  getAccessLevelColor,
  getAccessLevelColorClass,
};
