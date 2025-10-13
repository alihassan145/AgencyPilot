import React from "react";

export const LeadStatusBadge = ({ status, size = "sm" }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case "new":
        return {
          label: "New",
          className: "bg-blue-100 text-blue-800",
          icon: "🆕",
        };
      case "contacted":
        return {
          label: "Contacted",
          className: "bg-yellow-100 text-yellow-800",
          icon: "📞",
        };
      case "inprogress":
        return {
          label: "In Progress",
          className: "bg-purple-100 text-purple-800",
          icon: "⏳",
        };
      case "converted":
        return {
          label: "Converted",
          className: "bg-green-100 text-green-800",
          icon: "✅",
        };
      case "lost":
        return {
          label: "Lost",
          className: "bg-red-100 text-red-800",
          icon: "❌",
        };
      default:
        return {
          label: "Unknown",
          className: "bg-gray-100 text-gray-800",
          icon: "❓",
        };
    }
  };

  const config = getStatusConfig(status);
  const sizeClasses =
    size === "lg" ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center ${sizeClasses} rounded-full font-medium ${config.className}`}
    >
      <span className="mr-1">{config.icon}</span>
      {config.label}
    </span>
  );
};

export default LeadStatusBadge;
