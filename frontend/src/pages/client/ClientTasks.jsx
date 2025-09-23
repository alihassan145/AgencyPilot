import { useState, useEffect } from "react";
import {
  FaTasks,
  FaPlus,
  FaFilter,
  FaSearch,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaSpinner,
  FaCalendarAlt,
  FaUser,
  FaProjectDiagram,
  FaTimes,
  FaEdit,
  FaEye,
} from "react-icons/fa";

export default function ClientTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [filters, setFilters] = useState({
    status: "",
    approvalStatus: "",
    projectId: "",
    search: "",
  });
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    fetchTasks();
    fetchProjects();
  }, [filters]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await fetch(`/api/client/tasks?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await fetch("/api/client/projects", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setProjects(data.projects || []);
      }
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      status: "",
      approvalStatus: "",
      projectId: "",
      search: "",
    });
  };

  const getStatusIcon = (status) => {
    const icons = {
      todo: <FaClock className="text-gray-500" />,
      in_progress: <FaSpinner className="text-blue-500 animate-spin" />,
      done: <FaCheckCircle className="text-green-500" />,
    };
    return icons[status] || icons.todo;
  };

  const getApprovalStatusBadge = (approvalStatus, createdByClient) => {
    if (!createdByClient) return null;

    const badges = {
      pending: {
        color: "bg-yellow-100 text-yellow-700",
        text: "Pending Approval",
      },
      approved: { color: "bg-green-100 text-green-700", text: "Approved" },
      rejected: { color: "bg-red-100 text-red-700", text: "Rejected" },
    };

    const badge = badges[approvalStatus] || badges.pending;

    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}
      >
        {badge.text}
      </span>
    );
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: "text-green-600",
      medium: "text-yellow-600",
      high: "text-red-600",
    };
    return colors[priority] || colors.medium;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-purple-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <FaTasks className="mr-3 text-purple-500" />
              My Tasks
            </h1>
            <p className="text-gray-600 mt-2">
              View your project tasks and submit new requests
            </p>
          </div>
          <button
            onClick={() => setShowTaskForm(true)}
            className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 flex items-center space-x-2"
          >
            <FaPlus />
            <span>Request Task</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <FaFilter className="text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                Filters:
              </span>
            </div>

            <select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Status</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>

            <select
              value={filters.approvalStatus}
              onChange={(e) =>
                handleFilterChange("approvalStatus", e.target.value)
              }
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Approvals</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={filters.projectId}
              onChange={(e) => handleFilterChange("projectId", e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.projectId} value={project.projectId}>
                  {project.projectName}
                </option>
              ))}
            </select>

            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="border border-gray-300 rounded-md pl-10 pr-4 py-2 text-sm w-64"
              />
            </div>

            {Object.values(filters).some((v) => v) && (
              <button
                onClick={clearFilters}
                className="text-sm text-purple-600 hover:text-purple-700 flex items-center space-x-1"
              >
                <FaTimes />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Tasks List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {error ? (
            <div className="p-6 text-center">
              <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Failed to load tasks: {error}
              </p>
              <button
                onClick={fetchTasks}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Try Again
              </button>
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center">
              <FaTasks className="text-6xl text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No tasks found
              </h3>
              <p className="text-gray-600 mb-6">
                {Object.values(filters).some((v) => v)
                  ? "No tasks match your current filters"
                  : "You don't have any tasks yet. Request your first task to get started!"}
              </p>
              <button
                onClick={() => setShowTaskForm(true)}
                className="bg-purple-500 text-white px-6 py-3 rounded-lg hover:bg-purple-600 flex items-center space-x-2 mx-auto"
              >
                <FaPlus />
                <span>Request Your First Task</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {tasks.map((task) => (
                <TaskCard key={task._id} task={task} onUpdate={fetchTasks} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Task Request Modal */}
      {showTaskForm && (
        <TaskRequestModal
          projects={projects}
          onClose={() => setShowTaskForm(false)}
          onSubmit={fetchTasks}
        />
      )}
    </div>
  );
}

function TaskCard({ task, onUpdate }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="p-6 hover:bg-gray-50 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-4 flex-1">
          <div className="flex-shrink-0 mt-1">{getStatusIcon(task.status)}</div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-3 mb-2">
              <h3 className="text-lg font-medium text-gray-900 truncate">
                {task.title}
              </h3>
              {getApprovalStatusBadge(
                task.approvalStatus,
                task.createdByClient
              )}
              <span
                className={`text-sm font-medium ${getPriorityColor(
                  task.priority
                )}`}
              >
                {task.priority?.toUpperCase()}
              </span>
            </div>

            {task.description && (
              <p className="text-gray-600 mb-3 line-clamp-2">
                {task.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              {task.assignedTo && (
                <div className="flex items-center space-x-1">
                  <FaUser />
                  <span>{task.assignedTo.name}</span>
                </div>
              )}

              {task.dueDate && (
                <div className="flex items-center space-x-1">
                  <FaCalendarAlt />
                  <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                </div>
              )}

              {task.projectName && (
                <div className="flex items-center space-x-1">
                  <FaProjectDiagram />
                  <span>{task.projectName}</span>
                </div>
              )}

              <div className="flex items-center space-x-1">
                <span>Created:</span>
                <span>{new Date(task.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            {task.rejectionReason && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">
                  <strong>Rejection Reason:</strong> {task.rejectionReason}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 ml-4">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
            title="View Details"
          >
            <FaEye />
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Status:</strong>{" "}
              {task.status?.replace("_", " ").toUpperCase()}
            </div>
            <div>
              <strong>Priority:</strong> {task.priority?.toUpperCase()}
            </div>
            {task.reportingManager && (
              <div>
                <strong>Manager:</strong> {task.reportingManager.name}
              </div>
            )}
            {task.approvedBy && (
              <div>
                <strong>Approved By:</strong> {task.approvedBy.name}
              </div>
            )}
            {task.completedAt && (
              <div>
                <strong>Completed:</strong>{" "}
                {new Date(task.completedAt).toLocaleDateString()}
              </div>
            )}
            {task.approvedAt && (
              <div>
                <strong>Approved:</strong>{" "}
                {new Date(task.approvedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskRequestModal({ projects, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
    projectId: "",
    projectName: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/client/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit task request");
      }

      onSubmit();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProjectChange = (projectId) => {
    const project = projects.find((p) => p.projectId === projectId);
    setFormData((prev) => ({
      ...prev,
      projectId,
      projectName: project?.projectName || "",
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Request New Task
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <FaTimes />
            </button>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Submit a task request for approval by your project manager
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Enter task title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Describe the task in detail"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, priority: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, dueDate: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Project
              </label>
              <select
                value={formData.projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.projectId} value={project.projectId}>
                    {project.projectName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 disabled:opacity-50 flex items-center space-x-2"
            >
              {submitting && <FaSpinner className="animate-spin" />}
              <span>{submitting ? "Submitting..." : "Submit Request"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getStatusIcon(status) {
  const icons = {
    todo: <FaClock className="text-gray-500" />,
    in_progress: <FaSpinner className="text-blue-500 animate-spin" />,
    done: <FaCheckCircle className="text-green-500" />,
  };
  return icons[status] || icons.todo;
}

function getApprovalStatusBadge(approvalStatus, createdByClient) {
  if (!createdByClient) return null;

  const badges = {
    pending: {
      color: "bg-yellow-100 text-yellow-700",
      text: "Pending Approval",
    },
    approved: { color: "bg-green-100 text-green-700", text: "Approved" },
    rejected: { color: "bg-red-100 text-red-700", text: "Rejected" },
  };

  const badge = badges[approvalStatus] || badges.pending;

  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}
    >
      {badge.text}
    </span>
  );
}

function getPriorityColor(priority) {
  const colors = {
    low: "text-green-600",
    medium: "text-yellow-600",
    high: "text-red-600",
  };
  return colors[priority] || colors.medium;
}
