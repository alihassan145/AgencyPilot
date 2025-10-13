import React, { useState, useEffect } from "react";
import {
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCheck,
  FaExclamationTriangle,
} from "react-icons/fa";
import api from "../api/client";

export default function ForcePasswordChange({ onPasswordChanged }) {
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [passwordValidation, setPasswordValidation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (formData.newPassword !== formData.confirmPassword) {
      setError("New passwords don't match");
      return;
    }

    if (passwordValidation && !passwordValidation.isValid) {
      setError("Password does not meet security requirements");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/force-password-change", {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      // Call the callback to indicate password was changed successfully
      onPasswordChanged();
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to change password";
      setError(errorMessage);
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-red-100">
            <FaLock className="h-6 w-6 text-red-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Password Change Required
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            For security reasons, you must change your password before
            continuing.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Current Password */}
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

            {/* New Password */}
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

            {/* Confirm Password */}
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
                      <span className="text-xs">Passwords don't match</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Password Requirements */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-900 mb-2">
              Password Requirements:
            </h4>
            {passwordValidation ? (
              <ul className="text-sm space-y-1">
                <li className="flex items-center">
                  {formData.newPassword.length >= 8 ? (
                    <FaCheck className="text-green-500 mr-2" />
                  ) : (
                    <FaExclamationTriangle className="text-red-500 mr-2" />
                  )}
                  <span
                    className={
                      formData.newPassword.length >= 8
                        ? "text-green-700"
                        : "text-red-700"
                    }
                  >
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

            {passwordValidation && passwordValidation.errors.length > 0 && (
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

          <div>
            <button
              type="submit"
              disabled={
                loading || (passwordValidation && !passwordValidation.isValid)
              }
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Changing Password..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
