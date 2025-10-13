import React from "react";
import WhatsAppConfiguration from "../../components/WhatsAppConfiguration";
import { usePermissions } from "../../hooks/usePermissions";

export default function WhatsAppSettings() {
  const { hasPerm } = usePermissions();

  // Check if user has permission to manage WhatsApp settings
  if (!hasPerm("settings-manage-whatsapp")) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-white border border-gray-200 rounded-xl shadow p-8 text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600">
            You do not have permission to manage WhatsApp settings. Please
            contact your administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <WhatsAppConfiguration />
    </div>
  );
}
