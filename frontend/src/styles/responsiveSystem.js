// Responsive Design System
// Centralized responsive utilities and patterns for consistent cross-device experience

// Responsive breakpoints (matching Tailwind CSS)
export const RESPONSIVE_BREAKPOINTS = {
  sm: "640px", // Small devices (landscape phones)
  md: "768px", // Medium devices (tablets)
  lg: "1024px", // Large devices (desktops)
  xl: "1280px", // Extra large devices (large desktops)
  "2xl": "1536px", // 2X large devices (larger desktops)
};

// Responsive container patterns
export const RESPONSIVE_CONTAINERS = {
  // Full width with responsive padding
  full: "w-full px-4 sm:px-6 lg:px-8",

  // Constrained width containers
  narrow: "max-w-3xl mx-auto px-4 sm:px-6 lg:px-8",
  wide: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
  content: "max-w-4xl mx-auto px-4 sm:px-6 lg:px-8",

  // Page-specific containers
  dashboard: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
  modal: "w-full max-w-md sm:max-w-lg lg:max-w-2xl mx-auto px-4",
  form: "max-w-2xl mx-auto px-4 sm:px-6 lg:px-8",
};

// Responsive grid patterns
export const RESPONSIVE_GRIDS = {
  // Statistics/cards grids
  stats: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6",
  cards: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6",

  // Content grids
  content: "grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8",
  sidebar: "grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8",

  // Table-like grids
  list: "grid grid-cols-1 gap-4 sm:gap-6",
  table: "grid grid-cols-1 divide-y divide-gray-200",

  // Form grids
  form: "grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6",
  formSingle: "grid grid-cols-1 gap-4 sm:gap-6",
};

// Responsive spacing patterns
export const RESPONSIVE_SPACING = {
  // Page spacing
  page: {
    padding: "py-6 sm:py-8 lg:py-12",
    margin: "my-6 sm:my-8 lg:my-12",
  },

  // Section spacing
  section: {
    padding: "py-4 sm:py-6 lg:py-8",
    margin: "my-4 sm:my-6 lg:my-8",
    gap: "space-y-4 sm:space-y-6 lg:space-y-8",
  },

  // Component spacing
  component: {
    padding: "p-4 sm:p-6 lg:p-8",
    margin: "m-4 sm:m-6 lg:m-8",
    gap: "space-y-3 sm:space-y-4 lg:space-y-6",
  },

  // Element spacing
  element: {
    padding: "p-2 sm:p-3 lg:p-4",
    margin: "m-2 sm:m-3 lg:m-4",
    gap: "space-y-2 sm:space-y-3",
  },
};

// Responsive typography patterns
export const RESPONSIVE_TYPOGRAPHY = {
  // Headings
  h1: "text-2xl sm:text-3xl lg:text-4xl font-bold",
  h2: "text-xl sm:text-2xl lg:text-3xl font-semibold",
  h3: "text-lg sm:text-xl lg:text-2xl font-semibold",
  h4: "text-base sm:text-lg lg:text-xl font-medium",
  h5: "text-sm sm:text-base lg:text-lg font-medium",
  h6: "text-xs sm:text-sm lg:text-base font-medium",

  // Body text
  body: "text-sm sm:text-base",
  bodyLarge: "text-base sm:text-lg",
  bodySmall: "text-xs sm:text-sm",

  // Special text
  lead: "text-lg sm:text-xl lg:text-2xl",
  caption: "text-xs sm:text-sm",
  label: "text-sm font-medium",
};

// Responsive layout patterns
export const RESPONSIVE_LAYOUTS = {
  // Flex layouts
  flex: {
    // Stack on mobile, row on desktop
    responsive: "flex flex-col sm:flex-row",
    center: "flex flex-col sm:flex-row items-center justify-center",
    between: "flex flex-col sm:flex-row sm:items-center sm:justify-between",
    start: "flex flex-col sm:flex-row sm:items-center sm:justify-start",
    end: "flex flex-col sm:flex-row sm:items-center sm:justify-end",
  },

  // Navigation layouts
  nav: {
    horizontal: "flex flex-wrap gap-2 sm:gap-4",
    vertical: "flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4",
    tabs: "flex flex-wrap gap-x-2 sm:gap-x-4 gap-y-2",
  },

  // Card layouts
  card: {
    responsive: "flex flex-col sm:flex-row sm:items-center",
    header:
      "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
    content: "flex flex-col space-y-4 sm:space-y-6",
  },

  // Form layouts
  form: {
    responsive: "space-y-4 sm:space-y-6",
    inline: "flex flex-col sm:flex-row sm:items-end gap-4",
    group: "grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6",
  },
};

// Responsive visibility utilities
export const RESPONSIVE_VISIBILITY = {
  // Show/hide at breakpoints
  mobileOnly: "block sm:hidden",
  tabletUp: "hidden sm:block",
  desktopUp: "hidden lg:block",
  mobileTablet: "block lg:hidden",

  // Responsive text alignment
  textCenter: "text-center sm:text-left",
  textCenterMobile: "text-center lg:text-left",

  // Responsive ordering
  orderFirst: "order-first sm:order-none",
  orderLast: "order-last sm:order-none",
};

