import React, { useState, useEffect } from "react";
import {
  FaUser,
  FaLock,
  FaEnvelope,
  FaSave,
  FaTimes,
  FaEye,
  FaEyeSlash,
  FaCheck,
  FaExclamationTriangle,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

export default function Profile() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [passwordValidation, setPasswordValidation] = useState(null);

  // Validate password strength in real-time
  useEffect(() => {
    if (formData.newPassword) {
      validatePasswordStrength(formData.newPassword);
    } else {
      setPasswordStrength(null);
      setPasswordValidation(null);
    }
  }, [formData.newPassword]);

  const validatePasswordStrength = async (password) => {
    try {
      const response = await api.post("/auth/validate-password", { password });
      setPasswordValidation(response.data);
      setPasswordStrength(response.data.strength);
    } catch (error) {
      console.error("Error validating password:", error);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.patch("/users/me", {
        name: formData.name,
        email: formData.email,
      });
      setMessage({ type: "success", text: "Profile updated successfully!" });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to update profile";
      setMessage({ type: "error", text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (formData.newPassword !== formData.confirmPassword) {
      setMessage({ type: "error", text: "New passwords don't match" });
      return;
    }

    if (passwordValidation && !passwordValidation.isValid) {
      setMessage({
        type: "error",
        text: "Password does not meet security requirements",
      });
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/change-password", {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setMessage({ type: "success", text: "Password changed successfully!" });
      setFormData((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
      setPasswordStrength(null);
      setPasswordValidation(null);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to change password";
      setMessage({ type: "error", text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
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

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-8 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="text-gray-600 mt-2">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Message Display */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg border ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{message.text}</span>
              <button
                onClick={() => setMessage(null)}
                className="text-current opacity-70 hover:opacity-100"
              >
                <FaTimes />
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {/* Tabs */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab("profile")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "profile"
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <FaUser className="inline mr-2" />
                Profile Information
              </button>
              <button
                onClick={() => setActiveTab("password")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "password"
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <FaLock className="inline mr-2" />
                Change Password
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === "profile" && (
              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Enter your full name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Enter your email address"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Role
                  </label>
                  <input
                    type="text"
                    value={user?.role || "Unknown"}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Contact your administrator to change your role
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <FaSave className="mr-2" />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            {activeTab === "password" && (
              <form onSubmit={handlePasswordChange} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword.current ? "text" : "password"}
                      value={formData.currentPassword}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          currentPassword: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Enter your current password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility("current")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword.current ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.new ? "text" : "password"}
                        value={formData.newPassword}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            newPassword: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="Enter new password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility("new")}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                      >
                        {showPassword.new ? <FaEyeSlash /> : <FaEye />}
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
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.confirm ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="Confirm new password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility("confirm")}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                      >
                        {showPassword.confirm ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>

                    {/* Password Match Indicator */}
                    {formData.confirmPassword && (
                      <div className="mt-2 flex items-center">
                        {formData.newPassword === formData.confirmPassword ? (
                          <div className="flex items-center text-green-600">
                            <FaCheck className="mr-1" />
                            <span className="text-xs">Passwords match</span>
                          </div>
                        ) : (
                          <div className="flex items-center text-red-600">
                            <FaExclamationTriangle className="mr-1" />
                            <span className="text-xs">
                              Passwords don't match
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Password Requirements and Validation */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">
                    Password Requirements:
                  </h4>
                  {passwordValidation ? (
                    <ul className="text-sm space-y-1">
                      <li className="flex items-center">
                        <FaCheck className="text-green-500 mr-2" />
                        <span className="text-green-700">
                          At least 8 characters long
                        </span>
                      </li>
                      <li className="flex items-center">
                        {/[A-Z]/.test(formData.newPassword) ? (
                          <FaCheck className="text-green-500 mr-2" />
                        ) : (
                          <FaExclamationTriangle className="text-red-500 mr-2" />
                        )}
                        <span
                          className={
                            /[A-Z]/.test(formData.newPassword)
                              ? "text-green-700"
                              : "text-red-700"
                          }
                        >
                          Contains at least one uppercase letter
                        </span>
                      </li>
                      <li className="flex items-center">
                        {/[a-z]/.test(formData.newPassword) ? (
                          <FaCheck className="text-green-500 mr-2" />
                        ) : (
                          <FaExclamationTriangle className="text-red-500 mr-2" />
                        )}
                        <span
                          className={
                            /[a-z]/.test(formData.newPassword)
                              ? "text-green-700"
                              : "text-red-700"
                          }
                        >
                          Contains at least one lowercase letter
                        </span>
                      </li>
                      <li className="flex items-center">
                        {/\d/.test(formData.newPassword) ? (
                          <FaCheck className="text-green-500 mr-2" />
                        ) : (
                          <FaExclamationTriangle className="text-red-500 mr-2" />
                        )}
                        <span
                          className={
                            /\d/.test(formData.newPassword)
                              ? "text-green-700"
                              : "text-red-700"
                          }
                        >
                          Contains at least one number
                        </span>
                      </li>
                      <li className="flex items-center">
                        {/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
                          formData.newPassword
                        ) ? (
                          <FaCheck className="text-green-500 mr-2" />
                        ) : (
                          <FaExclamationTriangle className="text-red-500 mr-2" />
                        )}
                        <span
                          className={
                            /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
                              formData.newPassword
                            )
                              ? "text-green-700"
                              : "text-red-700"
                          }
                        >
                          Contains at least one special character
                        </span>
                      </li>
                    </ul>
                  ) : (
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• At least 8 characters long</li>
                      <li>• Contains at least one uppercase letter</li>
                      <li>• Contains at least one lowercase letter</li>
                      <li>• Contains at least one number</li>
                      <li>• Contains at least one special character</li>
                    </ul>
                  )}

                  {passwordValidation &&
                    passwordValidation.errors.length > 0 && (
                      <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
                        <p className="text-sm font-medium text-red-800 mb-1">
                          Issues to fix:
                        </p>
                        <ul className="text-sm text-red-700 space-y-1">
                          {passwordValidation.errors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <FaLock className="mr-2" />
                    {loading ? "Changing..." : "Change Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
