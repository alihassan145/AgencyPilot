// Global Layout System
// Centralized layout tokens, spacing, and responsive design patterns

// Layout Design Tokens
export const LAYOUT_TOKENS = {
  // Container widths and max-widths
  containers: {
    xs: "480px",
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px",
    "3xl": "1600px",
    full: "100%",
  },

  // Standardized spacing scale
  spacing: {
    xs: "0.25rem", // 4px
    sm: "0.5rem", // 8px
    md: "0.75rem", // 12px
    lg: "1rem", // 16px
    xl: "1.25rem", // 20px
    "2xl": "1.5rem", // 24px
    "3xl": "2rem", // 32px
    "4xl": "2.5rem", // 40px
    "5xl": "3rem", // 48px
    "6xl": "4rem", // 64px
    "7xl": "5rem", // 80px
    "8xl": "6rem", // 96px
  },

  // Page margins and padding
  page: {
    paddingX: {
      mobile: "1rem", // 16px
      tablet: "1.5rem", // 24px
      desktop: "2rem", // 32px
      wide: "3rem", // 48px
    },
    paddingY: {
      mobile: "1rem", // 16px
      tablet: "1.5rem", // 24px
      desktop: "2rem", // 32px
      wide: "2.5rem", // 40px
    },
    maxWidth: "1600px", // 3xl container
    margin: "0 auto",
  },

  // Section spacing
  sections: {
    gap: {
      small: "1.5rem", // 24px
      medium: "2rem", // 32px
      large: "3rem", // 48px
      xlarge: "4rem", // 64px
    },
    padding: {
      small: "1rem", // 16px
      medium: "1.5rem", // 24px
      large: "2rem", // 32px
      xlarge: "3rem", // 48px
    },
  },

  // Card and component spacing
  cards: {
    padding: {
      small: "1rem", // 16px
      medium: "1.5rem", // 24px
      large: "2rem", // 32px
    },
    gap: {
      small: "1rem", // 16px
      medium: "1.5rem", // 24px
      large: "2rem", // 32px
    },
    borderRadius: {
      small: "0.5rem", // 8px
      medium: "0.75rem", // 12px
      large: "1rem", // 16px
      xlarge: "1.5rem", // 24px
    },
  },

  // Grid systems
  grid: {
    columns: {
      1: "repeat(1, minmax(0, 1fr))",
      2: "repeat(2, minmax(0, 1fr))",
      3: "repeat(3, minmax(0, 1fr))",
      4: "repeat(4, minmax(0, 1fr))",
      6: "repeat(6, minmax(0, 1fr))",
      12: "repeat(12, minmax(0, 1fr))",
    },
    gap: {
      small: "1rem", // 16px
      medium: "1.5rem", // 24px
      large: "2rem", // 32px
    },
  },
};

// Responsive breakpoints (matching Tailwind CSS)
export const BREAKPOINTS = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
};

// Typography hierarchy
export const TYPOGRAPHY = {
  // Font sizes with responsive scaling
  fontSize: {
    xs: {
      mobile: "0.75rem", // 12px
      desktop: "0.75rem", // 12px
    },
    sm: {
      mobile: "0.875rem", // 14px
      desktop: "0.875rem", // 14px
    },
    base: {
      mobile: "1rem", // 16px
      desktop: "1rem", // 16px
    },
    lg: {
      mobile: "1.125rem", // 18px
      desktop: "1.125rem", // 18px
    },
    xl: {
      mobile: "1.25rem", // 20px
      desktop: "1.25rem", // 20px
    },
    "2xl": {
      mobile: "1.5rem", // 24px
      desktop: "1.5rem", // 24px
    },
    "3xl": {
      mobile: "1.875rem", // 30px
      desktop: "1.875rem", // 30px
    },
    "4xl": {
      mobile: "2.25rem", // 36px
      desktop: "2.25rem", // 36px
    },
  },

  // Line heights
  lineHeight: {
    tight: "1.25",
    normal: "1.5",
    relaxed: "1.75",
  },

  // Font weights
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
};

// Page header patterns
export const PAGE_HEADERS = {
  // Standard page header layout
  standard: {
    padding: "2rem 0 1.5rem 0",
    marginBottom: "2rem",
    borderBottom: "1px solid #e5e7eb",
  },

  // Dashboard header layout
  dashboard: {
    padding: "1.5rem 0",
    marginBottom: "1.5rem",
  },

  // Modal header layout
  modal: {
    padding: "1.5rem",
    borderBottom: "1px solid #e5e7eb",
  },
};

