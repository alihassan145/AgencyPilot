import React, { useState, useEffect } from "react";
import api from "../../api/client";
import { usePermissions } from "../../hooks/usePermissions";
import {
  FaEye,
  FaEyeSlash,
  FaCheck,
  FaExclamationTriangle,
} from "react-icons/fa";

export default function AdminTeam() {
  const { hasPerm } = usePermissions();

  // Permission checks for team operations
  const canViewTeam = hasPerm("team-view");
  const canAddTeam = hasPerm("team-add");
  const canEditTeam = hasPerm("team-edit");
  const canDeleteTeam = hasPerm("team-delete");
  const canExportTeam = hasPerm("team-export");

  const [teamMembers, setTeamMembers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [notification, setNotification] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Department management state
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [activeTab, setActiveTab] = useState("members"); // "members" or "departments"

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "",
    role: "employee", // Use role instead of accessLevel
    reportingTo: [], // allow multiple managers/admins
    status: "Active",
    initialPassword: "", // Add initial password field
  });

  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [passwordValidation, setPasswordValidation] = useState(null);

  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    description: "",
    manager: "",
  });

  // Fetch team members and managers on component mount
  useEffect(() => {
    if (!canViewTeam) return;
    fetchTeamMembers();
    fetchManagers();
    fetchDepartments();
  }, [canViewTeam]);

  // Validate password strength in real-time
  useEffect(() => {
    if (form.initialPassword && !editingMember) {
      validatePasswordStrength(form.initialPassword);
    } else {
      setPasswordStrength(null);
      setPasswordValidation(null);
    }
  }, [form.initialPassword, editingMember]);

  const validatePasswordStrength = async (password) => {
    try {
      const response = await api.post("/auth/validate-password", { password });
      setPasswordValidation(response.data);
      setPasswordStrength(response.data.strength);
    } catch (error) {
      console.error("Error validating password:", error);
    }
  };

  const getStrengthColor = (level) => {
    switch (level) {
      case "Very Weak":
        return "text-red-600 bg-red-50 border-red-200";
      case "Weak":
        return "text-orange-600 bg-orange-50 border-orange-200";
      case "Fair":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "Good":
        return "text-blue-600 bg-blue-50 border-blue-200";
      case "Strong":
        return "text-green-600 bg-green-50 border-green-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getStrengthBarColor = (level) => {
    switch (level) {
      case "Very Weak":
        return "bg-red-500";
      case "Weak":
        return "bg-orange-500";
      case "Fair":
        return "bg-yellow-500";
      case "Good":
        return "bg-blue-500";
      case "Strong":
        return "bg-green-500";
      default:
        return "bg-gray-300";
    }
  };

  const fetchTeamMembers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/users");
      setTeamMembers(response.data || []);
    } catch (error) {
      console.error("Error fetching team members:", error);
      // Fallback to empty array if API fails
      setTeamMembers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await api.get("/users");
      const users = response.data || [];
      // Filter users who can be managers (admin or manager role)
      const availableManagers = users.filter(
        (user) => user.role === "admin" || user.role === "manager"
      );
      setManagers(availableManagers);
    } catch (error) {
      console.error("Error fetching managers:", error);
      setManagers([]);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await api.get("/departments");
      setDepartments(response.data);
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  // Department management functions
  const handleCreateDepartment = async (e) => {
    e.preventDefault();

    if (!departmentForm.name.trim()) {
      setNotification({
        type: "error",
        message: "Department name is required.",
      });
      return;
    }

    try {
      const departmentData = {
        name: departmentForm.name.trim(),
        description: departmentForm.description.trim(),
        manager: departmentForm.manager || null,
      };

      if (editingDepartment) {
        await api.patch(
          `/departments/${editingDepartment._id}`,
          departmentData
        );
        setNotification({
          type: "success",
          message: "Department updated successfully!",
        });
      } else {
        await api.post("/departments", departmentData);
        setNotification({
          type: "success",
          message: "Department created successfully!",
        });
      }

      await fetchDepartments();
      setShowDepartmentModal(false);
      setEditingDepartment(null);
      setDepartmentForm({ name: "", description: "", manager: "" });
    } catch (error) {
      console.error("Error saving department:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Failed to save department. Please try again.";
      setNotification({
        type: "error",
        message: errorMessage,
      });
    }
  };

  const handleEditDepartment = (department) => {
    setEditingDepartment(department);
    setDepartmentForm({
      name: department.name || "",
      description: department.description || "",
      manager: department.manager?._id || "",
    });
    setShowDepartmentModal(true);
  };

  const handleDeleteDepartment = async (departmentId, departmentName) => {
    setConfirmDialog({
      title: "Delete Department",
      message: `Are you sure you want to delete the "${departmentName}" department? This action cannot be undone and will unassign all users from this department.`,
      onConfirm: async () => {
        try {
          await api.delete(`/departments/${departmentId}`);
          await fetchDepartments();
          await fetchTeamMembers(); // Refresh team members to update department assignments
          setNotification({
            type: "success",
            message: "Department deleted successfully!",
          });
        } catch (error) {
          console.error("Error deleting department:", error);
          const errorMessage =
            error.response?.data?.message ||
            "Failed to delete department. Please try again.";
          setNotification({
            type: "error",
            message: errorMessage,
          });
        }
        setConfirmDialog(null);
      },
      onCancel: () => setConfirmDialog(null),
    });
  };

  const handleBulkDepartmentAssignment = async (departmentId, userIds) => {
    try {
      await api.post(`/departments/${departmentId}/assign-users`, { userIds });
      await fetchTeamMembers();
      await fetchDepartments();
      setNotification({
        type: "success",
        message: `${userIds.length} team members assigned to department successfully!`,
      });
    } catch (error) {
      console.error("Error assigning users to department:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Failed to assign users to department. Please try again.";
      setNotification({
        type: "error",
        message: errorMessage,
      });
    }
  };

  const getDepartmentColor = (departmentName) => {
    const colors = {
      Creative: "bg-pink-100 text-pink-700",
      SEO: "bg-green-100 text-green-700",
      Operations: "bg-blue-100 text-blue-700",
      Marketing: "bg-purple-100 text-purple-700",
      Support: "bg-yellow-100 text-yellow-700",
      Development: "bg-indigo-100 text-indigo-700",
    };
    return colors[departmentName] || "bg-gray-100 text-gray-700";
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    setForm({
      name: member.name || "",
      email: member.email || "",
      department: member.department?._id || member.department || "",
      role: member.role || "employee", // Use role instead of accessLevel
      reportingTo:
        member.reportingManagers && member.reportingManagers.length > 0
          ? member.reportingManagers.map((m) =>
              typeof m === "object" ? m._id : m
            )
          : [],
      status: member.isActive ? "Active" : "Inactive",
      initialPassword: "", // Don't show existing password
    });
    setShowModal(true);
  };

  const handleReset = async (id) => {
    setConfirmDialog({
      title: "Reset Password",
      message:
        "Are you sure you want to reset this team member's password? A new secure password will be generated and the user will be required to change it on their next login.",
      onConfirm: async () => {
        try {
          const response = await api.post(`/users/${id}/reset-password`, {
            mustChangePassword: true,
          });

          const newPassword = response.data.newPassword;
          setNotification({
            type: "success",
            message: newPassword
              ? `Password reset successfully! New password: ${newPassword}. User must change password on next login.`
              : "Password reset successfully! User must change password on next login.",
          });
        } catch (error) {
          console.error("Error resetting password:", error);
          const errorMessage =
            error.response?.data?.message ||
            "Failed to reset password. Please try again.";
          setNotification({
            type: "error",
            message: errorMessage,
          });
        }
        setConfirmDialog(null);
      },
      onCancel: () => setConfirmDialog(null),
    });
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      title: "Delete Team Member",
      message:
        "Are you sure you want to delete this team member? This action cannot be undone.",
      onConfirm: async () => {
        try {
          await api.delete(`/users/${id}`);
          await fetchTeamMembers(); // Refresh the list
          setNotification({
            type: "success",
            message: "Team member deleted successfully!",
          });
        } catch (error) {
          console.error("Error deleting team member:", error);
          setNotification({
            type: "error",
            message: "Failed to delete team member. Please try again.",
          });
        }
        setConfirmDialog(null);
      },
      onCancel: () => setConfirmDialog(null),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!form.name || !form.email || !form.role) {
      setNotification({
        type: "error",
        message: "Name, email, and role are required fields.",
      });
      return;
    }

    // Validate initial password for new users
    if (!editingMember && !form.initialPassword) {
      setNotification({
        type: "error",
        message: "Initial password is required for new team members.",
      });
      return;
    }

    // Validate password strength for new users
    if (!editingMember && passwordValidation && !passwordValidation.isValid) {
      setNotification({
        type: "error",
        message:
          "Password does not meet security requirements. Please check the requirements below.",
      });
      return;
    }

    try {
      const formData = {
        name: form.name,
        email: form.email,
        role: form.role, // Use role instead of accessLevel
        department: form.department || null,
        reportingManagers:
          form.reportingTo && form.reportingTo.length > 0
            ? form.reportingTo
            : [],
        isActive: form.status === "Active",
      };

      // Add password for new users only
      if (!editingMember && form.initialPassword) {
        formData.password = form.initialPassword;
        formData.mustChangePassword = true; // Force password change on first login
      }

      if (editingMember) {
        // Update existing member
        await api.patch(`/users/${editingMember._id}`, formData);
        setNotification({
          type: "success",
          message: "Team member updated successfully!",
        });
      } else {
        // Create new member
        await api.post("/users", formData);
        setNotification({
          type: "success",
          message: "Team member created successfully!",
        });
      }
      await fetchTeamMembers(); // Refresh the list
      setShowModal(false);
      setEditingMember(null);
      setForm({
        name: "",
        email: "",
        department: "",
        role: "employee",
        reportingTo: [],
        status: "Active",
        initialPassword: "",
      });
    } catch (error) {
      console.error("Error saving team member:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Failed to save team member. Please try again.";
      setNotification({
        type: "error",
        message: errorMessage,
      });
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case "manager":
        return "bg-blue-100 text-blue-700";
      case "admin":
        return "bg-purple-100 text-purple-700";
      case "client":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-green-100 text-green-700";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Inactive":
        return "bg-red-100 text-red-700";
      case "Pending":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-green-100 text-green-700";
    }
  };

  const getInitials = (name) => {
    return name
      ? name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
      : "?";
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600">
            Manage your team members, departments, and hierarchy
          </p>
        </div>
        <div className="flex space-x-3">
          {canAddTeam && activeTab === "members" && (
            <button
              onClick={() => {
                setEditingMember(null);
                setForm({
                  name: "",
                  email: "",
                  department: "",
                  role: "employee",
                  reportingTo: [],
                  status: "Active",
                  initialPassword: "",
                });
                setShowModal(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
            >
              <span>+</span>
              <span>Add Team Member</span>
            </button>
          )}
          {canAddTeam && activeTab === "departments" && (
            <button
              onClick={() => {
                setEditingDepartment(null);
                setDepartmentForm({ name: "", description: "", manager: "" });
                setShowDepartmentModal(true);
              }}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
            >
              <span>+</span>
              <span>Add Department</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab("members")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "members"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Team Members
            <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
              {teamMembers.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("departments")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "departments"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Departments
            <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
              {departments.length}
            </span>
          </button>
        </nav>
      </div>

      {/* Team Members Section */}
      {activeTab === "members" && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Team Members
              </h2>
              <div className="flex items-center space-x-4">
                {departments.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-gray-700">
                      Filter by Department:
                    </label>
                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept._id} value={dept._id}>
                          {dept.name} ({dept.userCount || 0} members)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="text-sm text-gray-500">
                  {departmentFilter 
                    ? `${teamMembers.filter(member => 
                        member.department && member.department._id === departmentFilter
                      ).length} members in selected department`
                    : `${teamMembers.length} total members`
                  }
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="text-left text-sm font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-6 py-3">Employee</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Access Level</th>
                  <th className="px-6 py-3">Reporting To</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      Loading team members...
                    </td>
                  </tr>
                ) : teamMembers.filter(
                    (member) =>
                      !departmentFilter ||
                      (member.department &&
                        member.department._id === departmentFilter)
                  ).length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      {departmentFilter
                        ? "No team members found in selected department."
                        : "No team members found. Add your first team member to get started."}
                    </td>
                  </tr>
                ) : (
                  teamMembers
                    .filter(
                      (member) =>
                        !departmentFilter ||
                        (member.department &&
                          member.department._id === departmentFilter)
                    )
                    .map((member) => (
                      <tr
                        key={member._id || member.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        {/* Employee Column */}
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                              {getInitials(member.name)}
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">
                                {member.name || "N/A"}
                              </div>
                              <div className="text-sm text-gray-500">
                                {member.email || "N/A"}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Department Column */}
                        <td className="px-6 py-4">
                          {member.department?.name ? (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getDepartmentColor(member.department.name)}`}>
                              {member.department.name}
                            </span>
                          ) : (
                            <span className="text-gray-500 italic">No department</span>
                          )}
                        </td>

                        {/* Access Level Column */}
                        <td className="px-6 py-4">
                          <span
                            className={`${getRoleColor(
                              member.role
                            )} px-3 py-1 rounded-full text-xs font-medium`}
                          >
                            {member.role || "employee"}
                          </span>
                        </td>

                        {/* Reporting To Column */}
                        <td className="px-6 py-4">
                          <span className="text-gray-900">
                            {member.reportingManagers &&
                            member.reportingManagers.length > 0
                              ? typeof member.reportingManagers[0] === "object"
                                ? member.reportingManagers[0].name
                                : "Manager ID: " + member.reportingManagers[0]
                              : "No manager"}
                          </span>
                        </td>

                        {/* Status Column */}
                        <td className="px-6 py-4">
                          <span
                            className={`${getStatusColor(
                              member.isActive ? "Active" : "Inactive"
                            )} px-3 py-1 rounded-full text-xs font-medium`}
                          >
                            {member.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        {/* Actions Column */}
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            {canEditTeam && (
                              <button
                                onClick={() => handleEdit(member)}
                                className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded text-sm font-medium transition-colors flex items-center space-x-1"
                              >
                                <span>✏️</span>
                                <span>Edit</span>
                              </button>
                            )}
                            {canEditTeam && (
                              <button
                                onClick={() =>
                                  handleReset(member._id || member.id)
                                }
                                className="text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50 px-2 py-1 rounded text-sm font-medium transition-colors flex items-center space-x-1"
                              >
                                <span>🔑</span>
                                <span>Reset</span>
                              </button>
                            )}
                            {canDeleteTeam && (
                              <button
                                onClick={() =>
                                  handleDelete(member._id || member.id)
                                }
                                className="text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded text-sm font-medium transition-colors flex items-center space-x-1"
                              >
                                <span>🗑️</span>
                                <span>Delete</span>
                              </button>
                            )}
                            {!canEditTeam && !canDeleteTeam && (
                              <span className="text-gray-500 text-sm italic">
                                View Only
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Departments Section */}
      {activeTab === "departments" && (
        <div className="space-y-6">
          {/* Department Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">📊</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Departments</p>
                  <p className="text-2xl font-semibold text-gray-900">{departments.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">👥</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Members</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {departments.reduce((sum, dept) => sum + (dept.userCount || 0), 0)}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">👨‍💼</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">With Managers</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {departments.filter(dept => dept.manager).length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">⚠️</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Unassigned</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {teamMembers.filter(member => !member.department).length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Unassigned Members Alert */}
          {teamMembers.filter(member => !member.department).length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-600">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Unassigned Team Members
                    </h3>
                    <p className="text-sm text-yellow-700">
                      {teamMembers.filter(member => !member.department).length} team members are not assigned to any department.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab("members")}
                  className="text-sm bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-3 py-1 rounded-md transition-colors"
                >
                  View Members
                </button>
              </div>
            </div>
          )}

          {/* Quick Department Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {departments.slice(0, 6).map((department) => (
              <div key={department._id} className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xs">
                      {department.name.charAt(0).toUpperCase()}
                    </div>
                    <h3 className="font-medium text-gray-900">{department.name}</h3>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDepartmentColor(department.name)}`}>
                    {["Creative", "SEO", "Operations", "Marketing", "Support", "Development"].includes(department.name) 
                      ? "Core" 
                      : "Custom"
                    }
                  </span>
                </div>
                <div className="text-sm text-gray-600 mb-3">
                  {department.description || "No description"}
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <span className="font-medium text-gray-900">{department.userCount || 0}</span>
                    <span className="text-gray-500"> members</span>
                  </div>
                  <div className="flex space-x-2">
                    {department.userCount > 0 && (
                      <button
                        onClick={() => {
                          setDepartmentFilter(department._id);
                          setActiveTab("members");
                        }}
                        className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded transition-colors"
                      >
                        View Team
                      </button>
                    )}
                    {canEditTeam && (
                      <button
                        onClick={() => handleEditDepartment(department)}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Departments Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">All Departments</h2>
                <div className="text-sm text-gray-500">
                  Predefined departments: Creative, SEO, Operations, Marketing, Support, Development
                </div>
              </div>
            </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="text-left text-sm font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Manager</th>
                  <th className="px-6 py-3">Team Members</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      Loading departments...
                    </td>
                  </tr>
                ) : departments.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      No departments found. Add your first department to get
                      started.
                    </td>
                  </tr>
                ) : (
                  departments.map((department) => (
                    <tr
                      key={department._id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      {/* Department Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm">
                            {department.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold text-gray-900">
                                {department.name}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDepartmentColor(department.name)}`}>
                                {["Creative", "SEO", "Operations", "Marketing", "Support", "Development"].includes(department.name) 
                                  ? "Predefined" 
                                  : "Custom"
                                }
                              </span>
                            </div>
                            <div className="text-sm text-gray-500">
                              Created{" "}
                              {new Date(
                                department.createdAt
                              ).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Description Column */}
                      <td className="px-6 py-4">
                        <span className="text-gray-900">
                          {department.description || "No description"}
                        </span>
                      </td>

                      {/* Manager Column */}
                      <td className="px-6 py-4">
                        <span className="text-gray-900">
                          {department.manager?.name || "No manager assigned"}
                        </span>
                      </td>

                      {/* Team Members Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-900 font-medium">
                            {department.userCount || 0}
                          </span>
                          <span className="text-gray-500">members</span>
                          {department.userCount > 0 && (
                            <button
                              onClick={() => {
                                setDepartmentFilter(department._id);
                                setActiveTab("members");
                              }}
                              className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded transition-colors"
                            >
                              View
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="px-6 py-4">
                        <span
                          className={`${getStatusColor(
                            department.isActive ? "Active" : "Inactive"
                          )} px-3 py-1 rounded-full text-xs font-medium`}
                        >
                          {department.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          {canEditTeam && (
                            <button
                              onClick={() => handleEditDepartment(department)}
                              className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded text-sm font-medium transition-colors flex items-center space-x-1"
                            >
                              <span>✏️</span>
                              <span>Edit</span>
                            </button>
                          )}
                          {canDeleteTeam && department.userCount === 0 && (
                            <button
                              onClick={() =>
                                handleDeleteDepartment(
                                  department._id,
                                  department.name
                                )
                              }
                              className="text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded text-sm font-medium transition-colors flex items-center space-x-1"
                            >
                              <span>🗑️</span>
                              <span>Delete</span>
                            </button>
                          )}
                          {canDeleteTeam && department.userCount > 0 && (
                            <span className="text-gray-400 text-sm italic" title="Cannot delete department with members">
                              Has Members
                            </span>
                          )}
                          {!canEditTeam && !canDeleteTeam && (
                            <span className="text-gray-500 text-sm italic">
                              View Only
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal for Add/Edit Department */}
      {showDepartmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingDepartment ? "Edit Department" : "Add New Department"}
              </h3>
              <button
                onClick={() => {
                  setShowDepartmentModal(false);
                  setEditingDepartment(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDepartment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  value={departmentForm.name}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      name: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter department name"
                />
                {!editingDepartment && (
                  <p className="text-xs text-gray-500 mt-1">
                    Predefined departments: Creative, SEO, Operations, Marketing, Support, Development
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={departmentForm.description}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter department description"
                  rows="3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department Manager
                </label>
                <select
                  value={departmentForm.manager}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      manager: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Manager</option>
                  {managers.map((manager) => (
                    <option key={manager._id} value={manager._id}>
                      {manager.name} ({manager.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap space-x-0 sm:space-x-3 space-y-2 sm:space-y-0 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowDepartmentModal(false);
                    setEditingDepartment(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium transition-colors w-full sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors w-full sm:w-auto"
                >
                  {editingDepartment ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Add/Edit Team Member */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingMember ? "Edit Team Member" : "Add New Team Member"}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingMember(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department
                </label>
                <select
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Department</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role *
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                  <option value="client">Client</option>
                </select>
              </div>

              {form.role !== "admin" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reporting To
                  </label>
                  <select
                    multiple
                    value={form.reportingTo}
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions).map(
                        (o) => o.value
                      );
                      setForm({ ...form, reportingTo: values });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent h-32"
                  >
                    {managers
                      .filter((m) =>
                        form.role === "manager"
                          ? m.role === "admin"
                          : ["admin", "manager"].includes(m.role)
                      )
                      .map((manager) => (
                        <option key={manager._id} value={manager._id}>
                          {manager.name} ({manager.role})
                        </option>
                      ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Hold Ctrl/Cmd to select multiple managers
                  </p>
                </div>
              )}

              {!editingMember && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Initial Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={form.initialPassword}
                      onChange={(e) =>
                        setForm({ ...form, initialPassword: e.target.value })
                      }
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter initial password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>

                  {/* Password Strength Indicator */}
                  {passwordStrength && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-700">
                          Password Strength
                        </span>
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded border ${getStrengthColor(
                            passwordStrength.level
                          )}`}
                        >
                          {passwordStrength.level}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${getStrengthBarColor(
                            passwordStrength.level
                          )}`}
                          style={{ width: `${passwordStrength.score}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Password Requirements */}
                  {form.initialPassword && passwordValidation && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center">
                          {form.initialPassword.length >= 8 ? (
                            <FaCheck className="text-green-500 mr-1" />
                          ) : (
                            <FaExclamationTriangle className="text-red-500 mr-1" />
                          )}
                          <span
                            className={
                              form.initialPassword.length >= 8
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            At least 8 characters
                          </span>
                        </div>
                        <div className="flex items-center">
                          {/[A-Z]/.test(form.initialPassword) ? (
                            <FaCheck className="text-green-500 mr-1" />
                          ) : (
                            <FaExclamationTriangle className="text-red-500 mr-1" />
                          )}
                          <span
                            className={
                              /[A-Z]/.test(form.initialPassword)
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            Uppercase letter
                          </span>
                        </div>
                        <div className="flex items-center">
                          {/[a-z]/.test(form.initialPassword) ? (
                            <FaCheck className="text-green-500 mr-1" />
                          ) : (
                            <FaExclamationTriangle className="text-red-500 mr-1" />
                          )}
                          <span
                            className={
                              /[a-z]/.test(form.initialPassword)
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            Lowercase letter
                          </span>
                        </div>
                        <div className="flex items-center">
                          {/\d/.test(form.initialPassword) ? (
                            <FaCheck className="text-green-500 mr-1" />
                          ) : (
                            <FaExclamationTriangle className="text-red-500 mr-1" />
                          )}
                          <span
                            className={
                              /\d/.test(form.initialPassword)
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            Number
                          </span>
                        </div>
                        <div className="flex items-center">
                          {/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
                            form.initialPassword
                          ) ? (
                            <FaCheck className="text-green-500 mr-1" />
                          ) : (
                            <FaExclamationTriangle className="text-red-500 mr-1" />
                          )}
                          <span
                            className={
                              /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
                                form.initialPassword
                              )
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            Special character
                          </span>
                        </div>
                      </div>

                      {passwordValidation.errors.length > 0 && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                          <p className="font-medium text-red-800 mb-1">
                            Issues:
                          </p>
                          <ul className="text-red-700 space-y-1">
                            {passwordValidation.errors
                              .slice(0, 3)
                              .map((error, index) => (
                                <li key={index}>• {error}</li>
                              ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-gray-500 mt-1">
                    User will be required to change password on first login
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className="flex flex-wrap space-x-0 sm:space-x-3 space-y-2 sm:space-y-0 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingMember(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium transition-colors w-full sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium transition-colors w-full sm:w-auto"
                >
                  {editingMember ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification Popup */}
      {notification && (
        <div className="fixed top-4 right-4 z-50">
          <div
            className={`px-6 py-4 rounded-lg shadow-lg max-w-sm ${
              notification.type === "success"
                ? "bg-green-500 text-white"
                : "bg-red-500 text-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{notification.message}</span>
              <button
                onClick={() => setNotification(null)}
                className="ml-4 text-white hover:text-gray-200"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {confirmDialog.title}
              </h3>
              <p className="text-gray-600">{confirmDialog.message}</p>
            </div>
            <div className="flex flex-wrap space-x-0 sm:space-x-3 space-y-2 sm:space-y-0">
              <button
                onClick={confirmDialog.onCancel}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium transition-colors w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md font-medium transition-colors w-full sm:w-auto"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
