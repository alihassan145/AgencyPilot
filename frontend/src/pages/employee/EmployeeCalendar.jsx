import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasks, updateTask } from "../../store/tasksSlice";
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

export default function EmployeeCalendar() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((s) => s.tasks);
  const { filterData } = useDataFiltering("tasks");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState(() => {
    // Persist view state in localStorage
    return localStorage.getItem("calendar-view") || "grid";
  });
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskDetails, setShowTaskDetails] = useState(false);

  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch]);

  // Persist view state
  useEffect(() => {
    localStorage.setItem("calendar-view", view);
  }, [view]);

  // Apply role-based filtering to tasks
  const filteredTasks = useMemo(() => {
    return filterData(items);
  }, [items, filterData]);

  const days = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const start = new Date(first);
    start.setDate(start.getDate() - first.getDay());
    const res = [];
    const cur = new Date(start);
    while (cur <= last || cur.getDay() !== 0) {
      res.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return res;
  }, [currentDate]);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    filteredTasks.forEach((t) => {
      const raw = t.dueDate || t.deadline;
      if (!raw) return;
      const d = (
        typeof raw === "string" ? raw : new Date(raw).toISOString()
      ).substring(0, 10);
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(t);
    });
    return map;
  }, [filteredTasks]);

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
  };

  const getTaskStatusColor = (status) => {
    const colors = {
      todo: "bg-blue-500",
      in_progress: "bg-orange-500",
      inprogress: "bg-orange-500",
      completed: "bg-green-500",
      done: "bg-green-500",
    };
    return colors[status] || colors.todo;
  };

  const getTaskStatusIcon = (status) => {
    const icons = {
      todo: <FaClock className="text-blue-500" />,
      in_progress: <FaSpinner className="text-orange-500" />,
      inprogress: <FaSpinner className="text-orange-500" />,
      completed: <FaCheckCircle className="text-green-500" />,
      done: <FaCheckCircle className="text-green-500" />,
    };
    return icons[status] || icons.todo;
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setShowTaskDetails(true);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FaCalendarAlt className="text-2xl text-blue-500" />
          <h2 className="text-2xl font-bold text-gray-900">My Calendar</h2>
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
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 font-medium"
            >
              Today
            </button>
            <button
              onClick={goToNextMonth}
              className="p-2 rounded-md hover:bg-gray-100 text-gray-600"
            >
              <FaChevronRight />
            </button>
          </div>

          {/* Add Task Button */}
          <button
            onClick={() => setShowAddTaskModal(true)}
            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 font-medium flex items-center space-x-2"
          >
            <FaPlus />
            <span>Add Task</span>
          </button>
        </div>
      </div>
      {/* Calendar Content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {view === "grid" ? (
          <GridView
            currentDate={currentDate}
            days={days}
            tasksByDate={tasksByDate}
            onTaskClick={handleTaskClick}
            getTaskStatusColor={getTaskStatusColor}
          />
        ) : (
          <ListView
            tasks={filteredTasks}
            onTaskClick={handleTaskClick}
            getTaskStatusIcon={getTaskStatusIcon}
          />
        )}
      </div>

      {/* Add Task Modal */}
      {showAddTaskModal && (
        <AddTaskModal
          onClose={() => setShowAddTaskModal(false)}
          onSave={() => {
            setShowAddTaskModal(false);
            dispatch(fetchTasks());
          }}
        />
      )}

      {/* Task Details Modal */}
      {showTaskDetails && selectedTask && (
        <TaskDetailsModal
          task={selectedTask}
          onClose={() => {
            setShowTaskDetails(false);
            setSelectedTask(null);
          }}
        />
      )}
    </div>
  );
}

