import { useState, useEffect } from "react";
import {
  FaCalendarAlt,
  FaChevronLeft,
  FaChevronRight,
  FaTasks,
  FaProjectDiagram,
  FaFilter,
  FaSpinner,
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock,
} from "react-icons/fa";

export default function ClientCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month"); // month, week, list
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProject, setSelectedProject] = useState("");
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    fetchEvents();
    fetchProjects();
  }, [currentDate, selectedProject]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const startOfMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1
      );
      const endOfMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        0
      );

      const queryParams = new URLSearchParams({
        start: startOfMonth.toISOString(),
        end: endOfMonth.toISOString(),
      });

      if (selectedProject) {
        queryParams.append("projectId", selectedProject);
      }

      const response = await fetch(`/api/client/calendar?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch calendar events");
      }

      const data = await response.json();
      setEvents(data);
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

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getEventsForDate = (date) => {
    return events.filter((event) => {
      const eventDate = new Date(event.start);
      return eventDate.toDateString() === date.toDateString();
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      todo: "bg-gray-500",
      in_progress: "bg-blue-500",
      done: "bg-green-500",
    };
    return colors[status] || colors.todo;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: "border-green-400",
      medium: "border-yellow-400",
      high: "border-red-400",
    };
    return colors[priority] || colors.medium;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-purple-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading your calendar...</p>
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
              <FaCalendarAlt className="mr-3 text-purple-500" />
              Project Calendar
            </h1>
            <p className="text-gray-600 mt-2">
              View your project deadlines and task schedules
            </p>
          </div>

          <div className="flex items-center space-x-4">
            {/* Project Filter */}
            {projects.length > 0 && (
              <div className="flex items-center space-x-2">
                <FaFilter className="text-gray-400" />
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">All Projects</option>
                  {projects.map((project) => (
                    <option key={project.projectId} value={project.projectId}>
                      {project.projectName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* View Toggle */}
            <div className="flex rounded-lg border border-gray-300 overflow-hidden">
              <button
                onClick={() => setView("month")}
                className={`px-3 py-2 text-sm ${
                  view === "month"
                    ? "bg-purple-500 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setView("list")}
                className={`px-3 py-2 text-sm ${
                  view === "list"
                    ? "bg-purple-500 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                List
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
            <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">
              Failed to load calendar: {error}
            </p>
            <button
              onClick={fetchEvents}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {view === "month" ? (
              <MonthView
                currentDate={currentDate}
                events={events}
                onNavigate={navigateMonth}
                onToday={goToToday}
                getEventsForDate={getEventsForDate}
                getStatusColor={getStatusColor}
                getPriorityColor={getPriorityColor}
              />
            ) : (
              <ListView
                events={events}
                currentDate={currentDate}
                getStatusColor={getStatusColor}
                getPriorityColor={getPriorityColor}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MonthView({
  currentDate,
  events,
  onNavigate,
  onToday,
  getEventsForDate,
  getStatusColor,
  getPriorityColor,
}) {
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const firstDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  );
  const lastDayOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  );
  const startDate = new Date(firstDayOfMonth);
  startDate.setDate(startDate.getDate() - firstDayOfMonth.getDay());

  const days = [];
  const currentDateObj = new Date(startDate);

  for (let i = 0; i < 42; i++) {
    days.push(new Date(currentDateObj));
    currentDateObj.setDate(currentDateObj.getDate() + 1);
  }

  return (
    <>
      {/* Calendar Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onNavigate(-1)}
                className="p-2 rounded-md hover:bg-gray-100"
              >
                <FaChevronLeft className="text-gray-600" />
              </button>
              <button
                onClick={() => onNavigate(1)}
                className="p-2 rounded-md hover:bg-gray-100"
              >
                <FaChevronRight className="text-gray-600" />
              </button>
            </div>
          </div>

          <button
            onClick={onToday}
            className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 text-sm"
          >
            Today
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-px mb-2">
          {daysOfWeek.map((day) => (
            <div
              key={day}
              className="p-2 text-center text-sm font-medium text-gray-500"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
          {days.map((day, index) => {
            const dayEvents = getEventsForDate(day);
            const isCurrentMonth = day.getMonth() === currentDate.getMonth();
            const isToday = day.toDateString() === new Date().toDateString();

            return (
              <div
                key={index}
                className={`bg-white p-2 min-h-[120px] ${
                  !isCurrentMonth ? "text-gray-400 bg-gray-50" : ""
                } ${isToday ? "bg-purple-50 border-2 border-purple-200" : ""}`}
              >
                <div
                  className={`text-sm font-medium mb-1 ${
                    isToday ? "text-purple-600" : "text-gray-900"
                  }`}
                >
                  {day.getDate()}
                </div>

                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((event, eventIndex) => (
                    <div
                      key={eventIndex}
                      className={`text-xs p-1 rounded border-l-2 ${getPriorityColor(
                        event.priority
                      )} bg-gray-50 truncate`}
                      title={`${event.title} - ${event.status}`}
                    >
                      <div className="flex items-center space-x-1">
                        <div
                          className={`w-2 h-2 rounded-full ${getStatusColor(
                            event.status
                          )}`}
                        ></div>
                        <span className="truncate">{event.title}</span>
                      </div>
                    </div>
                  ))}

                  {dayEvents.length > 3 && (
                    <div className="text-xs text-gray-500 text-center">
                      +{dayEvents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="p-6 border-t border-gray-200 bg-gray-50">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center space-x-4">
            <span className="font-medium text-gray-700">Status:</span>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-gray-500"></div>
              <span>To Do</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>In Progress</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Done</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="font-medium text-gray-700">Priority:</span>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-1 bg-green-400"></div>
              <span>Low</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-1 bg-yellow-400"></div>
              <span>Medium</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-1 bg-red-400"></div>
              <span>High</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ListView({ events, currentDate, getStatusColor, getPriorityColor }) {
  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.start) - new Date(b.start)
  );

  const getStatusIcon = (status) => {
    const icons = {
      todo: <FaClock className="text-gray-500" />,
      in_progress: <FaSpinner className="text-blue-500" />,
      done: <FaCheckCircle className="text-green-500" />,
    };
    return icons[status] || icons.todo;
  };

  const isOverdue = (dueDate, status) => {
    return status !== "done" && new Date(dueDate) < new Date();
  };

  return (
    <>
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">
          Upcoming Tasks & Deadlines
        </h2>
        <p className="text-gray-600 mt-1">
          {sortedEvents.length} tasks scheduled
        </p>
      </div>

      <div className="divide-y divide-gray-200">
        {sortedEvents.length === 0 ? (
          <div className="p-12 text-center">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No scheduled tasks
            </h3>
            <p className="text-gray-600">
              You don't have any tasks with due dates in the selected time
              period.
            </p>
          </div>
        ) : (
          sortedEvents.map((event, index) => (
            <div
              key={index}
              className={`p-6 hover:bg-gray-50 ${
                isOverdue(event.start, event.status)
                  ? "bg-red-50 border-l-4 border-red-400"
                  : ""
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className="flex-shrink-0 mt-1">
                    {getStatusIcon(event.status)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">
                        {event.title}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          event.priority === "high"
                            ? "bg-red-100 text-red-700"
                            : event.priority === "medium"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {event.priority?.toUpperCase()}
                      </span>
                      {isOverdue(event.start, event.status) && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          OVERDUE
                        </span>
                      )}
                    </div>

                    {event.description && (
                      <p className="text-gray-600 mb-3">{event.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <FaCalendarAlt />
                        <span>
                          Due: {new Date(event.start).toLocaleDateString()}
                        </span>
                      </div>

                      {event.assignedTo && (
                        <div className="flex items-center space-x-1">
                          <span>Assigned to: {event.assignedTo.name}</span>
                        </div>
                      )}

                      {event.projectName && (
                        <div className="flex items-center space-x-1">
                          <FaProjectDiagram />
                          <span>{event.projectName}</span>
                        </div>
                      )}
                    </div>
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
