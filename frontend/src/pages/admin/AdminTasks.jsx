import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchTasks,
  updateTask,
  deleteTask,
  createTask,
} from "../../store/tasksSlice";
import api from "../../api/client";
import { usePermissions } from "../../hooks/usePermissions";
import WhatsAppNotificationButton from "../../components/WhatsAppNotificationButton";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import {
  restrictToVerticalAxis,
  restrictToWindowEdges,
} from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";

export default function AdminTasks() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((s) => s.tasks);

  // Get permissions for tasks operations using generic hasPerm function
  const { hasPerm } = usePermissions();
  const canViewTasks = hasPerm("tasks-view");
  const canAddTasks = hasPerm("tasks-add");
  const canEditTasks = hasPerm("tasks-edit");
  const canDeleteTasks = hasPerm("tasks-delete");
  const canExportTasks = hasPerm("tasks-export");

  // State hooks moved above the conditional return to satisfy Rules of Hooks
  const [selectedAssignee, setSelectedAssignee] = useState("all");
  const [selectedClient, setSelectedClient] = useState("all");
  const [selectedPriority, setSelectedPriority] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);
  const initialForm = {
    title: "",
    description: "",
    assignedTo: "",
    reportingManager: "",
    client: "",
    dueDate: "",
    priority: "medium",
  };
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [activeId, setActiveId] = useState(null);
  const [draggedTask, setDraggedTask] = useState(null);
  const [taskSummary, setTaskSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Effects gated by permission so they do nothing when view access is denied
  useEffect(() => {
    if (!canViewTasks) return;
    dispatch(fetchTasks());
  }, [dispatch, canViewTasks]);

  useEffect(() => {
    if (!canViewTasks) return;
    (async () => {
      try {
        const [usersRes, clientsRes] = await Promise.all([
          api.get("/users", {
            /* admin only */
          }),
          api.get("/clients"),
        ]);
        setUsers(usersRes.data || []);
        setClients(clientsRes.data || []);
      } catch {}
    })();
  }, [canViewTasks]);

  // Fetch task summary
  useEffect(() => {
    if (!canViewTasks) return;

    const fetchTaskSummary = async () => {
      setSummaryLoading(true);
      try {
        const response = await api.get("/tasks/summary");
        setTaskSummary(response.data);
      } catch (error) {
        console.error("Failed to fetch task summary:", error);
      } finally {
        setSummaryLoading(false);
      }
    };

    fetchTaskSummary();
  }, [canViewTasks, items]); // Refetch when tasks change

  const tasks = useMemo(() => {
    // First apply filters to items
    let filteredItems = items;

    // Apply search filter
    if (searchTerm) {
      filteredItems = filteredItems.filter(
        (task) =>
          task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          task.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply assignee filter
    if (selectedAssignee !== "all") {
      filteredItems = filteredItems.filter((task) => {
        // Match by assignedTo field or user name
        const assignedUser = users.find((u) => u._id === task.assignedTo);
        return (
          assignedUser?.name
            ?.toLowerCase()
            .includes(selectedAssignee.toLowerCase()) ||
          task.assignedTo === selectedAssignee
        );
      });
    }

    // Apply client filter
    if (selectedClient !== "all") {
      filteredItems = filteredItems.filter((task) => {
        // Match by client field or client name
        const taskClient = clients.find((c) => c._id === task.client);
        return (
          taskClient?.companyName
            ?.toLowerCase()
            .includes(selectedClient.toLowerCase()) ||
          task.client === selectedClient
        );
      });
    }

    // Apply priority filter
    if (selectedPriority !== "all") {
      filteredItems = filteredItems.filter(
        (task) => task.priority === selectedPriority
      );
    }

    // Group filtered items by status
    const byStatus = { todo: [], in_progress: [], done: [] };
    filteredItems.forEach((t) => {
      byStatus[t.status]?.push(t);
    });
    return byStatus;
  }, [
    items,
    searchTerm,
    selectedAssignee,
    selectedClient,
    selectedPriority,
    users,
    clients,
  ]);

  // Gate UI after all hooks (including useMemo) to keep Hooks order consistent
  if (!canViewTasks) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view task management.
          </p>
        </div>
      </div>
    );
  }

  const moveTask = (taskId, toStatus) => {
    dispatch(updateTask({ id: taskId, updates: { status: toStatus } }));
  };

  // Drag and drop handlers
  const handleDragStart = (event) => {
    const { active } = event;
    setActiveId(active.id);

    // Find the task being dragged
    const task = items.find((t) => t._id === active.id);
    setDraggedTask(task);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    // Find the containers
    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId) || overId;

    if (
      !activeContainer ||
      !overContainer ||
      activeContainer === overContainer
    ) {
      return;
    }

    // Move task between columns
    const activeTask = items.find((t) => t._id === activeId);
    if (activeTask && canEditTasks) {
      const newStatus = overContainer;
      if (["todo", "in_progress", "done"].includes(newStatus)) {
        dispatch(updateTask({ id: activeId, updates: { status: newStatus } }));
      }
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    setActiveId(null);
    setDraggedTask(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId) || overId;

    if (!activeContainer || !overContainer) {
      return;
    }

    if (activeContainer !== overContainer) {
      // Task moved between columns
      const activeTask = items.find((t) => t._id === activeId);
      if (activeTask && canEditTasks) {
        const newStatus = overContainer;
        if (["todo", "in_progress", "done"].includes(newStatus)) {
          dispatch(
            updateTask({ id: activeId, updates: { status: newStatus } })
          );
        }
      }
    }
  };

  const findContainer = (id) => {
    if (tasks.todo.find((task) => task._id === id)) return "todo";
    if (tasks.in_progress.find((task) => task._id === id)) return "in_progress";
    if (tasks.done.find((task) => task._id === id)) return "done";
    return null;
  };

  const handleDelete = (taskId) => dispatch(deleteTask(taskId));

  const handleEdit = (task) => {
    setEditingTask(task);
    setForm({
      ...initialForm,
      title: task.title || "",
      description: task.description || "",
      assignedTo: task.assignedTo?._id || task.assignedTo || "",
      reportingManager:
        task.reportingManager?._id || task.reportingManager || "",
      client: task.client?._id || task.client || "",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : "",
      priority: task.priority || "medium",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingTask) {
      await dispatch(updateTask({ id: editingTask._id, updates: form }));
    } else {
      await dispatch(createTask(form));
    }
    setShowModal(false);
    setEditingTask(null);
    setForm(initialForm);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedAssignee("all");
    setSelectedClient("all");
    setSelectedPriority("all");
  };

  // CSV Export utility function
  const exportToCSV = (data, filename) => {
    const csvContent = data
      .map((row) =>
        Object.values(row)
          .map((value) =>
            typeof value === "string" && value.includes(",")
              ? `"${value}"`
              : value
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportCSV = () => {
    // Get all tasks from current filtered view
    const allTasks = [...tasks.todo, ...tasks.in_progress, ...tasks.done];

    if (allTasks.length === 0) {
      alert("No tasks to export");
      return;
    }

    // Prepare CSV data with headers
    const csvData = [
      [
        "Title",
        "Description",
        "Assigned To",
        "Client",
        "Priority",
        "Status",
        "Due Date",
        "Created At",
      ],
      ...allTasks.map((task) => {
        const assignedUser = users.find((u) => u._id === task.assignedTo);
        const taskClient = clients.find((c) => c._id === task.client);

        return [
          task.title || "",
          task.description || "",
          assignedUser?.name || task.assignedTo || "",
          taskClient?.companyName || task.client || "",
          task.priority || "",
          task.status || "",
          task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "",
          task.createdAt ? new Date(task.createdAt).toLocaleString() : "",
        ];
      }),
    ];

    exportToCSV(csvData, "tasks_export.csv");
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Task Management</h1>
          <p className="text-gray-600">Organize and track your projects.</p>
        </div>
        <div className="space-x-2">
          {canExportTasks && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
            >
              <span>⬇️</span>
              <span>Export</span>
            </button>
          )}
          {canAddTasks && (
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium transition-colors flex items-center space-x-2"
            >
              <span>+</span>
              <span>Create Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Task Summary Dashboard */}
      <TaskSummaryDashboard
        summary={taskSummary}
        loading={summaryLoading}
        tasks={tasks}
      />

      {/* Search and Filter Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Tasks
            </label>
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Assignee
            </label>
            <select
              value={selectedAssignee}
              onChange={(e) => setSelectedAssignee(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Assignees</option>
              <option value="john">John Smith</option>
              <option value="sarah">Sarah Johnson</option>
            </select>
          </div>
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
              <option value="techcorp">TechCorp Inc.</option>
              <option value="healthplus">HealthPlus Medical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Priority
            </label>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md font-medium transition-colors flex items-center justify-center space-x-2"
            >
              <span>✕</span>
              <span>Clear Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Columns with Drag and Drop */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* To Do Column */}
          <TaskColumn
            id="todo"
            title="To Do"
            color="bg-blue-500"
            tasks={tasks.todo}
            onMoveRight={(taskId) => moveTask(taskId, "in_progress")}
            onDelete={canDeleteTasks ? handleDelete : null}
            onEdit={canEditTasks ? handleEdit : null}
            canEdit={canEditTasks}
          />

          {/* In Progress Column */}
          <TaskColumn
            id="in_progress"
            title="In Progress"
            color="bg-yellow-500"
            tasks={tasks.in_progress}
            onMoveRight={(taskId) => moveTask(taskId, "done")}
            onDelete={canDeleteTasks ? handleDelete : null}
            onEdit={canEditTasks ? handleEdit : null}
            canEdit={canEditTasks}
          />

          {/* Completed Column */}
          <TaskColumn
            id="done"
            title="Completed"
            color="bg-green-500"
            tasks={tasks.done}
            onDelete={canDeleteTasks ? handleDelete : null}
            onEdit={canEditTasks ? handleEdit : null}
            canEdit={canEditTasks}
            isCompleted={true}
          />
        </div>

        <DragOverlay>
          {activeId && draggedTask ? (
            <TaskCard
              task={draggedTask}
              isDragging={true}
              onMoveRight={null}
              onDelete={null}
              onEdit={null}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
      {showModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold">
              {editingTask ? "Edit Task" : "Create Task"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <Text
                label="Title"
                value={form.title}
                onChange={(v) => setForm((s) => ({ ...s, title: v }))}
                required
              />
              <Text
                label="Description"
                value={form.description}
                onChange={(v) => setForm((s) => ({ ...s, description: v }))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Assigned To"
                  value={form.assignedTo}
                  onChange={(v) => setForm((s) => ({ ...s, assignedTo: v }))}
                  options={users.map((u) => ({ label: u.name, value: u._id }))}
                  required
                />
                <Select
                  label="Reporting Manager"
                  value={form.reportingManager}
                  onChange={(v) =>
                    setForm((s) => ({ ...s, reportingManager: v }))
                  }
                  options={users.map((u) => ({ label: u.name, value: u._id }))}
                  required
                />
                <Select
                  label="Client"
                  value={form.client}
                  onChange={(v) => setForm((s) => ({ ...s, client: v }))}
                  options={clients.map((c) => ({
                    label: c.companyName,
                    value: c._id,
                  }))}
                />
                <Text
                  label="Due Date"
                  type="date"
                  value={form.dueDate}
                  onChange={(v) => setForm((s) => ({ ...s, dueDate: v }))}
                />
                <Select
                  label="Priority"
                  value={form.priority}
                  onChange={(v) => setForm((s) => ({ ...s, priority: v }))}
                  options={[
                    { label: "Low", value: "low" },
                    { label: "Medium", value: "medium" },
                    { label: "High", value: "high" },
                  ]}
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded border w-full sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-indigo-600 text-white w-full sm:w-auto"
                >
                  {editingTask ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskColumn({
  id,
  title,
  color,
  tasks,
  onMoveRight,
  onDelete,
  onEdit,
  canEdit,
  isCompleted = false,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`bg-white rounded-lg shadow p-6 transition-colors ${
        isOver ? "bg-blue-50 border-2 border-blue-300" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 ${color} rounded-full`}></div>
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        </div>
        <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-sm font-medium">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-3 min-h-[200px]">
        <SortableContext
          items={tasks.map((t) => t._id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <DraggableTaskCard
              key={task._id}
              task={task}
              onMoveRight={onMoveRight ? () => onMoveRight(task._id) : null}
              onDelete={onDelete ? () => onDelete(task._id) : null}
              onEdit={onEdit ? () => onEdit(task) : null}
              isCompleted={isCompleted}
              canEdit={canEdit}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

function DraggableTaskCard({
  task,
  onMoveRight,
  onDelete,
  onEdit,
  isCompleted = false,
  canEdit,
  isDragging = false,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({
    id: task._id,
    disabled: !canEdit,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging || isSortableDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`bg-white rounded-lg border p-4 shadow-sm cursor-grab active:cursor-grabbing ${
        isDragging || isSortableDragging ? "shadow-lg z-10" : ""
      } ${canEdit ? "hover:shadow-md" : ""}`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between">
          <h3 className="font-semibold text-gray-900 flex-1">{task.title}</h3>
          {canEdit && (
            <div
              {...listeners}
              className="text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-1"
              title="Drag to move"
            >
              ⋮⋮
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600">{task.description}</p>
        <div className="text-xs text-gray-500 space-y-1">
          <p>Assigned to: {task.assignedTo?.name || "-"}</p>
          <p>
            Due:{" "}
            {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "-"}
          </p>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              task.priority === "high"
                ? "bg-red-100 text-red-700"
                : task.priority === "medium"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {task.priority}
          </span>
          <div className="flex space-x-2">
            {!isCompleted && onMoveRight && (
              <button
                onClick={onMoveRight}
                className="text-green-600 hover:text-green-800 hover:bg-green-50 p-1 rounded transition-colors"
                title="Move to next stage"
              >
                ➡️
              </button>
            )}
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1 rounded transition-colors"
                title="Edit task"
              >
                ✏️
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1 rounded transition-colors"
                title="Delete task"
              >
                🗑️
              </button>
            )}
          </div>
        </div>

        {/* WhatsApp notification button for completed tasks */}
        {isCompleted && (
          <div className="pt-2 border-t border-gray-100">
            <WhatsAppNotificationButton
              task={task}
              onNotificationSent={(taskId, success, error) => {
                if (success) {
                  console.log(`WhatsApp notification sent for task ${taskId}`);
                } else {
                  console.error(
                    `Failed to send WhatsApp notification for task ${taskId}:`,
                    error
                  );
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Legacy TaskCard component for drag overlay and other uses
function TaskCard({
  task,
  onMoveRight,
  onDelete,
  onEdit,
  isCompleted = false,
  isDragging = false,
}) {
  return (
    <div
      className={`bg-white rounded-lg border p-4 shadow-sm ${
        isDragging ? "shadow-lg" : ""
      }`}
    >
      <div className="space-y-2">
        <h3 className="font-semibold text-gray-900">{task.title}</h3>
        <p className="text-sm text-gray-600">{task.description}</p>
        <div className="text-xs text-gray-500 space-y-1">
          <p>Assigned to: {task.assignedTo?.name || "-"}</p>
          <p>
            Due:{" "}
            {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "-"}
          </p>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              task.priority === "high"
                ? "bg-red-100 text-red-700"
                : task.priority === "medium"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {task.priority}
          </span>
          <div className="flex space-x-2">
            {!isCompleted && onMoveRight && (
              <button
                onClick={onMoveRight}
                className="text-green-600 hover:text-green-800 hover:bg-green-50 p-1 rounded transition-colors"
                title="Move to next stage"
              >
                ➡️
              </button>
            )}
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1 rounded transition-colors"
                title="Edit task"
              >
                ✏️
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1 rounded transition-colors"
                title="Delete task"
              >
                🗑️
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Text({ label, value, onChange, type = "text", required = false }) {
  return (
    <div>
      <label className="block text-sm text-gray-700 mb-1">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        required={required}
        className="w-full border rounded px-3 py-2"
      />
    </div>
  );
}

function Select({ label, value, onChange, options = [], required = false }) {
  return (
    <div>
      <label className="block text-sm text-gray-700 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full border rounded px-3 py-2"
      >
        <option value="">Select...</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TaskSummaryDashboard({ summary, loading, tasks }) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  const { summary: stats, priority, activity } = summary;

  // Calculate local task counts from current filtered tasks
  const localStats = {
    totalTasks:
      tasks.todo.length + tasks.in_progress.length + tasks.done.length,
    todoTasks: tasks.todo.length,
    inProgressTasks: tasks.in_progress.length,
    completedTasks: tasks.done.length,
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Task Overview</h2>
        <div className="text-sm text-gray-500">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Main Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Tasks"
          value={localStats.totalTasks}
          icon="📋"
          color="bg-blue-500"
          subtitle={`${stats.totalTasks} system-wide`}
        />
        <StatCard
          title="To Do"
          value={localStats.todoTasks}
          icon="📝"
          color="bg-yellow-500"
          subtitle={`${stats.todoTasks} system-wide`}
        />
        <StatCard
          title="In Progress"
          value={localStats.inProgressTasks}
          icon="⚡"
          color="bg-orange-500"
          subtitle={`${stats.inProgressTasks} system-wide`}
        />
        <StatCard
          title="Completed"
          value={localStats.completedTasks}
          icon="✅"
          color="bg-green-500"
          subtitle={`${stats.completedTasks} system-wide`}
        />
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Completion Rate
          </h3>
          <div className="flex items-center">
            <div className="text-2xl font-bold text-green-600">
              {stats.completionRate}%
            </div>
            <div className="ml-2 text-sm text-gray-500">
              ({stats.completedTasks}/{stats.totalTasks})
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Overdue Tasks
          </h3>
          <div className="flex items-center">
            <div
              className={`text-2xl font-bold ${
                stats.overdueTasks > 0 ? "text-red-600" : "text-green-600"
              }`}
            >
              {stats.overdueTasks}
            </div>
            <div className="ml-2 text-sm text-gray-500">
              {stats.overdueTasks > 0 ? "need attention" : "all on track"}
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Due This Week
          </h3>
          <div className="flex items-center">
            <div
              className={`text-2xl font-bold ${
                stats.tasksDueThisWeek > 0 ? "text-yellow-600" : "text-gray-600"
              }`}
            >
              {stats.tasksDueThisWeek}
            </div>
            <div className="ml-2 text-sm text-gray-500">upcoming deadlines</div>
          </div>
        </div>
      </div>

      {/* Priority Breakdown and Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Priority Breakdown */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            Priority Breakdown (Active Tasks)
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">High Priority</span>
              </div>
              <span className="text-sm font-medium">{priority.high}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Medium Priority</span>
              </div>
              <span className="text-sm font-medium">{priority.medium}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Low Priority</span>
              </div>
              <span className="text-sm font-medium">{priority.low}</span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            Recent Activity (Last 7 Days)
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="text-blue-500 mr-2">📝</div>
                <span className="text-sm text-gray-600">Tasks Created</span>
              </div>
              <span className="text-sm font-medium">
                {activity.recentlyCreated}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="text-green-500 mr-2">✅</div>
                <span className="text-sm text-gray-600">Tasks Completed</span>
              </div>
              <span className="text-sm font-medium">
                {activity.recentlyCompleted}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, subtitle }) {
  return (
    <div className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`${color} text-white p-3 rounded-lg text-xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