// Layout utility classes
export const LAYOUT_CLASSES = {
  // Container classes
  container: {
    base: "mx-auto px-4 sm:px-6 lg:px-8",
    narrow: "max-w-3xl mx-auto px-4 sm:px-6 lg:px-8",
    wide: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
    full: "w-full px-4 sm:px-6 lg:px-8",
  },

  // Page layout classes
  page: {
    base: "min-h-screen bg-gray-50",
    content: "py-6 sm:py-8 lg:py-12",
    header: "mb-6 sm:mb-8 lg:mb-12",
  },

  // Section layout classes
  section: {
    base: "mb-6 sm:mb-8 lg:mb-12",
    card: "bg-white rounded-lg shadow-sm border border-gray-200",
    padding: "p-4 sm:p-6 lg:p-8",
  },

  // Grid layout classes
  grid: {
    responsive:
      "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8",
    cards: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6",
    stats: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
    dashboard: "grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8",
  },

  // Flex layout classes
  flex: {
    between: "flex items-center justify-between",
    center: "flex items-center justify-center",
    start: "flex items-center justify-start",
    end: "flex items-center justify-end",
    col: "flex flex-col",
    wrap: "flex flex-wrap",
  },
};

// Component spacing patterns
export const COMPONENT_SPACING = {
  // Button spacing
  button: {
    padding: {
      sm: "px-3 py-1.5",
      md: "px-4 py-2",
      lg: "px-6 py-3",
      xl: "px-8 py-4",
    },
    gap: "space-x-2",
  },

  // Form spacing
  form: {
    fieldGap: "space-y-4 sm:space-y-6",
    labelMargin: "mb-1 sm:mb-2",
    inputPadding: "px-3 py-2 sm:px-4 sm:py-3",
  },

  // List spacing
  list: {
    gap: "space-y-2 sm:space-y-3",
    itemPadding: "p-3 sm:p-4 lg:p-6",
  },

  // Navigation spacing
  nav: {
    itemGap: "space-x-1 sm:space-x-2 lg:space-x-4",
    itemPadding: "px-3 py-2 sm:px-4 sm:py-2",
  },
};

// Responsive utilities
export const RESPONSIVE_UTILS = {
  // Hide/show at breakpoints
  visibility: {
    mobileOnly: "block sm:hidden",
    tabletUp: "hidden sm:block",
    desktopUp: "hidden lg:block",
    mobileTablet: "block lg:hidden",
  },

  // Text alignment
  textAlign: {
    responsive: "text-center sm:text-left",
    centerMobile: "text-center lg:text-left",
  },

  // Spacing adjustments
  spacing: {
    responsive: "p-4 sm:p-6 lg:p-8",
    marginResponsive: "m-4 sm:m-6 lg:m-8",
  },
};

// Layout composition helpers
export const createPageLayout = (options = {}) => {
  const {
    container = "wide",
    background = "bg-gray-50",
    padding = true,
  } = options;

  return {
    wrapper: `min-h-screen ${background}`,
    container: LAYOUT_CLASSES.container[container],
    content: padding ? LAYOUT_CLASSES.page.content : "",
  };
};

export const createCardLayout = (options = {}) => {
  const {
    padding = "medium",
    shadow = "sm",
    border = true,
    rounded = "lg",
  } = options;

  const paddingClass = {
    small: "p-4",
    medium: "p-6",
    large: "p-8",
  }[padding];

  const shadowClass = {
    none: "",
    sm: "shadow-sm",
    md: "shadow-md",
    lg: "shadow-lg",
  }[shadow];

  const borderClass = border ? "border border-gray-200" : "";
  const roundedClass = `rounded-${rounded}`;

  return `bg-white ${paddingClass} ${shadowClass} ${borderClass} ${roundedClass}`;
};

export const createGridLayout = (options = {}) => {
  const { columns = { mobile: 1, tablet: 2, desktop: 3 }, gap = "medium" } =
    options;

  const gapClass = {
    small: "gap-4",
    medium: "gap-6",
    large: "gap-8",
  }[gap];

  return `grid grid-cols-${columns.mobile} md:grid-cols-${columns.tablet} lg:grid-cols-${columns.desktop} ${gapClass}`;
};

// Export all layout utilities
export default {
  LAYOUT_TOKENS,
  BREAKPOINTS,
  TYPOGRAPHY,
  PAGE_HEADERS,
  LAYOUT_CLASSES,
  COMPONENT_SPACING,
  RESPONSIVE_UTILS,
  createPageLayout,
  createCardLayout,
  createGridLayout,
};