// Touch-friendly interaction patterns
export const TOUCH_FRIENDLY = {
  // Minimum touch target sizes
  button: "min-h-[44px] min-w-[44px]", // iOS/Android recommended minimum
  link: "min-h-[44px] inline-flex items-center",

  // Touch-friendly spacing
  spacing: "space-y-3 sm:space-y-2", // More space on mobile
  padding: "p-3 sm:p-2", // More padding on mobile

  // Touch-friendly interactions
  hover: "hover:bg-gray-50 active:bg-gray-100 sm:hover:bg-gray-50",
  focus:
    "focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
};

// Mobile navigation patterns
export const MOBILE_NAVIGATION = {
  // Mobile menu patterns
  hamburger: "block sm:hidden",
  desktop: "hidden sm:block",

  // Mobile-first navigation
  stack: "flex flex-col sm:flex-row",
  wrap: "flex flex-wrap",

  // Mobile drawer/overlay
  overlay: "fixed inset-0 z-50 sm:relative sm:inset-auto sm:z-auto",
  drawer: "fixed inset-y-0 left-0 z-50 w-64 sm:relative sm:w-auto",
};

// Responsive table patterns
export const RESPONSIVE_TABLES = {
  // Mobile-friendly table wrapper
  wrapper: "overflow-x-auto sm:overflow-visible",

  // Responsive table classes
  table: "min-w-full divide-y divide-gray-200",

  // Mobile card-style table
  mobileCard: "block sm:table",
  mobileRow:
    "block sm:table-row border-b border-gray-200 sm:border-none mb-4 sm:mb-0",
  mobileCell: "block sm:table-cell px-4 py-2 sm:px-6 sm:py-4",

  // Responsive column visibility
  hideOnMobile: "hidden sm:table-cell",
  showOnMobile: "table-cell sm:hidden",
};

// Responsive image patterns
export const RESPONSIVE_IMAGES = {
  // Responsive image containers
  container: "relative overflow-hidden",

  // Aspect ratio containers
  square: "aspect-square",
  video: "aspect-video",
  photo: "aspect-[4/3]",

  // Responsive image sizing
  responsive: "w-full h-auto",
  cover: "w-full h-full object-cover",
  contain: "w-full h-full object-contain",

  // Avatar sizing
  avatar: {
    sm: "w-8 h-8 sm:w-10 sm:h-10",
    md: "w-10 h-10 sm:w-12 sm:h-12",
    lg: "w-12 h-12 sm:w-16 sm:h-16",
    xl: "w-16 h-16 sm:w-20 sm:h-20",
  },
};

// Utility functions for responsive design
export const createResponsiveClass = (mobile, tablet, desktop) => {
  let classes = mobile;
  if (tablet) classes += ` sm:${tablet}`;
  if (desktop) classes += ` lg:${desktop}`;
  return classes;
};

export const createResponsiveGrid = (columns) => {
  const { mobile = 1, tablet = 2, desktop = 3 } = columns;
  return `grid grid-cols-${mobile} sm:grid-cols-${tablet} lg:grid-cols-${desktop}`;
};

export const createResponsiveSpacing = (spacing) => {
  const { mobile = 4, tablet = 6, desktop = 8 } = spacing;
  return `gap-${mobile} sm:gap-${tablet} lg:gap-${desktop}`;
};

// Media query helpers for JavaScript
export const MEDIA_QUERIES = {
  sm: `(min-width: ${RESPONSIVE_BREAKPOINTS.sm})`,
  md: `(min-width: ${RESPONSIVE_BREAKPOINTS.md})`,
  lg: `(min-width: ${RESPONSIVE_BREAKPOINTS.lg})`,
  xl: `(min-width: ${RESPONSIVE_BREAKPOINTS.xl})`,
  "2xl": `(min-width: ${RESPONSIVE_BREAKPOINTS["2xl"]})`,
};

// Hook for responsive behavior in JavaScript
export const useResponsive = () => {
  const [breakpoint, setBreakpoint] = React.useState("sm");

  React.useEffect(() => {
    const updateBreakpoint = () => {
      if (window.matchMedia(MEDIA_QUERIES["2xl"]).matches) {
        setBreakpoint("2xl");
      } else if (window.matchMedia(MEDIA_QUERIES.xl).matches) {
        setBreakpoint("xl");
      } else if (window.matchMedia(MEDIA_QUERIES.lg).matches) {
        setBreakpoint("lg");
      } else if (window.matchMedia(MEDIA_QUERIES.md).matches) {
        setBreakpoint("md");
      } else {
        setBreakpoint("sm");
      }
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
    isLarge: ["xl", "2xl"].includes(breakpoint),
  };
};

export default {
  RESPONSIVE_BREAKPOINTS,
  RESPONSIVE_CONTAINERS,
  RESPONSIVE_GRIDS,
  RESPONSIVE_SPACING,
  RESPONSIVE_TYPOGRAPHY,
  RESPONSIVE_LAYOUTS,
  RESPONSIVE_VISIBILITY,
  TOUCH_FRIENDLY,
  MOBILE_NAVIGATION,
  RESPONSIVE_TABLES,
  RESPONSIVE_IMAGES,
  MEDIA_QUERIES,
  createResponsiveClass,
  createResponsiveGrid,
  createResponsiveSpacing,
  useResponsive,
};
