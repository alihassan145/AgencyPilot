import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { DatePicker } from "./ui/date-picker";
import { Badge } from "./ui/badge";
import { X, Filter, Save, Calendar, Download } from "lucide-react";
import { useToast } from "../hooks/useToast";
import client from "../api/client";

const ReportFilters = ({
  onFiltersChange,
  onGenerateReport,
  onExportReport,
  initialFilters = {},
  dataSource = "tasks",
}) => {
  const [filters, setFilters] = useState({
    clientId: "",
    employeeId: "",
    department: "",
    status: "",
    priority: "",
    dateRange: {
      startDate: null,
      endDate: null,
    },
    searchText: "",
    ...initialFilters,
  });

  const [filterOptions, setFilterOptions] = useState({
    clients: [],
    employees: [],
    departments: [],
    reportTypes: [],
    reportStatuses: [],
    taskStatuses: [],
  });

  const [savedPresets, setSavedPresets] = useState([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetDescription, setPresetDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    loadFilterOptions();
    loadSavedPresets();
  }, []);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  const loadFilterOptions = async () => {
    try {
      const response = await client.get("/api/reports/filters");
      if (response.data.success) {
        setFilterOptions(response.data.data);
      }
    } catch (error) {
      console.error("Error loading filter options:", error);
      toast({
        title: "Error",
        description: "Failed to load filter options",
        variant: "destructive",
      });
    }
  };

  const loadSavedPresets = async () => {
    try {
      const response = await client.get("/api/reports/filters/presets");
      if (response.data.success) {
        setSavedPresets(response.data.data);
      }
    } catch (error) {
      console.error("Error loading saved presets:", error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleDateRangeChange = (field, date) => {
    setFilters((prev) => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [field]: date,
      },
    }));
  };

  const clearFilters = () => {
    setFilters({
      clientId: "",
      employeeId: "",
      department: "",
      status: "",
      priority: "",
      dateRange: {
        startDate: null,
        endDate: null,
      },
      searchText: "",
    });
  };

  const saveFilterPreset = async () => {
    if (!presetName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a preset name",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      const response = await client.post("/api/reports/filters/save", {
        name: presetName,
        description: presetDescription,
        filters,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Filter preset saved successfully",
        });
        setShowSaveDialog(false);
        setPresetName("");
        setPresetDescription("");
        loadSavedPresets();
      }
    } catch (error) {
      console.error("Error saving filter preset:", error);
      toast({
        title: "Error",
        description: "Failed to save filter preset",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadPreset = (preset) => {
    setFilters(preset.filters);
    toast({
      title: "Success",
      description: `Loaded preset: ${preset.title}`,
    });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.clientId) count++;
    if (filters.employeeId) count++;
    if (filters.department) count++;
    if (filters.status) count++;
    if (filters.priority) count++;
    if (filters.searchText) count++;
    if (filters.dateRange.startDate || filters.dateRange.endDate) count++;
    return count;
  };

  const renderFilterBadges = () => {
    const badges = [];

    if (filters.clientId) {
      const client = filterOptions.clients.find(
        (c) => c._id === filters.clientId
      );
      badges.push(
        <Badge key="client" variant="secondary" className="mr-2 mb-2">
          Client: {client?.companyName}
          <X
            className="ml-1 h-3 w-3 cursor-pointer"
            onClick={() => handleFilterChange("clientId", "")}
          />
        </Badge>
      );
    }

    if (filters.employeeId) {
      const employee = filterOptions.employees.find(
        (e) => e._id === filters.employeeId
      );
      badges.push(
        <Badge key="employee" variant="secondary" className="mr-2 mb-2">
          Employee: {employee?.name}
          <X
            className="ml-1 h-3 w-3 cursor-pointer"
            onClick={() => handleFilterChange("employeeId", "")}
          />
        </Badge>
      );
    }

    if (filters.status) {
      badges.push(
        <Badge key="status" variant="secondary" className="mr-2 mb-2">
          Status: {filters.status}
          <X
            className="ml-1 h-3 w-3 cursor-pointer"
            onClick={() => handleFilterChange("status", "")}
          />
        </Badge>
      );
    }

    if (filters.dateRange.startDate || filters.dateRange.endDate) {
      const dateText = `${
        filters.dateRange.startDate
          ? filters.dateRange.startDate.toLocaleDateString()
          : "Start"
      } - ${
        filters.dateRange.endDate
          ? filters.dateRange.endDate.toLocaleDateString()
          : "End"
      }`;
      badges.push(
        <Badge key="dateRange" variant="secondary" className="mr-2 mb-2">
          Date: {dateText}
          <X
            className="ml-1 h-3 w-3 cursor-pointer"
            onClick={() =>
              handleDateRangeChange("startDate", null) ||
              handleDateRangeChange("endDate", null)
            }
          />
        </Badge>
      );
    }

    return badges;
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            Report Filters
            {getActiveFiltersCount() > 0 && (
              <Badge variant="outline" className="ml-2">
                {getActiveFiltersCount()} active
              </Badge>
            )}
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSaveDialog(true)}
              disabled={getActiveFiltersCount() === 0}
            >
              <Save className="mr-1 h-4 w-4" />
              Save Preset
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              disabled={getActiveFiltersCount() === 0}
            >
              Clear All
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Active Filters Display */}
        {getActiveFiltersCount() > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium mb-2">Active Filters:</h4>
            <div className="flex flex-wrap">{renderFilterBadges()}</div>
          </div>
        )}

        {/* Saved Presets */}
        {savedPresets.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium mb-2">Saved Presets:</h4>
            <div className="flex flex-wrap gap-2">
              {savedPresets.map((preset) => (
                <Button
                  key={preset._id}
                  variant="outline"
                  size="sm"
                  onClick={() => loadPreset(preset)}
                  className="text-xs"
                >
                  {preset.title}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Search Text */}
          <div>
            <label className="text-sm font-medium mb-1 block">Search</label>
            <Input
              placeholder="Search by name, title..."
              value={filters.searchText}
              onChange={(e) => handleFilterChange("searchText", e.target.value)}
            />
          </div>

          {/* Client Filter */}
          <div>
            <label className="text-sm font-medium mb-1 block">Client</label>
            <Select
              value={filters.clientId}
              onValueChange={(value) => handleFilterChange("clientId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Clients</SelectItem>
                {filterOptions.clients.map((client) => (
                  <SelectItem key={client._id} value={client._id}>
                    {client.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Employee Filter */}
          <div>
            <label className="text-sm font-medium mb-1 block">Employee</label>
            <Select
              value={filters.employeeId}
              onValueChange={(value) => handleFilterChange("employeeId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Employees</SelectItem>
                {filterOptions.employees.map((employee) => (
                  <SelectItem key={employee._id} value={employee._id}>
                    {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="text-sm font-medium mb-1 block">Status</label>
            <Select
              value={filters.status}
              onValueChange={(value) => handleFilterChange("status", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Statuses</SelectItem>
                {dataSource === "tasks" &&
                  filterOptions.taskStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </SelectItem>
                  ))}
                {dataSource === "reports" &&
                  filterOptions.reportStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Start Date</label>
            <DatePicker
              selected={filters.dateRange.startDate}
              onChange={(date) => handleDateRangeChange("startDate", date)}
              placeholderText="Select start date"
              className="w-full"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">End Date</label>
            <DatePicker
              selected={filters.dateRange.endDate}
              onChange={(date) => handleDateRangeChange("endDate", date)}
              placeholderText="Select end date"
              className="w-full"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between">
          <div className="flex space-x-2">
            <Button onClick={() => onGenerateReport(filters)}>
              <Filter className="mr-2 h-4 w-4" />
              Apply Filters
            </Button>
            <Button variant="outline" onClick={() => onExportReport(filters)}>
              <Download className="mr-2 h-4 w-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Save Preset Dialog */}
        {showSaveDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-96">
              <h3 className="text-lg font-semibold mb-4">Save Filter Preset</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Preset Name
                  </label>
                  <Input
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Enter preset name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Description (Optional)
                  </label>
                  <Input
                    value={presetDescription}
                    onChange={(e) => setPresetDescription(e.target.value)}
                    placeholder="Enter description"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={() => setShowSaveDialog(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button onClick={saveFilterPreset} disabled={isLoading}>
                  {isLoading ? "Saving..." : "Save Preset"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ReportFilters;
