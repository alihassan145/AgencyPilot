import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import ClientNav from "../../components/ClientNav";
import ClientDashboard from "./ClientDashboard";
import ClientTasks from "./ClientTasks";
import ClientCalendar from "./ClientCalendar";
import ClientReports from "./ClientReports";
import ClientNotifications from "./ClientNotifications";

export default function ClientPortal() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const { user } = useAuth();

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
    <div className="min-h-screen bg-gray-50">
      <ClientNav onTabChange={setActiveTab} activeTab={activeTab} />
      <main>{renderContent()}</main>
    </div>
  );
}
