import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";

const COLORS = {
  todo: "#3B82F6", // Blue
  inprogress: "#F59E0B", // Orange
  completed: "#10B981", // Green
};

const DashboardProgressCharts = ({ stats, recentActivities, loading }) => {
  // Prepare task status data for pie chart
  const taskStatusData = [
    {
      name: "To Do",
      value: stats.taskStatusBreakdown?.todo || 0,
      color: COLORS.todo,
    },
    {
      name: "In Progress",
      value: stats.taskStatusBreakdown?.inprogress || 0,
      color: COLORS.inprogress,
    },
    {
      name: "Completed",
      value: stats.taskStatusBreakdown?.completed || 0,
      color: COLORS.completed,
    },
  ].filter((item) => item.value > 0);

  // Prepare activity data for the last 7 days
  const getActivityData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayName = date.toLocaleDateString("en-US", { weekday: "short" });

      // Count activities for this day
      const dayActivities = recentActivities.filter((activity) => {
        const activityDate = new Date(activity.createdAt);
        return activityDate.toDateString() === date.toDateString();
      });

      last7Days.push({
        name: dayName,
        tasks: dayActivities.filter((a) => a.type === "task").length,
        attendance: dayActivities.filter((a) => a.type === "attendance").length,
        total: dayActivities.length,
      });
    }
    return last7Days;
  };

  const activityData = getActivityData();

  // Performance metrics data
  const performanceData = [
    {
      name: "Task Completion",
      value: stats.taskCompletionRate || 0,
      color: COLORS.completed,
    },
    {
      name: "Attendance Rate",
      value: stats.attendanceRate || 0,
      color: COLORS.inprogress,
    },
    {
      name: "Lead Conversion",
      value: stats.leadConversionRate || 0,
      color: COLORS.todo,
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="animate-pulse bg-gray-200 rounded-lg h-80"
          ></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Status Pie Chart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Task Status Distribution
            </h3>
            <div className="text-sm text-gray-500">
              Total: {stats.totalTasks || 0} tasks
            </div>
          </div>

          {taskStatusData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {taskStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, "Tasks"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <div className="text-4xl mb-2">📊</div>
                <div>No task data available</div>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="flex justify-center space-x-6 mt-4">
            {taskStatusData.map((item) => (
              <div key={item.name} className="flex items-center space-x-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                ></div>
                <span className="text-sm text-gray-600">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Metrics Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Performance Metrics
          </h3>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={performanceData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12 }}
                  interval={0}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                  label={{
                    value: "Percentage (%)",
                    angle: -90,
                    position: "insideLeft",
                  }}
                />
                <Tooltip formatter={(value) => [`${value}%`, "Performance"]} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {performanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Activity Timeline (Last 7 Days)
        </h3>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={activityData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="tasks"
                stroke={COLORS.completed}
                strokeWidth={2}
                name="Task Activities"
              />
              <Line
                type="monotone"
                dataKey="attendance"
                stroke={COLORS.inprogress}
                strokeWidth={2}
                name="Attendance Activities"
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke={COLORS.todo}
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Total Activities"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Stats Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Quick Stats
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {stats.totalEmployees || 0}
            </div>
            <div className="text-sm text-gray-500">Total Employees</div>
          </div>

          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {stats.employeesOnLeave || 0}
            </div>
            <div className="text-sm text-gray-500">On Leave Today</div>
          </div>

          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {stats.activeLeads || 0}
            </div>
            <div className="text-sm text-gray-500">Active Leads</div>
          </div>

          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {stats.convertedLeads || 0}
            </div>
            <div className="text-sm text-gray-500">Converted Leads</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardProgressCharts;
