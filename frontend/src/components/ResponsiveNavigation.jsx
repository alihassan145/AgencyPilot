import React, { useState, useEffect } from "react";
import {
  RESPONSIVE_LAYOUTS,
  MOBILE_NAVIGATION,
  TOUCH_FRIENDLY,
} from "../styles/responsiveSystem";

/**
 * ResponsiveNavigation - Mobile-first navigation component
 */
export function ResponsiveNavigation({
  items = [],
  activeItem,
  onItemClick,
  className = "",
  mobileBreakpoint = "sm",
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Check if we're on mobile
  useEffect(() => {
    const checkMobile = () => {
      const breakpoints = {
        sm: 640,
        md: 768,
        lg: 1024,
      };
      setIsMobile(window.innerWidth < breakpoints[mobileBreakpoint]);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, [mobileBreakpoint]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMobileMenuOpen && !event.target.closest(".mobile-nav-container")) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isMobileMenuOpen]);

  const handleItemClick = (item) => {
    onItemClick?.(item);
    if (isMobile) {
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <nav className={`relative ${className}`}>
      {/* Mobile Menu Button */}
      <button
        className={`${MOBILE_NAVIGATION.hamburger} ${TOUCH_FRIENDLY.button} ${TOUCH_FRIENDLY.focus} p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100`}
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        aria-label="Toggle navigation menu"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isMobileMenuOpen ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          )}
        </svg>
      </button>

      {/* Desktop Navigation */}
      <div
        className={`${MOBILE_NAVIGATION.desktop} ${RESPONSIVE_LAYOUTS.nav.horizontal}`}
      >
        {items.map((item, index) => (
          <NavItem
            key={index}
            item={item}
            isActive={activeItem === item.key}
            onClick={() => handleItemClick(item)}
            isMobile={false}
          />
        ))}
      </div>

      {/* Mobile Navigation Overlay */}
      {isMobileMenuOpen && (
        <div className="mobile-nav-container">
          {/* Backdrop */}
          <div className="fixed inset-0 z-40 bg-black bg-opacity-25 sm:hidden" />

          {/* Mobile Menu */}
          <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out sm:hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${TOUCH_FRIENDLY.button} ${TOUCH_FRIENDLY.focus} p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100`}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="py-4">
              {items.map((item, index) => (
                <NavItem
                  key={index}
                  item={item}
                  isActive={activeItem === item.key}
                  onClick={() => handleItemClick(item)}
                  isMobile={true}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

/**
 * NavItem - Individual navigation item
 */
function NavItem({ item, isActive, onClick, isMobile }) {
  const baseClasses = `${TOUCH_FRIENDLY.focus} transition-colors duration-200`;

  const desktopClasses = `px-3 py-2 rounded-lg font-medium text-sm ${
    isActive
      ? "bg-blue-100 text-blue-700"
      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
  }`;

  const mobileClasses = `block w-full px-4 py-3 text-left font-medium border-l-4 ${
    isActive
      ? "border-blue-500 bg-blue-50 text-blue-700"
      : "border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:border-gray-300"
  }`;

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${isMobile ? mobileClasses : desktopClasses}`}
    >
      <div className="flex items-center space-x-3">
        {item.icon && (
          <span className={`${isMobile ? "text-lg" : "text-sm"}`}>
            {item.icon}
          </span>
        )}
        <span>{item.label}</span>
        {item.badge && <span className="ml-auto">{item.badge}</span>}
      </div>
    </button>
  );
}

/**
 * ResponsiveTabNavigation - Tab-style navigation with responsive behavior
 */
export function ResponsiveTabNavigation({
  tabs = [],
  activeTab,
  onTabClick,
  className = "",
}) {
  return (
    <div className={`border-b border-gray-200 ${className}`}>
      <nav className="-mb-px">
        <div className={RESPONSIVE_LAYOUTS.nav.tabs}>
          {tabs.map((tab, index) => (
            <button
              key={index}
              onClick={() => onTabClick?.(tab)}
              className={`${
                TOUCH_FRIENDLY.focus
              } whitespace-nowrap py-2 px-3 sm:px-4 border-b-2 font-medium text-sm transition-colors duration-200 ${
                activeTab === tab.key
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center space-x-2">
                {tab.icon && <span className="text-sm">{tab.icon}</span>}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel || tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      activeTab === tab.key
                        ? "bg-blue-100 text-blue-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/**
 * ResponsiveBreadcrumbs - Breadcrumb navigation with mobile truncation
 */
export function ResponsiveBreadcrumbs({
  items = [],
  maxMobileItems = 2,
  className = "",
}) {
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll
    ? items
    : [
        ...items.slice(0, 1), // Always show first item
        ...(items.length > maxMobileItems
          ? [{ label: "...", isEllipsis: true }]
          : []),
        ...items.slice(-1), // Always show last item
      ];

  return (
    <nav className={`flex ${className}`} aria-label="Breadcrumb">
      <ol className="flex items-center space-x-2 text-sm">
        {visibleItems.map((item, index) => (
          <li key={index} className="flex items-center">
            {index > 0 && (
              <svg
                className="flex-shrink-0 w-4 h-4 text-gray-400 mx-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}

            {item.isEllipsis ? (
              <button
                onClick={() => setShowAll(true)}
                className="text-gray-500 hover:text-gray-700 sm:hidden"
              >
                {item.label}
              </button>
            ) : item.href ? (
              <a
                href={item.href}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <span className="truncate max-w-[100px] sm:max-w-none">
                  {item.label}
                </span>
              </a>
            ) : (
              <span
                className={`${
                  index === visibleItems.length - 1
                    ? "text-gray-900 font-medium"
                    : "text-gray-500"
                } truncate max-w-[100px] sm:max-w-none`}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default {
  ResponsiveNavigation,
  ResponsiveTabNavigation,
  ResponsiveBreadcrumbs,
};
