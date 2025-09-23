import React, { useState, useEffect } from "react";
import { client } from "../api/client";

export function RoleTemplateManager() {
  const [templates, setTemplates] = useState([]);
  const [roles, setRoles] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createForm, setCreateForm] = useState({
    templateName: "",
    baseRole: "",
    displayName: "",
    description: "",
    color: "purple",
    customizations: {},
  });

  useEffect(() => {
    loadTemplates();
    loadRoles();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await client.get("/api/roles/templates");
      setTemplates(response.data.templates);
    } catch (error) {
      console.error("Failed to load templates:", error);
    }
  };

  const loadRoles = async () => {
    try {
      const response = await client.get("/api/roles");
      setRoles(response.data.filter((role) => !role.name.includes("template")));
    } catch (error) {
      console.error("Failed to load roles:", error);
    }
  };

  const handleCreateTemplate = async () => {
    if (!createForm.templateName || !createForm.baseRole) {
      alert("Please provide template name and base role");
      return;
    }

    setLoading(true);
    try {
      const response = await client.post("/api/roles/templates", {
        templateName: createForm.templateName,
        baseRole: createForm.baseRole,
        customizations: {
          displayName: createForm.displayName || createForm.templateName,
          description: createForm.description,
          color: createForm.color,
          ...createForm.customizations,
        },
      });

      setTemplates([...templates, response.data.template]);
      setShowCreateForm(false);
      setCreateForm({
        templateName: "",
        baseRole: "",
        displayName: "",
        description: "",
        color: "purple",
        customizations: {},
      });
    } catch (error) {
      console.error("Failed to create template:", error);
      alert("Failed to create template: " + error.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = async (templateName) => {
    try {
      // Get template details
      const response = await client.get(
        `/api/roles/${templateName}/permissions`
      );
      const templatePermissions = response.data.permissions;

      // Create a new role based on template
      const newRoleName = prompt(
        "Enter name for new role based on this template:"
      );
      if (!newRoleName) return;

      const displayName = prompt(
        "Enter display name for new role:",
        newRoleName
      );
      if (!displayName) return;

      await client.post("/api/roles", {
        name: newRoleName,
        displayName,
        description: `Role created from ${templateName} template`,
        color: "blue",
        permissions: templatePermissions,
      });

      alert("Role created successfully from template!");
      loadRoles();
    } catch (error) {
      console.error("Failed to use template:", error);
      alert("Failed to use template: " + error.response?.data?.message);
    }
  };

  const handleDeleteTemplate = async (templateName) => {
    if (
      !confirm(
        `Are you sure you want to delete the template "${templateName}"?`
      )
    ) {
      return;
    }

    try {
      await client.delete(`/api/roles/${templateName}`);
      setTemplates(templates.filter((t) => t.name !== templateName));
    } catch (error) {
      console.error("Failed to delete template:", error);
      alert("Failed to delete template: " + error.response?.data?.message);
    }
  };

  const colors = [
    "red",
    "orange",
    "yellow",
    "green",
    "blue",
    "indigo",
    "purple",
    "pink",
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-gray-900">Role Templates</h3>
          <p className="text-sm text-gray-600 mt-1">
            Create and manage role templates for quick role creation.
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
        >
          Create Template
        </button>
      </div>

      {/* Create Template Form */}
      {showCreateForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Create Role Template
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Template Name *
              </label>
              <input
                type="text"
                value={createForm.templateName}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    templateName: e.target.value,
                  }))
                }
                placeholder="e.g., sales-template"
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Base Role *
              </label>
              <select
                value={createForm.baseRole}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    baseRole: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">Select base role...</option>
                {roles.map((role) => (
                  <option key={role.name} value={role.name}>
                    {role.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={createForm.displayName}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
                placeholder="e.g., Sales Template"
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Color
              </label>
              <select
                value={createForm.color}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, color: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                {colors.map((color) => (
                  <option key={color} value={color}>
                    {color.charAt(0).toUpperCase() + color.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Describe this template..."
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateTemplate}
              disabled={loading}
              className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Template"}
            </button>
          </div>
        </div>
      )}

      {/* Templates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => (
          <div
            key={template.name}
            className="bg-white border border-gray-200 rounded-lg p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-medium text-gray-900">
                  {template.displayName}
                </h4>
                <p className="text-sm text-gray-500">{template.name}</p>
              </div>
              <span
                className={`px-2 py-1 text-xs font-semibold rounded-full bg-${template.color}-100 text-${template.color}-800`}
              >
                Template
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              {template.description || "No description provided"}
            </p>

            <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
              <span>{template.permissionCount} permissions</span>
              <span>
                Created {new Date(template.createdAt).toLocaleDateString()}
              </span>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => handleUseTemplate(template.name)}
                className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700"
              >
                Use Template
              </button>
              <button
                onClick={() => handleDeleteTemplate(template.name)}
                className="px-3 py-2 border border-red-300 text-red-700 rounded-md text-sm hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {templates.length === 0 && (
        <div className="text-center py-8">
          <div className="text-gray-400 text-4xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Templates Yet
          </h3>
          <p className="text-gray-600 mb-4">
            Create role templates to quickly generate new roles with predefined
            permissions.
          </p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
          >
            Create Your First Template
          </button>
        </div>
      )}
    </div>
  );
}
