import { useState, useEffect } from "react";
import {
  FaTasks,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaProjectDiagram,
  FaChartLine,
  FaCalendarAlt,
  FaBell,
  FaPlus,
  FaEye,
  FaSpinner,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/client";

export default function ClientDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get("/client/dashboard");
      const data = res?.data;
      // Guard against non-JSON (e.g., HTML error pages)
      if (!data || typeof data !== "object") {
        throw new Error(
          "Unexpected response format from server. Please try again."
        );
      }
      setDashboardData(data);
      setError(null);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to load dashboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <FaSpinner className="animate-spin text-4xl text-purple-500 mx-auto mb-4" />
            <p className="text-gray-600">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
        <div className="bg-white border border-gray-200 rounded-xl shadow p-8 text-center">
          <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">Failed to load dashboard: {error}</p>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { statistics, recentTasks, projects, recentNotifications } =
    dashboardData || {};

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      <div className="space-y-6 sm:space-y-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name || "Client"}!
          </h1>
          <p className="text-gray-600 mt-2">
            Here's an overview of your projects and recent activity.
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Tasks"
            value={statistics?.totalTasks || 0}
            icon={<FaTasks />}
            color="blue"
            description="All project tasks"
          />
          <StatCard
            title="Completed"
            value={statistics?.completedTasks || 0}
            icon={<FaCheckCircle />}
            color="green"
            description="Finished tasks"
          />
          <StatCard
            title="In Progress"
            value={statistics?.inProgressTasks || 0}
            icon={<FaClock />}
            color="yellow"
            description="Active tasks"
          />
          <StatCard
            title="Pending Approval"
            value={statistics?.pendingApproval || 0}
            icon={<FaExclamationTriangle />}
            color="red"
            description="Awaiting approval"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Projects Overview */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                    <FaProjectDiagram className="mr-2 text-purple-500" />
                    Your Projects
                  </h2>
                  <span className="text-sm text-gray-500">
                    {projects?.length || 0} active projects
                  </span>
                </div>
              </div>
              <div className="p-6">
                {projects && projects.length > 0 ? (
                  <div className="space-y-4">
                    {projects.map((project, index) => (
                      <ProjectCard
                        key={project.projectId || index}
                        project={project}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FaProjectDiagram className="mx-auto text-4xl text-gray-300 mb-4" />
                    <p className="text-gray-500">No projects assigned yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Activity Sidebar */}
          <div className="space-y-6">
            {/* Recent Tasks */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900 flex items-center">
                  <FaTasks className="mr-2 text-blue-500" />
                  Recent Tasks
                </h3>
              </div>
              <div className="p-4">
                {recentTasks && recentTasks.length > 0 ? (
                  <div className="space-y-3">
                    {recentTasks.slice(0, 5).map((task) => (
                      <TaskItem key={task._id} task={task} />
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No recent tasks</p>
                )}
              </div>
            </div>

            {/* Recent Notifications */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900 flex items-center">
                  <FaBell className="mr-2 text-purple-500" />
                  Recent Updates
                </h3>
              </div>
              <div className="p-4">
                {recentNotifications && recentNotifications.length > 0 ? (
                  <div className="space-y-3">
                    {recentNotifications
                      .slice(0, 3)
                      .map((notification, index) => (
                        <NotificationItem
                          key={notification.id || index}
                          notification={notification}
                        />
                      ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No recent updates</p>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Quick Actions</h3>
              </div>
              <div className="p-4 space-y-2">
                <QuickActionButton
                  icon={<FaPlus />}
                  label="Request New Task"
                  description="Submit a task request"
                  onClick={() => (window.location.href = "#tasks")}
                />
                <QuickActionButton
                  icon={<FaChartLine />}
                  label="View Reports"
                  description="Check project progress"
                  onClick={() => (window.location.href = "#reports")}
                />
                <QuickActionButton
                  icon={<FaCalendarAlt />}
                  label="View Calendar"
                  description="See upcoming deadlines"
                  onClick={() => (window.location.href = "#calendar")}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, description }) {
  const colorClasses = {
    blue: "bg-blue-500 text-blue-500 bg-blue-50",
    green: "bg-green-500 text-green-500 bg-green-50",
    yellow: "bg-yellow-500 text-yellow-500 bg-yellow-50",
    red: "bg-red-500 text-red-500 bg-red-50",
    purple: "bg-purple-500 text-purple-500 bg-purple-50",
  };

  const [bgColor, textColor, lightBg] =
    colorClasses[color]?.split(" ") || colorClasses.blue.split(" ");

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${lightBg}`}>
          <div className={`text-xl ${textColor}`}>{icon}</div>
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ project }) {
  const progressColor =
    project.progress >= 80
      ? "green"
      : project.progress >= 50
      ? "blue"
      : project.progress >= 25
      ? "yellow"
      : "red";

  const progressColorClass = {
    green: "bg-green-500",
    blue: "bg-blue-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
  }[progressColor];

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-medium text-gray-900">{project.projectName}</h4>
          <p className="text-sm text-gray-500">ID: {project.projectId}</p>
        </div>
        <span className="text-sm font-medium text-gray-600">
          {project.progress}% complete
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
        <div
          className={`h-2 rounded-full ${progressColorClass} transition-all duration-300`}
          style={{ width: `${project.progress}%` }}
        ></div>
      </div>

      <div className="flex justify-between text-sm text-gray-600">
        <span>
          {project.completedTasks} / {project.totalTasks} tasks
        </span>
        <button className="text-purple-600 hover:text-purple-700 flex items-center">
          <FaEye className="mr-1" />
          View Details
        </button>
      </div>
    </div>
  );
}

function TaskItem({ task }) {
  const statusColors = {
    todo: "bg-gray-100 text-gray-700",
    in_progress: "bg-blue-100 text-blue-700",
    done: "bg-green-100 text-green-700",
  };

  const statusIcons = {
    todo: <FaClock />,
    in_progress: <FaSpinner className="animate-spin" />,
    done: <FaCheckCircle />,
  };

  return (
    <div className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-50">
      <div className="flex-shrink-0 mt-1">
        <div
          className={`p-1 rounded ${
            statusColors[task.status] || statusColors.todo
          }`}
        >
          {statusIcons[task.status] || statusIcons.todo}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {task.title}
        </p>
        <p className="text-xs text-gray-500">
          {task.dueDate
            ? new Date(task.dueDate).toLocaleDateString()
            : "No due date"}
        </p>
      </div>
    </div>
  );
}

function NotificationItem({ notification }) {
  return (
    <div className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-50">
      <div className="flex-shrink-0 mt-1">
        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {notification.title || "Project Update"}
        </p>
        <p className="text-xs text-gray-500 truncate">
          {notification.message || "No message"}
        </p>
        <p className="text-xs text-gray-400">
          {notification.createdAt
            ? new Date(notification.createdAt).toLocaleDateString()
            : "Recent"}
        </p>
      </div>
    </div>
  );
}

function QuickActionButton({ icon, label, description, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 transition-colors text-left"
    >
      <div className="flex-shrink-0 text-purple-500">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
    </button>
  );
}
