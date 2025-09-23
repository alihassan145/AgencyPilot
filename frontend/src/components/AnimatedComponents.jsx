import React, { useState, useEffect } from "react";
import { DESIGN_TOKENS, ANIMATIONS } from "../styles/roleDesignSystem";

// Fade In Animation Component
export function FadeIn({
  children,
  delay = 0,
  duration = 200,
  className = "",
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className={`transition-all ${className}`}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(10px)",
        transitionDuration: `${duration}ms`,
        transitionTimingFunction: "ease-out",
      }}
    >
      {children}
    </div>
  );
}

// Slide In Animation Component
export function SlideIn({
  children,
  direction = "bottom",
  delay = 0,
  duration = 300,
  className = "",
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const getTransform = () => {
    if (!isVisible) {
      switch (direction) {
        case "top":
          return "translateY(-20px)";
        case "bottom":
          return "translateY(20px)";
        case "left":
          return "translateX(-20px)";
        case "right":
          return "translateX(20px)";
        default:
          return "translateY(20px)";
      }
    }
    return "translate(0, 0)";
  };

  return (
    <div
      className={`transition-all ${className}`}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: getTransform(),
        transitionDuration: `${duration}ms`,
        transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {children}
    </div>
  );
}

// Scale In Animation Component
export function ScaleIn({
  children,
  delay = 0,
  duration = 200,
  className = "",
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className={`transition-all ${className}`}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "scale(1)" : "scale(0.95)",
        transitionDuration: `${duration}ms`,
        transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {children}
    </div>
  );
}

// Staggered Animation Container
export function StaggeredContainer({
  children,
  staggerDelay = 100,
  className = "",
}) {
  return (
    <div className={className}>
      {React.Children.map(children, (child, index) => (
        <FadeIn delay={index * staggerDelay} key={index}>
          {child}
        </FadeIn>
      ))}
    </div>
  );
}

// Animated Modal Component
export function AnimatedModal({ isOpen, onClose, children, className = "" }) {
  const [shouldRender, setShouldRender] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
    } else {
      const timer = setTimeout(() => setShouldRender(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black transition-opacity"
        style={{
          opacity: isOpen ? 0.5 : 0,
          transitionDuration: "300ms",
        }}
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className={`inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl ${className}`}
          style={{
            opacity: isOpen ? 1 : 0,
            transform: isOpen
              ? "scale(1) translateY(0)"
              : "scale(0.95) translateY(10px)",
            transitionDuration: "300ms",
            transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

// Animated Button Component
export function AnimatedButton({
  children,
  onClick,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const [isPressed, setIsPressed] = useState(false);

  const baseStyles = {
    transition: "all 200ms cubic-bezier(0.4, 0, 0.2, 1)",
    transform: isPressed ? "scale(0.98)" : "scale(1)",
    borderRadius: DESIGN_TOKENS.borderRadius.lg,
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${className}`}
      style={baseStyles}
      disabled={loading || disabled}
      onClick={onClick}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
    >
      {loading && (
        <div className="mr-2">
          <div
            className="animate-spin rounded-full border-2 border-current border-t-transparent"
            style={{ width: "1rem", height: "1rem" }}
          />
        </div>
      )}
      {children}
    </button>
  );
}

// Animated Card Component
export function AnimatedCard({
  children,
  hover = true,
  onClick,
  className = "",
  delay = 0,
  ...props
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <FadeIn delay={delay}>
      <div
        {...props}
        className={`bg-white border border-gray-200 rounded-lg transition-all duration-200 ${
          hover ? "cursor-pointer" : ""
        } ${className}`}
        style={{
          transform: hover && isHovered ? "translateY(-2px)" : "translateY(0)",
          boxShadow:
            hover && isHovered
              ? DESIGN_TOKENS.shadows.lg
              : DESIGN_TOKENS.shadows.sm,
          borderRadius: DESIGN_TOKENS.borderRadius.xl,
        }}
        onMouseEnter={() => hover && setIsHovered(true)}
        onMouseLeave={() => hover && setIsHovered(false)}
        onClick={onClick}
      >
        {children}
      </div>
    </FadeIn>
  );
}

// Animated Badge Component
export function AnimatedBadge({
  children,
  color = "gray",
  size = "md",
  pulse = false,
  className = "",
}) {
  return (
    <span
      className={`inline-flex items-center font-medium transition-all duration-200 ${
        pulse ? "animate-pulse" : ""
      } ${className}`}
      style={{
        borderRadius: DESIGN_TOKENS.borderRadius.full,
        padding: size === "sm" ? "0.25rem 0.5rem" : "0.375rem 0.75rem",
        fontSize: size === "sm" ? "0.75rem" : "0.875rem",
      }}
    >
      {children}
    </span>
  );
}

// Animated Progress Bar
export function AnimatedProgressBar({
  progress,
  color = "indigo",
  height = "0.5rem",
  showLabel = false,
  className = "",
}) {
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedProgress(progress), 100);
    return () => clearTimeout(timer);
  }, [progress]);

  const colorClasses = {
    indigo: "bg-indigo-600",
    blue: "bg-blue-600",
    emerald: "bg-emerald-600",
    amber: "bg-amber-600",
    red: "bg-red-600",
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>Progress</span>
          <span>{Math.round(animatedProgress)}%</span>
        </div>
      )}
      <div
        className="w-full bg-gray-200 overflow-hidden"
        style={{
          height,
          borderRadius: DESIGN_TOKENS.borderRadius.full,
        }}
      >
        <div
          className={`h-full ${colorClasses[color]} transition-all duration-1000 ease-out`}
          style={{
            width: `${animatedProgress}%`,
            borderRadius: DESIGN_TOKENS.borderRadius.full,
          }}
        />
      </div>
    </div>
  );
}

// Animated Notification Toast
export function AnimatedToast({
  message,
  type = "info",
  isVisible,
  onClose,
  duration = 5000,
}) {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  const typeStyles = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-800",
    error: "bg-red-50 border-red-200 text-red-800",
    warning: "bg-amber-50 border-amber-200 text-amber-800",
    info: "bg-blue-50 border-blue-200 text-blue-800",
  };

  return (
    <div
      className={`fixed top-4 right-4 z-50 border rounded-lg shadow-lg transition-all duration-300 ${typeStyles[type]}`}
      style={{
        transform: isVisible ? "translateX(0)" : "translateX(100%)",
        opacity: isVisible ? 1 : 0,
        padding: DESIGN_TOKENS.spacing.lg,
        borderRadius: DESIGN_TOKENS.borderRadius.lg,
        maxWidth: "24rem",
      }}
    >
      <div className="flex items-center justify-between">
        <span className="font-medium">{message}</span>
        <button
          onClick={onClose}
          className="ml-4 text-current opacity-70 hover:opacity-100 transition-opacity"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default {
  FadeIn,
  SlideIn,
  ScaleIn,
  StaggeredContainer,
  AnimatedModal,
  AnimatedButton,
  AnimatedCard,
  AnimatedBadge,
  AnimatedProgressBar,
  AnimatedToast,
};
