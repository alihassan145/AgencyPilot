import { useState, useEffect } from "react";
import {
  FaClipboardList,
  FaChartLine,
  FaProjectDiagram,
  FaCalendarAlt,
  FaDownload,
  FaFilter,
  FaSpinner,
  FaExclamationTriangle,
  FaTasks,
  FaCheckCircle,
  FaClock,
  FaUser,
} from "react-icons/fa";

export default function ClientReports() {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    projectId: "",
    startDate: "",
    endDate: "",
  });
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    fetchReports();
    fetchProjects();
  }, [filters]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await fetch(`/api/client/reports?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch reports");
      }

      const data = await response.json();
      setReportData(data);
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
      projectId: "",
      startDate: "",
      endDate: "",
    });
  };

  const exportReport = () => {
    // In a real implementation, this would generate and download a report
    console.log("Exporting report with filters:", filters);
    alert("Report export functionality would be implemented here");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-purple-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading your reports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">Failed to load reports: {error}</p>
          <button
            onClick={fetchReports}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { taskStatistics, projectStatistics, recentCompletedTasks } =
    reportData || {};

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <FaClipboardList className="mr-3 text-purple-500" />
              Project Reports
            </h1>
            <p className="text-gray-600 mt-2">
              Track your project progress and performance metrics
            </p>
          </div>

          <button
            onClick={exportReport}
            className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 flex items-center space-x-2"
          >
            <FaDownload />
            <span>Export Report</span>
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

            {projects.length > 0 && (
              <select
                value={filters.projectId}
                onChange={(e) =>
                  handleFilterChange("projectId", e.target.value)
                }
                className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="">All Projects</option>
                {projects.map((project) => (
                  <option key={project.projectId} value={project.projectId}>
                    {project.projectName}
                  </option>
                ))}
              </select>
            )}

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              placeholder="Start Date"
            />

            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              placeholder="End Date"
            />

            {Object.values(filters).some((v) => v) && (
              <button
                onClick={clearFilters}
                className="text-sm text-purple-600 hover:text-purple-700"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Task Statistics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <FaTasks className="mr-2 text-blue-500" />
                  Task Overview
                </h2>
              </div>
              <div className="p-6">
                <TaskStatisticsChart taskStatistics={taskStatistics} />
              </div>
            </div>

            {/* Project Statistics */}
            {projectStatistics && projectStatistics.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                    <FaProjectDiagram className="mr-2 text-purple-500" />
                    Project Progress
                  </h2>
                </div>
                <div className="p-6">
                  <ProjectProgressChart projectStatistics={projectStatistics} />
                </div>
              </div>
            )}

            {/* Recent Completed Tasks */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <FaCheckCircle className="mr-2 text-green-500" />
                  Recently Completed Tasks
                </h2>
              </div>
              <div className="p-6">
                <RecentCompletedTasks tasks={recentCompletedTasks} />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Summary</h3>
              </div>
              <div className="p-4 space-y-4">
                <SummaryStats taskStatistics={taskStatistics} />
              </div>
            </div>

            {/* Report Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Report Details</h3>
              </div>
              <div className="p-4 space-y-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <FaCalendarAlt className="text-gray-400" />
                  <span>Generated: {new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaFilter className="text-gray-400" />
                  <span>
                    Period: {filters.startDate || "All time"} -{" "}
                    {filters.endDate || "Present"}
                  </span>
                </div>
                {filters.projectId && (
                  <div className="flex items-center space-x-2">
                    <FaProjectDiagram className="text-gray-400" />
                    <span>
                      Project:{" "}
                      {projects.find((p) => p.projectId === filters.projectId)
                        ?.projectName || "Selected"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Quick Actions</h3>
              </div>
              <div className="p-4 space-y-2">
                <button
                  onClick={() => (window.location.href = "#tasks")}
                  className="w-full flex items-center space-x-2 p-3 rounded-lg hover:bg-purple-50 transition-colors text-left"
                >
                  <FaTasks className="text-purple-500" />
                  <span className="text-sm">View All Tasks</span>
                </button>
                <button
                  onClick={() => (window.location.href = "#calendar")}
                  className="w-full flex items-center space-x-2 p-3 rounded-lg hover:bg-purple-50 transition-colors text-left"
                >
                  <FaCalendarAlt className="text-purple-500" />
                  <span className="text-sm">View Calendar</span>
                </button>
                <button
                  onClick={() => (window.location.href = "#dashboard")}
                  className="w-full flex items-center space-x-2 p-3 rounded-lg hover:bg-purple-50 transition-colors text-left"
                >
                  <FaChartLine className="text-purple-500" />
                  <span className="text-sm">View Dashboard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskStatisticsChart({ taskStatistics }) {
  const stats = taskStatistics || {};
  const total = Object.values(stats).reduce((sum, count) => sum + count, 0);

  if (total === 0) {
    return (
      <div className="text-center py-8">
        <FaTasks className="text-4xl text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No task data available</p>
      </div>
    );
  }

  const statusData = [
    {
      status: "todo",
      label: "To Do",
      count: stats.todo || 0,
      color: "bg-gray-500",
    },
    {
      status: "in_progress",
      label: "In Progress",
      count: stats.in_progress || 0,
      color: "bg-blue-500",
    },
    {
      status: "done",
      label: "Completed",
      count: stats.done || 0,
      color: "bg-green-500",
    },
  ];

  return (
    <div className="space-y-4">
      {statusData.map(({ status, label, count, color }) => {
        const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

        return (
          <div key={status} className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700">{label}</span>
              <span className="text-sm text-gray-600">
                {count} ({percentage}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${color} transition-all duration-300`}
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProjectProgressChart({ projectStatistics }) {
  if (!projectStatistics || projectStatistics.length === 0) {
    return (
      <div className="text-center py-8">
        <FaProjectDiagram className="text-4xl text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No project data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {projectStatistics.map((project, index) => (
        <div
          key={project.projectId || index}
          className="border border-gray-200 rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-900">{project.projectName}</h4>
            <span className="text-sm font-medium text-gray-600">
              {project.completionRate}% complete
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
            <div
              className={`h-3 rounded-full transition-all duration-300 ${
                project.completionRate >= 80
                  ? "bg-green-500"
                  : project.completionRate >= 50
                  ? "bg-blue-500"
                  : project.completionRate >= 25
                  ? "bg-yellow-500"
                  : "bg-red-500"
              }`}
              style={{ width: `${project.completionRate}%` }}
            ></div>
          </div>

          <div className="flex justify-between text-sm text-gray-600">
            <span>{project.completedTasks} completed</span>
            <span>{project.totalTasks} total tasks</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function RecentCompletedTasks({ tasks }) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="text-center py-8">
        <FaCheckCircle className="text-4xl text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No completed tasks yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map((task, index) => (
        <div
          key={task._id || index}
          className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50"
        >
          <div className="flex-shrink-0 mt-1">
            <FaCheckCircle className="text-green-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-gray-900 truncate">
              {task.title}
            </h4>
            <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
              {task.assignedTo && (
                <div className="flex items-center space-x-1">
                  <FaUser />
                  <span>{task.assignedTo.name}</span>
                </div>
              )}
              <div className="flex items-center space-x-1">
                <FaClock />
                <span>
                  Completed:{" "}
                  {task.completedAt
                    ? new Date(task.completedAt).toLocaleDateString()
                    : "Recently"}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SummaryStats({ taskStatistics }) {
  const stats = taskStatistics || {};
  const total = Object.values(stats).reduce((sum, count) => sum + count, 0);
  const completed = stats.done || 0;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <>
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">Total Tasks</span>
        <span className="text-lg font-semibold text-gray-900">{total}</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">Completed</span>
        <span className="text-lg font-semibold text-green-600">
          {completed}
        </span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">In Progress</span>
        <span className="text-lg font-semibold text-blue-600">
          {stats.in_progress || 0}
        </span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">Pending</span>
        <span className="text-lg font-semibold text-gray-600">
          {stats.todo || 0}
        </span>
      </div>
      <div className="pt-3 border-t border-gray-200">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700">
            Completion Rate
          </span>
          <span
            className={`text-lg font-bold ${
              completionRate >= 80
                ? "text-green-600"
                : completionRate >= 50
                ? "text-blue-600"
                : completionRate >= 25
                ? "text-yellow-600"
                : "text-red-600"
            }`}
          >
            {completionRate}%
          </span>
        </div>
      </div>
    </>
  );
}
