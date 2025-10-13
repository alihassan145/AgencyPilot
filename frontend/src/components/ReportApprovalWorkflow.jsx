import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Textarea } from "./ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  User,
  Calendar,
  MessageSquare,
  Eye,
} from "lucide-react";
import { useToast } from "../hooks/useToast";
import client from "../api/client";

const ReportApprovalWorkflow = () => {
  const [pendingReports, setPendingReports] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [approvedReports, setApprovedReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");

  const { toast } = useToast();

  useEffect(() => {
    loadPendingReports();
    loadMySubmissions();
    loadApprovedReports();
  }, []);

  const loadPendingReports = async () => {
    try {
      const response = await client.get("/api/reports/pending-approval");
      if (response.data.success) {
        setPendingReports(response.data.data);
      }
    } catch (error) {
      console.error("Error loading pending reports:", error);
    }
  };

  const loadMySubmissions = async () => {
    try {
      const response = await client.get("/api/reports/my-submissions");
      if (response.data.success) {
        setMySubmissions(response.data.data.reports);
      }
    } catch (error) {
      console.error("Error loading my submissions:", error);
    }
  };

  const loadApprovedReports = async () => {
    try {
      const response = await client.get("/api/reports/approved-dashboard");
      if (response.data.success) {
        setApprovedReports(response.data.data.reports);
      }
    } catch (error) {
      console.error("Error loading approved reports:", error);
    }
  };

  const processApproval = async (reportId, approved) => {
    if (!approved && !rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a rejection reason",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      const response = await client.put(
        `/api/reports/${reportId}/process-approval`,
        {
          approved,
          rejectionReason: approved ? "" : rejectionReason,
        }
      );

      if (response.data.success) {
        toast({
          title: "Success",
          description: approved
            ? "Report approved successfully"
            : "Report rejected",
        });

        // Refresh data
        loadPendingReports();
        loadApprovedReports();
        setSelectedReport(null);
        setRejectionReason("");
      }
    } catch (error) {
      console.error("Error processing approval:", error);
      toast({
        title: "Error",
        description: "Failed to process approval",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { variant: "outline", icon: Clock, color: "text-yellow-600" },
      approved: {
        variant: "default",
        icon: CheckCircle,
        color: "text-green-600",
      },
      rejected: {
        variant: "destructive",
        icon: XCircle,
        color: "text-red-600",
      },
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center">
        <Icon className="mr-1 h-3 w-3" />
        {status.toUpperCase()}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderReportDetails = (report) => (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{report.title}</span>
          {getStatusBadge(report.approvalStatus)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Submitted by</p>
              <p className="font-medium">{report.generatedBy?.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Submitted on</p>
              <p className="font-medium">{formatDate(report.createdAt)}</p>
            </div>
          </div>

          {/* Description */}
          {report.description && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Description</p>
              <p className="text-sm bg-gray-50 p-3 rounded">
                {report.description}
              </p>
            </div>
          )}

          {/* Work Description */}
          {report.reportData?.workDescription && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Work Description</p>
              <p className="text-sm bg-gray-50 p-3 rounded">
                {report.reportData.workDescription}
              </p>
            </div>
          )}

          {/* Additional Tasks */}
          {report.reportData?.additionalTasks &&
            report.reportData.additionalTasks.length > 0 && (
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  Additional Tasks ({report.reportData.additionalTasks.length})
                </p>
                <div className="space-y-2">
                  {report.reportData.additionalTasks.map((task, index) => (
                    <div key={index} className="border rounded p-3 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <h5 className="font-medium">{task.title}</h5>
                        <Badge variant="outline">{task.hoursSpent || 0}h</Badge>
                      </div>
                      {task.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {task.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Hours Summary */}
          <div className="bg-blue-50 p-3 rounded">
            <p className="text-sm font-medium">Hours Summary</p>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div>
                <p className="text-xs text-gray-600">Main Hours</p>
                <p className="font-medium">
                  {report.reportData?.hoursWorked || 0}h
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Task Hours</p>
                <p className="font-medium">
                  {report.reportData?.additionalTasks?.reduce(
                    (sum, task) => sum + (parseFloat(task.hoursSpent) || 0),
                    0
                  ) || 0}
                  h
                </p>
              </div>
            </div>
          </div>

          {/* Rejection Reason */}
          {report.approvalStatus === "rejected" && report.rejectionReason && (
            <div className="bg-red-50 p-3 rounded">
              <p className="text-sm font-medium text-red-800">
                Rejection Reason
              </p>
              <p className="text-sm text-red-700 mt-1">
                {report.rejectionReason}
              </p>
            </div>
          )}

          {/* Approval Info */}
          {report.approvalStatus === "approved" && report.approvedBy && (
            <div className="bg-green-50 p-3 rounded">
              <p className="text-sm font-medium text-green-800">Approved by</p>
              <p className="text-sm text-green-700">
                {report.approvedBy.name} on {formatDate(report.approvedAt)}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderPendingReports = () => (
    <div className="space-y-4">
      {pendingReports.length === 0 ? (
        <div className="text-center py-8">
          <Clock className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">No reports pending approval</p>
        </div>
      ) : (
        pendingReports.map((report) => (
          <Card
            key={report._id}
            className="cursor-pointer hover:shadow-md transition-shadow"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{report.title}</h4>
                  <p className="text-sm text-gray-600">
                    By {report.generatedBy?.name} •{" "}
                    {formatDate(report.createdAt)}
                  </p>
                  <div className="flex items-center space-x-4 mt-2">
                    <Badge variant="outline">
                      {report.reportData?.additionalTasks?.length || 0} tasks
                    </Badge>
                    <Badge variant="outline">
                      {(parseFloat(report.reportData?.hoursWorked) || 0) +
                        (report.reportData?.additionalTasks?.reduce(
                          (sum, task) =>
                            sum + (parseFloat(task.hoursSpent) || 0),
                          0
                        ) || 0)}
                      h total
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSelectedReport(
                        selectedReport?._id === report._id ? null : report
                      )
                    }
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => processApproval(report._id, true)}
                    disabled={isProcessing}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="mr-1 h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedReport(report)}
                    disabled={isProcessing}
                  >
                    <XCircle className="mr-1 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {/* Rejection Modal */}
      {selectedReport && selectedReport.approvalStatus === "pending" && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-800">Reject Report</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm">
                You are about to reject the report:{" "}
                <strong>{selectedReport.title}</strong>
              </p>
              <div>
                <label className="text-sm font-medium mb-1 block">
                  Rejection Reason *
                </label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Please provide a clear reason for rejection"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedReport(null);
                    setRejectionReason("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => processApproval(selectedReport._id, false)}
                  disabled={isProcessing || !rejectionReason.trim()}
                >
                  {isProcessing ? "Rejecting..." : "Reject Report"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Details */}
      {selectedReport &&
        selectedReport.approvalStatus === "pending" &&
        !rejectionReason &&
        renderReportDetails(selectedReport)}
    </div>
  );

  const renderMySubmissions = () => (
    <div className="space-y-4">
      {mySubmissions.length === 0 ? (
        <div className="text-center py-8">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">No manual reports submitted</p>
        </div>
      ) : (
        mySubmissions.map((report) => (
          <Card key={report._id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{report.title}</h4>
                  <p className="text-sm text-gray-600">
                    Submitted on {formatDate(report.createdAt)}
                  </p>
                  {report.approvedBy && (
                    <p className="text-sm text-gray-600">
                      {report.approvalStatus === "approved"
                        ? "Approved"
                        : "Rejected"}{" "}
                      by {report.approvedBy.name}
                    </p>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(report.approvalStatus)}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSelectedReport(
                        selectedReport?._id === report._id ? null : report
                      )
                    }
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {/* Report Details */}
      {selectedReport && renderReportDetails(selectedReport)}
    </div>
  );

  const renderApprovedReports = () => (
    <div className="space-y-4">
      {approvedReports.length === 0 ? (
        <div className="text-center py-8">
          <CheckCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">No approved reports to display</p>
        </div>
      ) : (
        approvedReports.map((report) => (
          <Card key={report._id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{report.title}</h4>
                  <p className="text-sm text-gray-600">
                    By {report.generatedBy?.name} • Approved by{" "}
                    {report.approvedBy?.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {formatDate(report.approvedAt || report.createdAt)}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(report.approvalStatus)}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSelectedReport(
                        selectedReport?._id === report._id ? null : report
                      )
                    }
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {/* Report Details */}
      {selectedReport && renderReportDetails(selectedReport)}
    </div>
  );

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Report Approval Workflow</h1>
        <p className="text-gray-600">
          Manage manual report submissions and approvals
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="pending" className="flex items-center">
            <Clock className="mr-2 h-4 w-4" />
            Pending Approval ({pendingReports.length})
          </TabsTrigger>
          <TabsTrigger value="submissions" className="flex items-center">
            <User className="mr-2 h-4 w-4" />
            My Submissions ({mySubmissions.length})
          </TabsTrigger>
          <TabsTrigger value="approved" className="flex items-center">
            <CheckCircle className="mr-2 h-4 w-4" />
            Approved Reports ({approvedReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">{renderPendingReports()}</TabsContent>

        <TabsContent value="submissions">{renderMySubmissions()}</TabsContent>

        <TabsContent value="approved">{renderApprovedReports()}</TabsContent>
      </Tabs>
    </div>
  );
};

export default ReportApprovalWorkflow;
