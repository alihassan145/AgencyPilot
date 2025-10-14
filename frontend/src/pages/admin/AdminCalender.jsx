import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasks, updateTask } from "../../store/tasksSlice";
import api from "../../api/client";
import { usePermissions } from "../../hooks/usePermissions";
import { useDataFiltering } from "../../utils/dataFiltering";
import {
  FaCalendarAlt,
  FaPlus,
  FaChevronLeft,
  FaChevronRight,
  FaTh,
  FaList,
  FaClock,
  FaCheckCircle,
  FaSpinner,
} from "react-icons/fa";

const PRIORITY_COLOR = {
  high: "bg-red-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
};

const STATUS_COLOR = {
  todo: "bg-blue-500",
  in_progress: "bg-orange-500",
  inprogress: "bg-orange-500",
  completed: "bg-green-500",
  done: "bg-green-500",
};

export default function AdminCalendar() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((s) => s.tasks);
  const { filterData } = useDataFiltering("tasks");
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);

  // Get permissions for calendar operations using generic hasPerm function
  const { hasPerm } = usePermissions();
  const canViewCalendar = hasPerm("calendar-view");
  const canAddEvents = hasPerm("calendar-add");
  const canEditEvents = hasPerm("calendar-edit");
  const canDeleteEvents = hasPerm("calendar-delete");
  const canExportCalendar = hasPerm("calendar-export");

  // Apply role-based filtering to tasks
  const filteredTasks = useMemo(() => {
    return filterData(items);
  }, [items, filterData]);

  const today = new Date();
  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [view, setView] = useState(() => {
    // Persist view state in localStorage
    return localStorage.getItem("admin-calendar-view") || "grid";
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedClient, setSelectedClient] = useState("all");
  const [selectedEmployee, setSelectedEmployee] = useState("all");
  const [fromDate, setFromDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .substring(0, 10)
  );
  const [toDate, setToDate] = useState(
    new Date(today.getFullYear(), today.getMonth() + 1, 0)
      .toISOString()
      .substring(0, 10)
  );
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskPopup, setShowTaskPopup] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);

  // Persist view state
  useEffect(() => {
    localStorage.setItem("admin-calendar-view", view);
  }, [view]);

  useEffect(() => {
    if (!canViewCalendar) return;
    (async () => {
      try {
        const [clientsRes, usersRes] = await Promise.all([
          api.get("/clients"),
          api.get("/users"), // admin
        ]);
        // Normalize API responses that may wrap arrays under keys
        const normalizedClients = Array.isArray(clientsRes.data)
          ? clientsRes.data
          : clientsRes.data?.clients || [];
        const normalizedUsers = Array.isArray(usersRes.data)
          ? usersRes.data
          : usersRes.data?.users || [];
        setClients(normalizedClients);
        setUsers(normalizedUsers);
      } catch {}
    })();
  }, [canViewCalendar]);

  useEffect(() => {
    if (!canViewCalendar) return;
    const params = {
      from: fromDate,
      to: toDate,
    };
    if (selectedClient !== "all") params.client = selectedClient;
    if (selectedEmployee !== "all") params.employee = selectedEmployee;
    dispatch(fetchTasks(params));
  }, [
    dispatch,
    fromDate,
    toDate,
    selectedClient,
    selectedEmployee,
    canViewCalendar,
  ]);

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days = [];
    const current = new Date(startDate);

    while (current <= lastDay || current.getDay() !== 0) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  // Normalize various date shapes (Date object, ISO string, plain string)
  const toDateString10 = (value) => {
    if (!value) return null;
    try {
      if (typeof value === "string") {
        // If it's an ISO string, split on 'T'; otherwise slice first 10 chars
        return (value.includes("T") ? value.split("T")[0] : value.substring(0, 10));
      }
      const d = new Date(value);
      if (isNaN(d.getTime())) return null;
      return d.toISOString().split("T")[0];
    } catch {
      return null;
    }
  };

  const getTasksForDate = (date) => {
    const dateString = date.toISOString().split("T")[0];
    return filteredTasks.filter((task) => {
      const taskDate = toDateString10(task.dueDate);
      return taskDate && taskDate === dateString;
    });
  };

  const isCurrentMonth = (date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  const isSelectedDate = (date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
  };

  const getMonthName = (date) => {
    return date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  const goToPreviousMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };

  const goToNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const days = getDaysInMonth(currentDate);

  // Gate UI after all hooks to keep Hooks order consistent
  if (!canViewCalendar) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view the calendar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FaCalendarAlt className="text-3xl text-blue-500" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Task Calendar</h1>
            <p className="text-gray-600">View and manage tasks by date</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* View Toggle */}
          <div className="flex rounded-lg border border-gray-300 overflow-hidden">
            <button
              onClick={() => setView("grid")}
              className={`px-3 py-2 text-sm flex items-center space-x-2 ${
                view === "grid"
                  ? "bg-blue-500 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <FaTh />
              <span>Grid View</span>
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-3 py-2 text-sm flex items-center space-x-2 ${
                view === "list"
                  ? "bg-blue-500 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <FaList />
              <span>List View</span>
            </button>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={goToPreviousMonth}
              className="p-2 rounded-md hover:bg-gray-100 text-gray-600"
            >
              <FaChevronLeft />
            </button>
            <button
              onClick={goToToday}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 font-medium flex items-center space-x-2"
            >
              <FaCalendarAlt />
              <span>Today</span>
            </button>
            <button
              onClick={goToNextMonth}
              className="p-2 rounded-md hover:bg-gray-100 text-gray-600"
            >
              <FaChevronRight />
            </button>
          </div>

          {/* Add Task Button */}
          {canAddEvents && (
            <button
              onClick={() => setShowAddTaskModal(true)}
              className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 font-medium flex items-center space-x-2"
            >
              <FaPlus />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Client
            </label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Clients</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Employee
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Employees</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-2.5">📅</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-2.5">📅</span>
            </div>
          </div>
          <div>
            <button className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md font-medium transition-colors flex items-center justify-center space-x-2">
              <span>✕</span>
              <span>Clear Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Section */}
      <div className="bg-white rounded-lg shadow p-6">
        {view === "grid" ? (
          <AdminGridView
            currentDate={currentDate}
            days={days}
            getTasksForDate={getTasksForDate}
            isCurrentMonth={isCurrentMonth}
            isSelectedDate={isSelectedDate}
            setSelectedDate={setSelectedDate}
            setSelectedTask={setSelectedTask}
            setShowTaskPopup={setShowTaskPopup}
            getMonthName={getMonthName}
          />
        ) : (
          <AdminListView
            tasks={filteredTasks}
            setSelectedTask={setSelectedTask}
            setShowTaskPopup={setShowTaskPopup}
          />
        )}
      </div>

      {/* Add Task Modal */}
      {showAddTaskModal && (
        <AdminAddTaskModal
          onClose={() => setShowAddTaskModal(false)}
          onSave={() => {
            setShowAddTaskModal(false);
            dispatch(fetchTasks());
          }}
          clients={clients}
          users={users}
        />
      )}

      {/* Task Details Popup */}
      {showTaskPopup && selectedTask && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Task Details
                </h3>
                <button
                  onClick={() => {
                    setShowTaskPopup(false);
                    setSelectedTask(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <p className="text-gray-900">{selectedTask.title}</p>
                </div>

                {selectedTask.description && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <p className="text-gray-900">{selectedTask.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority
                    </label>
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 ${
                          PRIORITY_COLOR[selectedTask.priority] || "bg-gray-400"
                        } rounded-full`}
                      ></div>
                      <span className="capitalize text-gray-900">
                        {selectedTask.priority}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <span className="capitalize text-gray-900">
                      {selectedTask.status?.replace("_", " ")}
                    </span>
                  </div>
                </div>

                {selectedTask.dueDate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Due Date
                    </label>
                    <p className="text-gray-900">
                      {new Date(selectedTask.dueDate).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }
                      )}
                    </p>
                  </div>
                )}

                {selectedTask.assignedTo && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Assigned To
                    </label>
                    <p className="text-gray-900">
                      {selectedTask.assignedTo.name || selectedTask.assignedTo}
                    </p>
                  </div>
                )}

                {selectedTask.client && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Client
                    </label>
                    <p className="text-gray-900">
                      {selectedTask.client.companyName || selectedTask.client}
                    </p>
                  </div>
                )}

                {selectedTask.completedAt && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Completed At
                    </label>
                    <p className="text-gray-900">
                      {new Date(selectedTask.completedAt).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => {
                    setShowTaskPopup(false);
                    setSelectedTask(null);
                  }}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Admin Grid View Component
function AdminGridView({
  currentDate,
  days,
  getTasksForDate,
  isCurrentMonth,
  isSelectedDate,
  setSelectedDate,
  setSelectedTask,
  setShowTaskPopup,
  getMonthName,
}) {
  return (
    <>
      {/* Calendar Navigation */}
      <div className="flex items-center justify-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          {getMonthName(currentDate)}
        </h2>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Day Headers */}
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            className="p-2 text-center text-sm font-medium text-gray-500"
          >
            {day}
          </div>
        ))}

        {/* Calendar Days */}
        {days.map((date, index) => {
          const tasks = getTasksForDate(date);
          const isCurrentMonthDay = isCurrentMonth(date);
          const isSelected = isSelectedDate(date);
          const isToday = date.toDateString() === new Date().toDateString();

          return (
            <div
              key={index}
              onClick={() => setSelectedDate(date)}
              className={`min-h-[120px] p-2 border border-gray-200 cursor-pointer transition-colors ${
                isCurrentMonthDay ? "bg-white" : "bg-gray-50"
              } ${isSelected ? "ring-2 ring-blue-500" : ""} ${
                !isCurrentMonthDay ? "text-gray-400" : "text-gray-900"
              } ${isToday ? "bg-blue-50 ring-2 ring-blue-300" : ""}`}
            >
              <div
                className={`text-sm font-medium mb-1 ${
                  isToday ? "text-blue-600" : ""
                }`}
              >
                {date.getDate()}
              </div>
              <div className="space-y-1">
                {tasks.slice(0, 3).map((task) => (
                  <div
                    key={task._id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTask(task);
                      setShowTaskPopup(true);
                    }}
                    className={`p-1 rounded text-xs flex items-center space-x-1 cursor-pointer hover:opacity-80 transition-opacity ${
                      STATUS_COLOR[task.status] || "bg-gray-400"
                    } text-white`}
                  >
                    <div
                      className={`w-2 h-2 ${
                        PRIORITY_COLOR[task.priority] || "bg-white"
                      } rounded-full`}
                    ></div>
                    <span className="truncate">{task.title}</span>
                  </div>
                ))}
                {tasks.length > 3 && (
                  <div className="text-xs text-gray-500 text-center">
                    +{tasks.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// Admin List View Component
function AdminListView({ tasks, setSelectedTask, setShowTaskPopup }) {
  const sortedTasks = [...tasks]
    .filter((t) => t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const getStatusIcon = (status) => {
    const icons = {
      todo: <FaClock className="text-blue-500" />,
      in_progress: <FaSpinner className="text-orange-500" />,
      inprogress: <FaSpinner className="text-orange-500" />,
      completed: <FaCheckCircle className="text-green-500" />,
      done: <FaCheckCircle className="text-green-500" />,
    };
    return icons[status] || icons.todo;
  };

  return (
    <>
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900">
          All Scheduled Tasks
        </h3>
        <p className="text-gray-600 mt-1">
          {sortedTasks.length} tasks with due dates
        </p>
      </div>

      <div className="divide-y divide-gray-200">
        {sortedTasks.length === 0 ? (
          <div className="p-12 text-center">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No scheduled tasks
            </h3>
            <p className="text-gray-600">
              No tasks have been scheduled with due dates.
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => (
            <div
              key={task._id}
              onClick={() => {
                setSelectedTask(task);
                setShowTaskPopup(true);
              }}
              className="p-6 hover:bg-gray-50 cursor-pointer"
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 mt-1">
                  {getStatusIcon(task.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-lg font-medium text-gray-900">
                      {task.title}
                    </h4>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        task.priority === "high"
                          ? "bg-red-100 text-red-700"
                          : task.priority === "medium"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {task.priority?.toUpperCase()}
                    </span>
                  </div>
                  {task.description && (
                    <p className="text-gray-600 mb-3">{task.description}</p>
                  )}
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <FaCalendarAlt />
                      <span>
                        Due: {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    </div>
                    {task.assignedTo && (
                      <span>
                        Assigned: {task.assignedTo.name || task.assignedTo}
                      </span>
                    )}
                    {task.client && (
                      <span>
                        Client: {task.client.companyName || task.client}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

// Admin Add Task Modal Component
function AdminAddTaskModal({ onClose, onSave, clients, users }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
    assignedTo: "",
    client: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Here you would typically make an API call to create the task
      // For now, we'll just call onSave
      onSave();
    } catch (error) {
      console.error("Error creating task:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-md p-6 rounded-xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Add New Task</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData({ ...formData, dueDate: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Assign To
            </label>
            <select
              value={formData.assignedTo}
              onChange={(e) =>
                setFormData({ ...formData, assignedTo: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Employee</option>
              {users.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Client
            </label>
            <select
              value={formData.client}
              onChange={(e) =>
                setFormData({ ...formData, client: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Client</option>
              {clients.map((client) => (
                <option key={client._id} value={client._id}>
                  {client.companyName}
                </option>
              ))}
            </select>
          </div>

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
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
