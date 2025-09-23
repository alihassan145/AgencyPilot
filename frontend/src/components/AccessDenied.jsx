import { usePermissions } from "../hooks/usePermissions";

/**
 * AccessDenied component with helpful messaging
 * @param {Object} props
 * @param {string} props.resource - Resource that was denied
 * @param {string} props.action - Action that was denied
 * @param {string} props.requiredPermission - Specific permission that was required
 * @param {string} props.message - Custom message
 * @param {boolean} props.showDetails - Whether to show detailed permission info
 */
export default function AccessDenied({
  resource,
  action,
  requiredPermission,
  message,
  showDetails = true,
}) {
  const { userRole, getPermissionSummary, getAccessLevel } = usePermissions();

  const getHelpfulMessage = () => {
    if (message) return message;

    if (resource && action) {
      const accessLevel = getAccessLevel(resource);
      if (accessLevel === "none") {
        return `You don't have access to ${resource} data. Contact your administrator to request access.`;
      } else {
        return `You can view ${resource} data at ${accessLevel} level, but cannot perform ${action} actions.`;
      }
    }

    if (requiredPermission) {
      return `This action requires the "${requiredPermission}" permission. Contact your administrator to request access.`;
    }

    return "You don't have permission to access this section. Contact your administrator if you believe this is an error.";
  };

  const getSuggestions = () => {
    const suggestions = [];

    if (userRole === "employee") {
      suggestions.push(
        "Ask your manager or administrator to grant additional permissions"
      );
      suggestions.push(
        "Check if you're assigned to the correct team or department"
      );
    } else if (userRole === "manager") {
      suggestions.push(
        "Ask an administrator to grant team-level or organization-level access"
      );
      suggestions.push("Verify your team assignments are configured correctly");
    } else if (userRole === "client") {
      suggestions.push(
        "This section is only available to internal team members"
      );
      suggestions.push("Contact your project manager for assistance");
    }

    suggestions.push("Review your role permissions in your profile settings");

    return suggestions;
  };

  const permissionSummary = getPermissionSummary();

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white border border-red-200 rounded-xl shadow-sm p-8 text-center">
        {/* Icon */}
        <div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-red-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m0 0v2m0-2h2m-2 0H10m9-7a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        {/* Title */}
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Access Denied
        </h2>

        {/* Message */}
        <p className="text-gray-600 mb-6">{getHelpfulMessage()}</p>

        {/* Details */}
        {showDetails && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-medium text-gray-900 mb-3">Access Details</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Your Role:</span>
                <span className="font-medium capitalize">{userRole}</span>
              </div>
              {resource && (
                <div className="flex justify-between">
                  <span>Resource:</span>
                  <span className="font-medium capitalize">{resource}</span>
                </div>
              )}
              {action && (
                <div className="flex justify-between">
                  <span>Action:</span>
                  <span className="font-medium capitalize">{action}</span>
                </div>
              )}
              {resource && (
                <div className="flex justify-between">
                  <span>Your Access Level:</span>
                  <span className="font-medium capitalize">
                    {getAccessLevel(resource)}
                  </span>
                </div>
              )}
              {permissionSummary && (
                <div className="flex justify-between">
                  <span>Active Permissions:</span>
                  <span className="font-medium">
                    {permissionSummary.granted}/{permissionSummary.total}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Suggestions */}
        <div className="bg-blue-50 rounded-lg p-4 text-left">
          <h3 className="font-medium text-blue-900 mb-3">What you can do:</h3>
          <ul className="space-y-1 text-sm text-blue-800">
            {getSuggestions().map((suggestion, index) => (
              <li key={index} className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-3 mt-6">
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
          >
            ← Go Back
          </button>
          <button
            onClick={() => (window.location.href = "/dashboard")}
            className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
