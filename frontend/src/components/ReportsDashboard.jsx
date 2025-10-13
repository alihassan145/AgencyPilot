import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  FileText,
  Download,
  Calendar,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Filter,
  Share2,
} from "lucide-react";
import ReportFilters from "./ReportFilters";
import { useToast } from "../hooks/useToast";
import client from "../api/client";

const ReportsDashboard = () => {
  const [reports, setReports] = useState([]);
  const [filteredData, setFilteredData] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    recentReports: [],
    pendingReports: [],
    statistics: {},
  });
  const [currentFilters, setCurrentFilters] = useState({});
  const [selectedDataSource, setSelectedDataSource] = useState("tasks");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  const { toast } = useToast();

  useEffect(() => {
    loadDashboardData();
    loadReports();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await client.get("/api/reports/dashboard");
      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    }
  };

  const loadReports = async (filters = {}) => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams(filters).toString();
      const response = await client.get(`/api/reports?${params}`);
      if (response.data.success) {
        setReports(response.data.data);
      }
    } catch (error) {
      console.error("Error loading reports:", error);
      toast({
        title: "Error",
        description: "Failed to load reports",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFiltersChange = (filters) => {
    setCurrentFilters(filters);
  };

  const handleGenerateReport = async (filters) => {
    try {
      setIsLoading(true);
      const response = await client.post("/api/reports/advanced-filter", {
        dataSource: selectedDataSource,
        filters,
        page: 1,
        limit: 50,
      });

      if (response.data.success) {
        setFilteredData(response.data.data);
        setActiveTab("results");
        toast({
          title: "Success",
          description: "Report generated successfully",
        });
      }
    } catch (error) {
      console.error("Error generating report:", error);
      toast({
        title: "Error",
        description: "Failed to generate report",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportReport = async (filters, format = "pdf") => {
    try {
      setIsLoading(true);

      // First generate the report
      const reportResponse = await client.post("/api/reports/generate", {
        title: `${selectedDataSource} Report - ${new Date().toLocaleDateString()}`,
        type: selectedDataSource,
        dataSource: selectedDataSource,
        filters,
        exportFormat: format,
      });

      if (reportResponse.data.success) {
        const reportId = reportResponse.data.data._id;

        // Then export it
        const exportResponse = await client.get(
          `/api/reports/${reportId}/export?format=${format}`
        );

        if (exportResponse.data.success) {
          toast({
            title: "Success",
            description: `Report exported as ${format.toUpperCase()}`,
          });

          // Here you would typically trigger a download
          // For now, we'll just show the success message
        }
      }
    } catch (error) {
      console.error("Error exporting report:", error);
      toast({
        title: "Error",
        description: "Failed to export report",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const approveReport = async (reportId, approved, rejectionReason = "") => {
    try {
      const response = await client.put(`/api/reports/${reportId}/approve`, {
        approved,
        rejectionReason,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: approved
            ? "Report approved successfully"
            : "Report rejected",
        });
        loadDashboardData();
      }
    } catch (error) {
      console.error("Error approving report:", error);
      toast({
        title: "Error",
        description: "Failed to process report approval",
        variant: "destructive",
      });
    }
  };

  const shareReport = async (reportId, userIds, visibility) => {
    try {
      const response = await client.post(`/api/reports/${reportId}/share`, {
        userIds,
        visibility,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Report shared successfully",
        });
      }
    } catch (error) {
      console.error("Error sharing report:", error);
      toast({
        title: "Error",
        description: "Failed to share report",
        variant: "destructive",
      });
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
        icon: AlertCircle,
        color: "text-red-600",
      },
      auto_approved: {
        variant: "secondary",
        icon: CheckCircle,
        color: "text-blue-600",
      },
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center">
        <Icon className="mr-1 h-3 w-3" />
        {status.replace("_", " ").toUpperCase()}
      </Badge>
    );
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Reports</p>
                <p className="text-2xl font-bold">
                  {dashboardData.statistics.total || 0}
                </p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Approval</p>
                <p className="text-2xl font-bold">
                  {dashboardData.statistics.pending || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Approved</p>
                <p className="text-2xl font-bold">
                  {dashboardData.statistics.approved || 0}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">My Reports</p>
                <p className="text-2xl font-bold">
                  {dashboardData.statistics.mine || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {dashboardData.recentReports.map((report) => (
              <div
                key={report._id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex-1">
                  <h4 className="font-medium">{report.title}</h4>
                  <p className="text-sm text-gray-600">
                    By {report.generatedBy.name} •{" "}
                    {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(report.approvalStatus)}
                  <Button size="sm" variant="outline">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Approvals */}
      {dashboardData.pendingReports.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Approvals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardData.pendingReports.map((report) => (
                <div
                  key={report._id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{report.title}</h4>
                    <p className="text-sm text-gray-600">
                      Submitted by {report.generatedBy.name} •{" "}
                      {new Date(report.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      onClick={() => approveReport(report._id, true)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => approveReport(report._id, false)}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderResults = () => {
    if (!filteredData) {
      return (
        <div className="text-center py-8">
          <p className="text-gray-600">
            No results to display. Generate a report to see data here.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Statistics */}
        <Card>
          <CardHeader>
            <CardTitle>Report Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(filteredData.summary).map(([key, value]) => (
                <div key={key} className="text-center">
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="text-sm text-gray-600 capitalize">
                    {key.replace(/([A-Z])/g, " $1")}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Results Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Results ({filteredData.pagination.total})
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportReport(currentFilters, "csv")}
                >
                  Export CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportReport(currentFilters, "pdf")}
                >
                  Export PDF
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    {selectedDataSource === "tasks" && (
                      <>
                        <th className="border border-gray-300 p-2 text-left">
                          Title
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Assigned To
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Client
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Status
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Due Date
                        </th>
                      </>
                    )}
                    {selectedDataSource === "attendance" && (
                      <>
                        <th className="border border-gray-300 p-2 text-left">
                          Employee
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Date
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Check In
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Check Out
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Hours
                        </th>
                        <th className="border border-gray-300 p-2 text-left">
                          Status
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredData.results.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      {selectedDataSource === "tasks" && (
                        <>
                          <td className="border border-gray-300 p-2">
                            {item.title}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.assignedTo?.name}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.client?.companyName}
                          </td>
                          <td className="border border-gray-300 p-2">
                            <Badge
                              variant={
                                item.status === "completed"
                                  ? "default"
                                  : "outline"
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.dueDate
                              ? new Date(item.dueDate).toLocaleDateString()
                              : "N/A"}
                          </td>
                        </>
                      )}
                      {selectedDataSource === "attendance" && (
                        <>
                          <td className="border border-gray-300 p-2">
                            {item.user?.name}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {new Date(item.date).toLocaleDateString()}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.checkIn
                              ? new Date(item.checkIn).toLocaleTimeString()
                              : "N/A"}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.checkOut
                              ? new Date(item.checkOut).toLocaleTimeString()
                              : "N/A"}
                          </td>
                          <td className="border border-gray-300 p-2">
                            {item.workingHours || 0}h
                          </td>
                          <td className="border border-gray-300 p-2">
                            <Badge
                              variant={
                                item.status === "present"
                                  ? "default"
                                  : "destructive"
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Reports Dashboard</h1>
        <p className="text-gray-600">Generate, manage, and analyze reports</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="generate">Generate Report</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="manage">Manage Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">{renderDashboard()}</TabsContent>

        <TabsContent value="generate">
          <div className="space-y-6">
            {/* Data Source Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Select Data Source</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {["tasks", "attendance", "leaves", "clients", "users"].map(
                    (source) => (
                      <Button
                        key={source}
                        variant={
                          selectedDataSource === source ? "default" : "outline"
                        }
                        onClick={() => setSelectedDataSource(source)}
                        className="capitalize"
                      >
                        {source}
                      </Button>
                    )
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Filters */}
            <ReportFilters
              dataSource={selectedDataSource}
              onFiltersChange={handleFiltersChange}
              onGenerateReport={handleGenerateReport}
              onExportReport={handleExportReport}
            />
          </div>
        </TabsContent>

        <TabsContent value="results">{renderResults()}</TabsContent>

        <TabsContent value="manage">
          <Card>
            <CardHeader>
              <CardTitle>All Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report._id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <h4 className="font-medium">{report.title}</h4>
                      <p className="text-sm text-gray-600">
                        {report.type} • By {report.generatedBy?.name} •{" "}
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(report.approvalStatus)}
                      <Button size="sm" variant="outline">
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ReportsDashboard;
