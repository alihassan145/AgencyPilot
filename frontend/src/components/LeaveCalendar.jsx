import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeaveCalendar = () => {
  const { hasPerm } = usePermissions();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [leaveData, setLeaveData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("month"); // month, week

  useEffect(() => {
    fetchLeaveCalendarData();
  }, [currentDate, viewMode]);

  const fetchLeaveCalendarData = async () => {
    try {
      setLoading(true);
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();

      const response = await fetch(
        `/api/leaves/calendar?month=${month}&year=${year}`,
        {
          credentials: "include",
        }
      );

      if (response.ok) {
        const data = await response.json();
        setLeaveData(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching leave calendar data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const getLeaveForDate = (date) => {
    if (!date) return [];

    return leaveData.filter((leave) => {
      const leaveStart = new Date(leave.start);
      const leaveEnd = new Date(leave.end);
      const checkDate = new Date(date);

      // Reset time to compare dates only
      leaveStart.setHours(0, 0, 0, 0);
      leaveEnd.setHours(23, 59, 59, 999);
      checkDate.setHours(12, 0, 0, 0);

      return checkDate >= leaveStart && checkDate <= leaveEnd;
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800 border-green-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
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

  const formatMonthYear = (date) => {
    return date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  const isToday = (date) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  if (!hasPerm("leaves-view")) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-center">
          You don't have permission to view the leave calendar.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Leave Calendar
            </h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => navigateMonth(-1)}
                className="p-1 rounded hover:bg-gray-100"
              >
                <svg
                  className="w-5 h-5 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <h3 className="text-lg font-medium text-gray-900 min-w-[200px] text-center">
                {formatMonthYear(currentDate)}
              </h3>
              <button
                onClick={() => navigateMonth(1)}
                className="p-1 rounded hover:bg-gray-100"
              >
                <svg
                  className="w-5 h-5 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={goToToday}
              className="px-3 py-1 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              Today
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading calendar...</p>
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {/* Week day headers */}
            {weekDays.map((day) => (
              <div
                key={day}
                className="p-2 text-center text-sm font-medium text-gray-500"
              >
                {day}
              </div>
            ))}

            {/* Calendar days */}
            {days.map((day, index) => {
              const dayLeaves = day ? getLeaveForDate(day) : [];

              return (
                <div
                  key={index}
                  className={`min-h-[100px] p-1 border border-gray-100 ${
                    day ? "bg-white" : "bg-gray-50"
                  } ${isToday(day) ? "bg-blue-50 border-blue-200" : ""}`}
                >
                  {day && (
                    <>
                      <div
                        className={`text-sm font-medium mb-1 ${
                          isToday(day) ? "text-blue-600" : "text-gray-900"
                        }`}
                      >
                        {day.getDate()}
                      </div>

                      <div className="space-y-1">
                        {dayLeaves.slice(0, 3).map((leave, leaveIndex) => (
                          <div
                            key={leaveIndex}
                            className={`text-xs px-1 py-0.5 rounded border truncate ${getStatusColor(
                              leave.status
                            )}`}
                            title={`${leave.employee} - ${leave.leaveType} (${leave.status})`}
                          >
                            {leave.employee}
                          </div>
                        ))}

                        {dayLeaves.length > 3 && (
                          <div className="text-xs text-gray-500 px-1">
                            +{dayLeaves.length - 3} more
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="px-6 py-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">Status:</span>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 bg-green-100 border border-green-200 rounded"></div>
                <span className="text-xs text-gray-600">Approved</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 bg-yellow-100 border border-yellow-200 rounded"></div>
                <span className="text-xs text-gray-600">Pending</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 bg-red-100 border border-red-200 rounded"></div>
                <span className="text-xs text-gray-600">Rejected</span>
              </div>
            </div>
          </div>

          <div className="text-sm text-gray-500">
            {leaveData.length} leave{leaveData.length !== 1 ? "s" : ""} this
            month
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaveCalendar;
