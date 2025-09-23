// Role-Based Design System
// Centralized color palette, design tokens, and styling utilities for role-based components

// Role Color Palette - Standardized across all components
export const ROLE_COLORS = {
  admin: {
    primary: "#dc2626", // red-600
    light: "#fef2f2", // red-50
    medium: "#fecaca", // red-200
    dark: "#991b1b", // red-800
    text: "#7f1d1d", // red-900
    border: "#fca5a5", // red-300
    hover: "#fee2e2", // red-100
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
    primary: "#ea580c", // orange-600
    light: "#fff7ed", // orange-50
    medium: "#fed7aa", // orange-200
    dark: "#9a3412", // orange-800
    text: "#7c2d12", // orange-900
    border: "#fdba74", // orange-300
    hover: "#ffedd5", // orange-100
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
    primary: "#2563eb", // blue-600
    light: "#eff6ff", // blue-50
    medium: "#bfdbfe", // blue-200
    dark: "#1e40af", // blue-800
    text: "#1e3a8a", // blue-900
    border: "#93c5fd", // blue-300
    hover: "#dbeafe", // blue-100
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
    primary: "#059669", // emerald-600
    light: "#ecfdf5", // emerald-50
    medium: "#a7f3d0", // emerald-200
    dark: "#065f46", // emerald-800
    text: "#064e3b", // emerald-900
    border: "#6ee7b7", // emerald-300
    hover: "#d1fae5", // emerald-100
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

// Component Style Presets
export const COMPONENT_STYLES = {
  // Button Styles
  button: {
    base: "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2",
    sizes: {
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    },
    variants: {
      primary: "text-white shadow-sm hover:shadow-md",
      secondary:
        "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50",
      ghost: "text-gray-600 hover:text-gray-900 hover:bg-gray-100",
      danger: "text-white bg-red-600 hover:bg-red-700 focus:ring-red-500",
    },
  },

  // Card Styles
  card: {
    base: "bg-white rounded-lg border border-gray-200 shadow-sm",
    hover: "hover:shadow-md transition-shadow duration-200",
    padding: {
      sm: "p-4",
      md: "p-6",
      lg: "p-8",
    },
  },

  // Badge Styles
  badge: {
    base: "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
    sizes: {
      sm: "px-2 py-0.5 text-xs",
      md: "px-2.5 py-0.5 text-xs",
      lg: "px-3 py-1 text-sm",
    },
  },

  // Input Styles
  input: {
    base: "block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 transition-colors duration-200",
    sizes: {
      sm: "px-3 py-1.5 text-sm",
      md: "px-3 py-2 text-sm",
      lg: "px-4 py-3 text-base",
    },
    states: {
      error: "border-red-300 focus:border-red-500 focus:ring-red-500",
      success: "border-green-300 focus:border-green-500 focus:ring-green-500",
    },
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
