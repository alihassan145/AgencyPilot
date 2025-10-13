import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchClients,
  createClient as createClientThunk,
  updateClient as updateClientThunk,
  deleteClient as deleteClientThunk,
} from "../../store/clientsSlice";
import { usePermissions } from "../../hooks/usePermissions";
import PermissionAwareTable from "../../components/PermissionAwareTable";

// CSV Export utility function
const exportToCSV = (data, filename = "clients.csv") => {
  if (!data || data.length === 0) {
    alert("No data to export");
    return;
  }

  // Define CSV headers
  const headers = [
    "Company Name",
    "Contact Person",
    "Email",
    "Mobile",
    "Address",
    "Plan",
    "Price",
    "Expiry Date",
    "Status",
  ];

  // Convert data to CSV format
  const csvContent = [
    headers.join(","), // Header row
    ...data.map((client) =>
      [
        `"${client.companyName || ""}",`,
        `"${client.contactPerson || ""}",`,
        `"${client.email || ""}",`,
        `"${client.mobile || ""}",`,
        `"${client.address || ""}",`,
        `"${client.plan || ""}",`,
        `"${client.price || ""}",`,
        `"${
          client.expiryDate
            ? new Date(client.expiryDate).toLocaleDateString()
            : ""
        }",`,
        `"Active"`,
      ].join("")
    ),
  ].join("\n");

  // Create and download the file
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

export default function ClientManagement() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((s) => s.clients);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [bulkSelect, setBulkSelect] = useState(false);
  const [dateFilters, setDateFilters] = useState({
    startDateFrom: "",
    startDateTo: "",
    expiryDateFrom: "",
    expiryDateTo: "",
  });
  const [showReports, setShowReports] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    companyName: "",
    contactPerson: "",
    email: "",
    mobile: "",
    address: "",
    plan: "",
    price: "",
    startDate: "",
    expiryDate: "",
  });
  const [deleteConfirmation, setDeleteConfirmation] = useState({
    show: false,
    client: null,
    loading: false,
    dependencies: null,
    warnings: [],
  });

  // Get permissions for client operations using generic hasPerm function
  const { hasPerm } = usePermissions();
  const canViewClients = hasPerm("clients-view");
  const canAddClients = hasPerm("clients-add");
  const canEditClients = hasPerm("clients-edit");
  const canDeleteClients = hasPerm("clients-delete");
  const canExportClients = hasPerm("clients-export");

  useEffect(() => {
    if (canViewClients) {
      // Build filter object for server-side filtering
      const filters = {};
      if (searchTerm) filters.search = searchTerm;
      if (planFilter) filters.plan = planFilter;
      if (selectedStatus !== "all") filters.status = selectedStatus;
      if (dateFilters.startDateFrom)
        filters.startDateFrom = dateFilters.startDateFrom;
      if (dateFilters.startDateTo)
        filters.startDateTo = dateFilters.startDateTo;
      if (dateFilters.expiryDateFrom)
        filters.expiryDateFrom = dateFilters.expiryDateFrom;
      if (dateFilters.expiryDateTo)
        filters.expiryDateTo = dateFilters.expiryDateTo;

      dispatch(fetchClients(filters));
    }
  }, [
    dispatch,
    canViewClients,
    searchTerm,
    planFilter,
    selectedStatus,
    dateFilters,
  ]);

  const clients = useMemo(() => {
    let filtered = items;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (client) =>
          client.companyName
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          client.contactPerson
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          client.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply plan filter (replaces description filter)
    if (planFilter) {
      filtered = filtered.filter((client) =>
        client.plan?.toLowerCase().includes(planFilter.toLowerCase())
      );
    }

    // Apply status filter
    if (selectedStatus !== "all") {
      filtered = filtered.filter((client) => {
        const now = new Date();
        const expiryDate = client.expiryDate
          ? new Date(client.expiryDate)
          : null;

        if (selectedStatus === "active") {
          return (
            client.status === "active" && (!expiryDate || expiryDate > now)
          );
        } else if (selectedStatus === "expired") {
          return (
            client.status === "expired" || (expiryDate && expiryDate <= now)
          );
        } else if (selectedStatus === "expiring") {
          if (!expiryDate) return false;
          const daysUntilExpiry = Math.ceil(
            (expiryDate - now) / (1000 * 60 * 60 * 24)
          );
          return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
        }
        return true;
      });
    }

    // Apply date range filters
    if (dateFilters.startDateFrom || dateFilters.startDateTo) {
      filtered = filtered.filter((client) => {
        if (!client.startDate) return false;
        const startDate = new Date(client.startDate);

        if (
          dateFilters.startDateFrom &&
          startDate < new Date(dateFilters.startDateFrom)
        ) {
          return false;
        }
        if (
          dateFilters.startDateTo &&
          startDate > new Date(dateFilters.startDateTo)
        ) {
          return false;
        }
        return true;
      });
    }

    if (dateFilters.expiryDateFrom || dateFilters.expiryDateTo) {
      filtered = filtered.filter((client) => {
        if (!client.expiryDate) return false;
        const expiryDate = new Date(client.expiryDate);

        if (
          dateFilters.expiryDateFrom &&
          expiryDate < new Date(dateFilters.expiryDateFrom)
        ) {
          return false;
        }
        if (
          dateFilters.expiryDateTo &&
          expiryDate > new Date(dateFilters.expiryDateTo)
        ) {
          return false;
        }
        return true;
      });
    }

    return filtered;
  }, [items, selectedStatus, searchTerm, planFilter, dateFilters]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      companyName: "",
      contactPerson: "",
      email: "",
      mobile: "",
      address: "",
      plan: "",
      price: "",
      startDate: "",
      expiryDate: "",
    });
    setShowModal(true);
  };
  const openEdit = (c) => {
    setEditing(c);
    setForm({
      companyName: c.companyName || "",
      contactPerson: c.contactPerson || "",
      email: c.email || "",
      mobile: c.mobile || "",
      address: c.address || "",
      plan: c.plan || "",
      price: c.price ?? "",
      startDate: c.startDate ? c.startDate.substring(0, 10) : "",
      expiryDate: c.expiryDate ? c.expiryDate.substring(0, 10) : "",
    });
    setShowModal(true);
  };
  const handleDeleteClick = async (client) => {
    // First check dependencies
    try {
      const response = await fetch(`/api/clients/${client._id}/dependencies`);
      const dependencyInfo = await response.json();

      setDeleteConfirmation({
        show: true,
        client: client,
        loading: false,
        dependencies: dependencyInfo.dependencies,
        warnings: dependencyInfo.dependencies?.warnings || [],
      });
    } catch (error) {
      console.error("Failed to check dependencies:", error);
      // Show confirmation anyway with basic info
      setDeleteConfirmation({
        show: true,
        client: client,
        loading: false,
        dependencies: null,
        warnings: [],
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmation.client) return;

    setDeleteConfirmation((prev) => ({ ...prev, loading: true }));

    try {
      await dispatch(deleteClientThunk(deleteConfirmation.client._id));
      setDeleteConfirmation({ show: false, client: null, loading: false });
    } catch (error) {
      console.error("Failed to delete client:", error);
      setDeleteConfirmation((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmation({
      show: false,
      client: null,
      loading: false,
      dependencies: null,
      warnings: [],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: form.price ? Number(form.price) : undefined,
    };
    if (editing) {
      await dispatch(updateClientThunk({ id: editing._id, updates: payload }));
    } else {
      await dispatch(createClientThunk(payload));
    }
    setShowModal(false);
  };

  const handleExportCSV = () => {
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `clients_export_${timestamp}.csv`;
    exportToCSV(clients, filename);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setPlanFilter("");
    setSelectedStatus("all");
    setDateFilters({
      startDateFrom: "",
      startDateTo: "",
      expiryDateFrom: "",
      expiryDateTo: "",
    });
  };

  const generateMonthlyReport = async () => {
    setReportLoading(true);
    try {
      const currentDate = new Date();
      const response = await fetch(
        `/api/clients/reports/monthly?year=${currentDate.getFullYear()}&month=${
          currentDate.getMonth() + 1
        }`
      );
      const data = await response.json();
      setReportData({ type: "monthly", data });
      setShowReports(true);
    } catch (error) {
      console.error("Failed to generate monthly report:", error);
    } finally {
      setReportLoading(false);
    }
  };

  const generateLifecycleReport = async () => {
    setReportLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFilters.startDateFrom)
        params.append("startDate", dateFilters.startDateFrom);
      if (dateFilters.startDateTo)
        params.append("endDate", dateFilters.startDateTo);
      if (planFilter) params.append("plan", planFilter);

      const response = await fetch(`/api/clients/reports/lifecycle?${params}`);
      const data = await response.json();
      setReportData({ type: "lifecycle", data });
      setShowReports(true);
    } catch (error) {
      console.error("Failed to generate lifecycle report:", error);
    } finally {
      setReportLoading(false);
    }
  };

  const generatePlanAnalytics = async () => {
    setReportLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFilters.startDateFrom)
        params.append("startDate", dateFilters.startDateFrom);
      if (dateFilters.startDateTo)
        params.append("endDate", dateFilters.startDateTo);
      if (planFilter) params.append("plan", planFilter);

      const response = await fetch(`/api/clients/reports/analytics?${params}`);
      const data = await response.json();
      setReportData({ type: "analytics", data });
      setShowReports(true);
    } catch (error) {
      console.error("Failed to generate plan analytics:", error);
    } finally {
      setReportLoading(false);
    }
  };

  // Gate UI after all hooks are declared to keep Hooks order consistent
  if (!canViewClients) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view client management.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Client Management
          </h1>
          <p className="text-gray-600">Manage your client relationships</p>
        </div>
        <div className="space-x-2">
          {canExportClients && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors flex items-center gap-2"
            >
              📊 Export CSV
            </button>
          )}
          {canAddClients && (
            <button
              onClick={openAdd}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium transition-colors"
            >
              + Add New Client
            </button>
          )}
        </div>
      </div>

      {/* Search and Filter Card */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-4">
          {/* First row - Basic filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search Clients
              </label>
              <input
                type="text"
                placeholder="Search by name, email, or company"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Filter by Plan
              </label>
              <input
                type="text"
                placeholder="Search by plan type..."
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Filter by Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="expiring">Expiring Soon</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md font-medium transition-colors"
              >
                Clear
              </button>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="bulk"
                  checked={bulkSelect}
                  onChange={(e) => setBulkSelect(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="bulk"
                  className="text-sm font-medium text-gray-700"
                >
                  Bulk
                </label>
              </div>
            </div>
          </div>

          {/* Second row - Date range filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end border-t pt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date From
              </label>
              <input
                type="date"
                value={dateFilters.startDateFrom}
                onChange={(e) =>
                  setDateFilters((prev) => ({
                    ...prev,
                    startDateFrom: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date To
              </label>
              <input
                type="date"
                value={dateFilters.startDateTo}
                onChange={(e) =>
                  setDateFilters((prev) => ({
                    ...prev,
                    startDateTo: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiry Date From
              </label>
              <input
                type="date"
                value={dateFilters.expiryDateFrom}
                onChange={(e) =>
                  setDateFilters((prev) => ({
                    ...prev,
                    expiryDateFrom: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiry Date To
              </label>
              <input
                type="date"
                value={dateFilters.expiryDateTo}
                onChange={(e) =>
                  setDateFilters((prev) => ({
                    ...prev,
                    expiryDateTo: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Third row - Report generation */}
          <div className="border-t pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={generateMonthlyReport}
                disabled={reportLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {reportLoading ? "⏳" : "📊"} Monthly Report
              </button>
              <button
                onClick={generateLifecycleReport}
                disabled={reportLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {reportLoading ? "⏳" : "📈"} Lifecycle Report
              </button>
              <button
                onClick={generatePlanAnalytics}
                disabled={reportLoading}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {reportLoading ? "⏳" : "📋"} Plan Analytics
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-2">
          <thead className="bg-gray-50">
            <tr className="text-gray-500 text-sm">
              <th className="pl-4 py-3">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </th>
              <th className="py-3 uppercase tracking-wide font-medium">
                Company
              </th>
              <th className="py-3 uppercase tracking-wide font-medium">
                Contact
              </th>
              <th className="py-3 uppercase tracking-wide font-medium">
                Plan & Dates
              </th>
              <th className="py-3 uppercase tracking-wide font-medium">
                Status
              </th>
              <th className="py-3 uppercase tracking-wide font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td className="p-4 text-gray-500" colSpan={6}>
                  Loading...
                </td>
              </tr>
            )}
            {!loading &&
              clients.map((client, idx) => (
                <tr
                  key={idx}
                  className="bg-white rounded-lg shadow-sm text-sm align-top hover:bg-gray-50 transition-colors"
                >
                  <td className="pl-4 py-3">
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </td>
                  <td className="py-3">
                    <div className="font-medium text-gray-900">
                      {client.companyName}
                    </div>
                    <div className="text-gray-500 text-sm">{client.email}</div>
                  </td>
                  <td className="py-3 text-gray-700">{client.contactPerson}</td>
                  <td className="py-3 max-w-sm text-gray-700">
                    <div className="font-medium">{client.plan || "-"}</div>
                    {client.startDate && (
                      <div className="text-xs text-gray-500">
                        Start: {new Date(client.startDate).toLocaleDateString()}
                      </div>
                    )}
                    {client.expiryDate && (
                      <div className="text-xs text-gray-500">
                        Expires:{" "}
                        {new Date(client.expiryDate).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td className="py-3">
                    {(() => {
                      const now = new Date();
                      const expiryDate = client.expiryDate
                        ? new Date(client.expiryDate)
                        : null;
                      const status = client.status || "active";

                      if (
                        status === "expired" ||
                        (expiryDate && expiryDate < now)
                      ) {
                        return (
                          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-medium">
                            Expired
                          </span>
                        );
                      } else if (status === "suspended") {
                        return (
                          <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-medium">
                            Suspended
                          </span>
                        );
                      } else if (expiryDate) {
                        const daysUntilExpiry = Math.ceil(
                          (expiryDate - now) / (1000 * 60 * 60 * 24)
                        );
                        if (daysUntilExpiry <= 7 && daysUntilExpiry > 0) {
                          return (
                            <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-medium">
                              Expires in {daysUntilExpiry} days
                            </span>
                          );
                        }
                      }

                      return (
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                          Active
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-3 space-x-2">
                    {canEditClients && (
                      <button
                        onClick={() => openEdit(client)}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded text-sm font-medium transition-colors"
                      >
                        ✏️ Edit
                      </button>
                    )}
                    {canDeleteClients && (
                      <button
                        onClick={() => handleDeleteClick(client)}
                        className="text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded text-sm font-medium transition-colors"
                      >
                        🗑️ Delete
                      </button>
                    )}
                    {!canEditClients && !canDeleteClients && (
                      <span className="text-gray-400 text-sm">View Only</span>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold">
              {editing ? "Edit Client" : "Add New Client"}
            </h3>
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <Text
                label="Company Name"
                value={form.companyName}
                onChange={(v) => setForm((s) => ({ ...s, companyName: v }))}
                required
              />
              <Text
                label="Contact Person"
                value={form.contactPerson}
                onChange={(v) => setForm((s) => ({ ...s, contactPerson: v }))}
                required
              />
              <Text
                label="Email"
                type="email"
                value={form.email}
                onChange={(v) => setForm((s) => ({ ...s, email: v }))}
                required
              />
              <Text
                label="Mobile"
                value={form.mobile}
                onChange={(v) => setForm((s) => ({ ...s, mobile: v }))}
                required
              />
              <Text
                label="Address"
                value={form.address}
                onChange={(v) => setForm((s) => ({ ...s, address: v }))}
              />
              <Text
                label="Plan"
                value={form.plan}
                onChange={(v) => setForm((s) => ({ ...s, plan: v }))}
                required
              />
              <Text
                label="Price"
                type="number"
                value={form.price}
                onChange={(v) => setForm((s) => ({ ...s, price: v }))}
              />
              <Text
                label="Start Date"
                type="date"
                value={form.startDate}
                onChange={(v) => setForm((s) => ({ ...s, startDate: v }))}
                required
              />
              <Text
                label="Expiry Date"
                type="date"
                value={form.expiryDate}
                onChange={(v) => setForm((s) => ({ ...s, expiryDate: v }))}
                required
              />
              <div className="col-span-2 flex flex-wrap justify-end gap-2 mt-2">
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
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmation.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-md p-6 rounded-xl shadow-lg">
            <div className="text-center">
              {/* Warning Icon */}
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <svg
                  className="h-6 w-6 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>

              {/* Title */}
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Delete Client
              </h3>

              {/* Warning Message */}
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-3">
                  Are you sure you want to delete this client? This action
                  cannot be undone.
                </p>

                {/* Client Details */}
                {deleteConfirmation.client && (
                  <div className="bg-gray-50 rounded-lg p-3 text-left">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">
                        {deleteConfirmation.client.companyName}
                      </div>
                      <div className="text-gray-600">
                        Contact: {deleteConfirmation.client.contactPerson}
                      </div>
                      <div className="text-gray-600">
                        Email: {deleteConfirmation.client.email}
                      </div>
                      {deleteConfirmation.client.plan && (
                        <div className="text-gray-600">
                          Plan: {deleteConfirmation.client.plan}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-2">
                <button
                  type="button"
                  onClick={handleDeleteCancel}
                  disabled={deleteConfirmation.loading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  disabled={deleteConfirmation.loading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {deleteConfirmation.loading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    "Delete Client"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reports Modal */}
      {showReports && reportData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 rounded-xl shadow-lg">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold">
                {reportData.type === "monthly" && "Monthly Onboarding Report"}
                {reportData.type === "lifecycle" && "Client Lifecycle Report"}
                {reportData.type === "analytics" && "Plan Analytics Report"}
              </h3>
              <button
                onClick={() => setShowReports(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {reportData.type === "monthly" && (
                <MonthlyReportView data={reportData.data} />
              )}
              {reportData.type === "lifecycle" && (
                <LifecycleReportView data={reportData.data} />
              )}
              {reportData.type === "analytics" && (
                <AnalyticsReportView data={reportData.data} />
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowReports(false)}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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

function MonthlyReportView({ data }) {
  return (
    <div className="space-y-6">
      <div className="bg-blue-50 p-4 rounded-lg">
        <h4 className="font-semibold text-blue-900 mb-2">
          {new Date(data.period.year, data.period.month - 1).toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "long",
            }
          )}{" "}
          Summary
        </h4>
        <p className="text-blue-800">
          Total clients onboarded:{" "}
          <span className="font-bold">{data.totalOnboarded}</span>
        </p>
      </div>

      <div>
        <h4 className="font-semibold mb-3">Plan Breakdown</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.planBreakdown.map((plan, idx) => (
            <div key={idx} className="bg-gray-50 p-4 rounded-lg">
              <div className="font-medium">{plan._id || "No Plan"}</div>
              <div className="text-sm text-gray-600">{plan.count} clients</div>
              <div className="text-xs text-gray-500 mt-1">
                Companies: {plan.clients.join(", ")}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-semibold mb-3">Client Details</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Company</th>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Contact</th>
                <th className="p-2 text-left">Created By</th>
                <th className="p-2 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.map((client, idx) => (
                <tr key={idx} className="border-t">
                  <td className="p-2">{client.companyName}</td>
                  <td className="p-2">{client.plan}</td>
                  <td className="p-2">{client.contactPerson}</td>
                  <td className="p-2">{client.createdBy?.name || "N/A"}</td>
                  <td className="p-2">
                    {new Date(client.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function LifecycleReportView({ data }) {
  const { summary, planBreakdown, monthlyTrend } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-green-600">
            {summary.totalClients}
          </div>
          <div className="text-sm text-green-800">Total Clients</div>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-blue-600">
            {summary.activeClients}
          </div>
          <div className="text-sm text-blue-800">Active</div>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-yellow-600">
            {summary.expiringIn30Days}
          </div>
          <div className="text-sm text-yellow-800">Expiring Soon</div>
        </div>
        <div className="bg-red-50 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-red-600">
            {summary.expiredClients}
          </div>
          <div className="text-sm text-red-800">Expired</div>
        </div>
      </div>

      <div>
        <h4 className="font-semibold mb-3">Plan Performance</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Total</th>
                <th className="p-2 text-left">Active</th>
                <th className="p-2 text-left">Expired</th>
                <th className="p-2 text-left">Expiring</th>
                <th className="p-2 text-left">Avg Duration (days)</th>
              </tr>
            </thead>
            <tbody>
              {planBreakdown.map((plan, idx) => (
                <tr key={idx} className="border-t">
                  <td className="p-2 font-medium">{plan._id}</td>
                  <td className="p-2">{plan.count}</td>
                  <td className="p-2 text-green-600">{plan.activeCount}</td>
                  <td className="p-2 text-red-600">{plan.expiredCount}</td>
                  <td className="p-2 text-yellow-600">{plan.expiringCount}</td>
                  <td className="p-2">{Math.round(plan.avgDuration || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h4 className="font-semibold mb-3">Monthly Trend</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {monthlyTrend.slice(-6).map((month, idx) => (
            <div key={idx} className="bg-gray-50 p-4 rounded-lg">
              <div className="font-medium">
                {new Date(
                  month._id.year,
                  month._id.month - 1
                ).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                })}
              </div>
              <div className="text-lg font-bold text-blue-600">
                {month.count}
              </div>
              <div className="text-xs text-gray-600">
                Plans: {month.plans.join(", ")}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AnalyticsReportView({ data }) {
  const { planMetrics, planComparison } = data;

  return (
    <div className="space-y-6">
      <div>
        <h4 className="font-semibold mb-3">Plan Performance Metrics</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Clients</th>
                <th className="p-2 text-left">Revenue</th>
                <th className="p-2 text-left">Avg Price</th>
                <th className="p-2 text-left">Active Rate</th>
                <th className="p-2 text-left">Churn Rate</th>
              </tr>
            </thead>
            <tbody>
              {planMetrics.map((plan, idx) => (
                <tr key={idx} className="border-t">
                  <td className="p-2 font-medium">{plan._id}</td>
                  <td className="p-2">{plan.totalClients}</td>
                  <td className="p-2">
                    ${(plan.totalRevenue || 0).toLocaleString()}
                  </td>
                  <td className="p-2">${Math.round(plan.avgPrice || 0)}</td>
                  <td className="p-2">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        (plan.conversionRate || 0) > 0.8
                          ? "bg-green-100 text-green-800"
                          : (plan.conversionRate || 0) > 0.6
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {Math.round((plan.conversionRate || 0) * 100)}%
                    </span>
                  </td>
                  <td className="p-2">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        (plan.churnRate || 0) < 0.2
                          ? "bg-green-100 text-green-800"
                          : (plan.churnRate || 0) < 0.4
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {Math.round((plan.churnRate || 0) * 100)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h4 className="font-semibold mb-3">Plan Comparison</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {planComparison.map((plan, idx) => (
            <div
              key={idx}
              className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-lg border"
            >
              <div className="font-medium text-lg">{plan._id}</div>
              <div className="space-y-2 mt-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Clients:</span>
                  <span className="font-medium">{plan.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Avg Price:</span>
                  <span className="font-medium">
                    ${Math.round(plan.avgPrice || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Revenue:</span>
                  <span className="font-medium text-green-600">
                    ${(plan.totalRevenue || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
