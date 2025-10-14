import React, { useState, useEffect } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import { ConditionalRender, AccessLevelGate } from "../../components/ConditionalRender";
import { LoadingStates } from "../../components/LoadingStates";
import { StandardPageLayout } from "../../components/StandardPageLayout";
import { StandardButton } from "../../components/StandardButton";
import { ResponsiveTable } from "../../components/ResponsiveTable";
import { PermissionButton } from "../../components/PermissionButton";
import LeadForm from "../../components/LeadForm";
import { LeadStatusBadge } from "../../components/LeadStatusBadge";
import { LeadFilters } from "../../components/LeadFilters";
import LeadConversionModal from "../../components/LeadConversionModal";
import LeadNotesModal from "../../components/LeadNotesModal";
import LeadsAnalyticsDashboard from "../../components/LeadsAnalyticsDashboard";
import LeadFollowUpReminders from "../../components/LeadFollowUpReminders";
import AdvancedLeadAnalytics from "../../components/AdvancedLeadAnalytics";
import { apiClient } from "../../api/client";
import { AccessibleErrorBoundary } from "../../components/AccessibilityComponents";
import AccessDenied from "../../components/AccessDenied";

const AdminLeads = () => {
  const { hasPerm } = usePermissions();
  const [activeTab, setActiveTab] = useState("leads");
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [showConversionModal, setShowConversionModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showAdvancedAnalytics, setShowAdvancedAnalytics] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [filters, setFilters] = useState({
    status: "",
    assignedTo: "",
    source: "",
    priority: "",
    search: "",
    startDate: "",
    endDate: "",
  });
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // Fetch leads
  const fetchLeads = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
      });

      const response = await apiClient.get(`/leads?${queryParams}`);
      setLeads(response.data.data);
      setPagination(response.data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  // Avoid unstable function dependency causing re-fetch loops
  const canViewLeads = hasPerm("leads-view");
  useEffect(() => {
    if (!canViewLeads) return;
    fetchLeads();
    // Only re-run when actual filter/pagination values change or permission flips
  }, [pagination.page, pagination.limit, filters, sortBy, sortOrder, canViewLeads]);

  // Handle lead creation/update
  const handleSaveLead = async (leadData) => {
    try {
      if (editingLead) {
        await apiClient.put(`/leads/${editingLead._id}`, leadData);
      } else {
        await apiClient.post("/leads", leadData);
      }

      setShowForm(false);
      setEditingLead(null);
      fetchLeads();
    } catch (err) {
      throw new Error(err.response?.data?.message || "Failed to save lead");
    }
  };

  // Handle lead deletion
  const handleDeleteLead = async (leadId) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) {
      return;
    }

    try {
      await apiClient.delete(`/leads/${leadId}`);
      fetchLeads();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete lead");
    }
  };

  // Handle status update
  const handleStatusUpdate = async (leadId, newStatus, lostReason = null) => {
    try {
      const updateData = { status: newStatus };
      if (lostReason) updateData.lostReason = lostReason;

      await apiClient.put(`/leads/${leadId}`, updateData);
      fetchLeads();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update lead status");
    }
  };

  // Handle lead conversion
  const handleConvertLead = async (leadId, clientData) => {
    try {
      await apiClient.post(`/leads/${leadId}/convert`, { clientData });
      setShowConversionModal(false);
      setSelectedLead(null);
      fetchLeads();
    } catch (err) {
      throw new Error(err.response?.data?.message || "Failed to convert lead");
    }
  };

  // Handle add note
  const handleAddNote = async (leadId, content) => {
    try {
      await apiClient.post(`/leads/${leadId}/notes`, { content });
      fetchLeads();
    } catch (err) {
      throw new Error(err.response?.data?.message || "Failed to add note");
    }
  };

  // Table columns
  const columns = [
    {
      key: "companyName",
      label: "Company",
      sortable: true,
      render: (lead) => (
        <div>
          <div className="font-medium text-gray-900">{lead.companyName}</div>
          <div className="text-sm text-gray-500">{lead.contactPerson}</div>
        </div>
      ),
    },
    {
      key: "email",
      label: "Contact",
      render: (lead) => (
        <div>
          <div className="text-sm text-gray-900">{lead.email}</div>
          <div className="text-sm text-gray-500">{lead.phone}</div>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (lead) => <LeadStatusBadge status={lead.status} />,
    },
    {
      key: "source",
      label: "Source",
      sortable: true,
      render: (lead) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {lead.source?.replace("_", " ").toUpperCase()}
        </span>
      ),
    },
    {
      key: "assignedTo",
      label: "Assigned To",
      render: (lead) => lead.assignedTo?.name || "Unassigned",
    },
    {
      key: "estimatedValue",
      label: "Value",
      sortable: true,
      render: (lead) =>
        lead.estimatedValue ? `$${lead.estimatedValue.toLocaleString()}` : "-",
    },
    {
      key: "followUpDate",
      label: "Follow Up",
      sortable: true,
      render: (lead) => {
        if (!lead.followUpDate) return "-";
        const date = new Date(lead.followUpDate);
        const isOverdue = date < new Date();
        return (
          <span
            className={`text-sm ${
              isOverdue ? "text-red-600 font-medium" : "text-gray-600"
            }`}
          >
            {date.toLocaleDateString()}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      render: (lead) => (
        <div className="flex space-x-2">
          <PermissionButton
            permission="leads-edit"
            onClick={() => {
              setEditingLead(lead);
              setShowForm(true);
            }}
            size="sm"
            variant="outline"
          >
            Edit
          </PermissionButton>

          <PermissionButton
            permission="leads-edit"
            onClick={() => {
              setSelectedLead(lead);
              setShowNotesModal(true);
            }}
            size="sm"
            variant="outline"
          >
            Notes
          </PermissionButton>

          {lead.status !== "converted" && lead.status !== "lost" && (
            <PermissionButton
              permission="leads-edit"
              onClick={() => {
                setSelectedLead(lead);
                setShowConversionModal(true);
              }}
              size="sm"
              variant="success"
            >
              Convert
            </PermissionButton>
          )}

          <PermissionButton
            permission="leads-delete"
            onClick={() => handleDeleteLead(lead._id)}
            size="sm"
            variant="danger"
          >
            Delete
          </PermissionButton>
        </div>
      ),
    },
  ];

  if (!hasPerm("leads-view")) {
    return (
      <StandardPageLayout title="Access Denied">
        <div className="text-center py-12">
          <p className="text-gray-500">
            You don't have permission to view leads.
          </p>
        </div>
      </StandardPageLayout>
    );
  }

  return (
    <StandardPageLayout
      title="Leads Management"
      action={
        activeTab === "leads" && (
          <ConditionalRender permission="leads-add">
            <StandardButton
              onClick={() => {
                setEditingLead(null);
                setShowForm(true);
              }}
            >
              Add Lead
            </StandardButton>
          </ConditionalRender>
        )
      }
    >
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("leads")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "leads"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Leads List
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "analytics"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Analytics & Reports
            </button>
          </nav>
        </div>

        {/* Quick Actions */}
        {activeTab === "leads" && (
          <div className="mt-4 flex space-x-3">
            <StandardButton
              variant="outline"
              size="sm"
              onClick={() => setShowFollowUpModal(true)}
            >
              Follow-up Reminders
            </StandardButton>
            <StandardButton
              variant="outline"
              size="sm"
              onClick={() => setShowAdvancedAnalytics(true)}
            >
              Advanced Analytics
            </StandardButton>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === "leads" ? (
        <>
          {/* Filters */}
          <LeadFilters
            filters={filters}
            onFiltersChange={setFilters}
            onClearFilters={() =>
              setFilters({
                status: "",
                assignedTo: "",
                source: "",
                priority: "",
                search: "",
                startDate: "",
                endDate: "",
              })
            }
          />

          {/* Leads Table */}
          {loading ? (
            <LoadingStates.LoadingSpinner />
          ) : (
            <ResponsiveTable
              data={leads}
              columns={columns}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={(column, order) => {
                setSortBy(column);
                setSortOrder(order);
              }}
              pagination={pagination}
              onPageChange={(page) =>
                setPagination((prev) => ({ ...prev, page }))
              }
              onLimitChange={(limit) =>
                setPagination((prev) => ({ ...prev, limit, page: 1 }))
              }
            />
          )}
        </>
      ) : (
        <AccessLevelGate
          resource="leads"
          minLevel={["team", "all"]}
          fallback={<AccessDenied resource="leads" action="view" />}
        >
          <AccessibleErrorBoundary fallback={<div className="p-4 bg-red-50 border border-red-200 rounded">Failed to load analytics. Please try again.</div>}>
            <LeadsAnalyticsDashboard />
          </AccessibleErrorBoundary>
        </AccessLevelGate>
      )}

      {/* Lead Form Modal */}
      {showForm && (
        <LeadForm
          lead={editingLead}
          onSave={handleSaveLead}
          onCancel={() => {
            setShowForm(false);
            setEditingLead(null);
          }}
        />
      )}

      {/* Lead Conversion Modal */}
      {showConversionModal && selectedLead && (
        <LeadConversionModal
          lead={selectedLead}
          onConvert={handleConvertLead}
          onCancel={() => {
            setShowConversionModal(false);
            setSelectedLead(null);
          }}
        />
      )}

      {/* Lead Notes Modal */}
      {showNotesModal && selectedLead && (
        <LeadNotesModal
          lead={selectedLead}
          onAddNote={handleAddNote}
          onClose={() => {
            setShowNotesModal(false);
            setSelectedLead(null);
          }}
        />
      )}

      {/* Follow-up Reminders Modal */}
      {showFollowUpModal && (
        <LeadFollowUpReminders onClose={() => setShowFollowUpModal(false)} />
      )}

      {/* Advanced Analytics Modal */}
      {showAdvancedAnalytics && (
        <AdvancedLeadAnalytics
          onClose={() => setShowAdvancedAnalytics(false)}
        />
      )}
    </StandardPageLayout>
  );
};

export default AdminLeads;
