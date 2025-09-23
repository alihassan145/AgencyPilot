import React from "react";
import {
  getActionButtonsConfig,
  getAccessLevelIndicatorConfig,
} from "../utils/dataFiltering";

/**
 * Component for rendering permission-aware action buttons
 */
export function ActionButtons({
  resource,
  onAdd,
  onExport,
  onBulkAction,
  className = "flex items-center space-x-2",
}) {
  const config = getActionButtonsConfig(resource);
  const { buttons, actions } = config;

  return (
    <div className={className}>
      {buttons.map((button) => {
        let onClick;
        switch (button.action) {
          case "export":
            onClick = onExport;
            break;
          case "add":
            onClick = onAdd;
            break;
          case "bulk":
            onClick = onBulkAction;
            break;
          default:
            onClick = null;
        }

        if (!onClick) return null;

        return (
          <button
            key={button.key}
            onClick={onClick}
            className={button.className}
          >
            {button.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Component for displaying access level indicators
 */
export function AccessLevelIndicator({ resource, className = "" }) {
  const config = getAccessLevelIndicatorConfig(resource);

  if (!config) return null;

  return (
    <span
      className={`${config.baseClassName} ${config.styleClassName} ${className}`}
    >
      {config.text}
    </span>
  );
}