// Grid View Component
function GridView({
  currentDate,
  days,
  tasksByDate,
  onTaskClick,
  getTaskStatusColor,
}) {
  const monthName = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      {/* Calendar Header */}
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-xl font-semibold text-gray-900">{monthName}</h3>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        <div className="grid grid-cols-7 gap-1">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="p-2 text-center text-sm font-medium text-gray-500"
            >
              {d}
            </div>
          ))}
          {days.map((d, i) => {
            const key = d.toISOString().substring(0, 10);
            const list = tasksByDate.get(key) || [];
            const sameMonth = d.getMonth() === currentDate.getMonth();
            const isToday = d.toDateString() === new Date().toDateString();

            return (
              <div
                key={i}
                className={`min-h-[120px] p-2 border border-gray-200 ${
                  sameMonth ? "bg-white" : "bg-gray-50"
                } ${!sameMonth ? "text-gray-400" : ""} ${
                  isToday ? "ring-2 ring-blue-500 bg-blue-50" : ""
                }`}
              >
                <div
                  className={`text-sm font-medium mb-1 ${
                    isToday ? "text-blue-600" : ""
                  }`}
                >
                  {d.getDate()}
                </div>
                <div className="space-y-1">
                  {list.slice(0, 3).map((t) => (
                    <div
                      key={t._id}
                      onClick={() => onTaskClick(t)}
                      className={`p-1 rounded text-xs truncate cursor-pointer hover:opacity-80 transition-opacity flex items-center space-x-1 ${getTaskStatusColor(
                        t.status
                      )} text-white`}
                    >
                      <span className="truncate">{t.title}</span>
                    </div>
                  ))}
                  {list.length > 3 && (
                    <div className="text-xs text-gray-500 text-center">
                      +{list.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

// List View Component
function ListView({ tasks, onTaskClick, getTaskStatusIcon }) {
  const sortedTasks = [...tasks]
    .filter((t) => t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  return (
    <>
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-xl font-semibold text-gray-900">Upcoming Tasks</h3>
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
              You don't have any tasks with due dates.
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => (
            <div
              key={task._id}
              onClick={() => onTaskClick(task)}
              className="p-6 hover:bg-gray-50 cursor-pointer"
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 mt-1">
                  {getTaskStatusIcon(task.status)}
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

// Add Task Modal Component
function AddTaskModal({ onClose, onSave }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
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

// Task Details Modal Component
function TaskDetailsModal({ task, onClose }) {
  const dispatch = useDispatch();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: task.title || "",
    description: task.description || "",
    dueDate: task.dueDate ? task.dueDate.substring(0, 10) : "",
    priority: task.priority || "medium",
    status: task.status || "todo",
  });

  const handleSave = async () => {
    try {
      await dispatch(updateTask({ id: task._id, updates: editForm }));
      setIsEditing(false);
      onClose();
    } catch (error) {
      console.error("Error updating task:", error);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await dispatch(
        updateTask({ id: task._id, updates: { status: newStatus } })
      );
      onClose();
    } catch (error) {
      console.error("Error updating task status:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {isEditing ? "Edit Task" : "Task Details"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          {isEditing ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({ ...editForm, status: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm({ ...editForm, priority: e.target.value })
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
                  Due Date
                </label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <p className="text-gray-900">{task.title}</p>
              </div>

              {task.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <p className="text-gray-900">{task.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <div className="flex items-center space-x-2">
                    <span className="capitalize text-gray-900">
                      {task.status?.replace("_", " ")}
                    </span>
                    {/* Quick status change buttons */}
                    <div className="flex space-x-1">
                      {task.status !== "todo" && (
                        <button
                          onClick={() => handleStatusChange("todo")}
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          To Do
                        </button>
                      )}
                      {task.status !== "in_progress" && (
                        <button
                          onClick={() => handleStatusChange("in_progress")}
                          className="px-2 py-1 text-xs bg-orange-100 text-orange-700 rounded hover:bg-orange-200"
                        >
                          In Progress
                        </button>
                      )}
                      {task.status !== "completed" && (
                        <button
                          onClick={() => handleStatusChange("completed")}
                          className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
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
              </div>

              {task.dueDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <p className="text-gray-900">
                    {new Date(task.dueDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              )}

              {task.client && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Client
                  </label>
                  <p className="text-gray-900">
                    {task.client.companyName || task.client}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end space-x-3 pt-6">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
              >
                Save Changes
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
              >
                Edit Task
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
