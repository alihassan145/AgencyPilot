import { useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import ClientDashboard from "./ClientDashboard";
import ClientTasks from "./ClientTasks";
import ClientCalendar from "./ClientCalendar";
import ClientReports from "./ClientReports";
import ClientNotifications from "./ClientNotifications";

export default function ClientPortal({ activeTab: activeTabProp = "dashboard" }) {
  // Internal state as a fallback if no prop is provided
  const [internalTab, setInternalTab] = useState(activeTabProp);
  const { user } = useAuth();
  const activeTab = useMemo(() => activeTabProp ?? internalTab, [activeTabProp, internalTab]);

  // Redirect non-client users
  if (user?.role !== "client") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Access Denied
          </h1>
          <p className="text-gray-600">
            This portal is only accessible to client users.
          </p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <ClientDashboard />;
      case "tasks":
        return <ClientTasks />;
      case "calendar":
        return <ClientCalendar />;
      case "reports":
        return <ClientReports />;
      case "notifications":
        return <ClientNotifications />;
      default:
        return <ClientDashboard />;
    }
  };

  return (
    <main>{renderContent()}</main>
  );
}
