import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Plus, X, FileText, Clock, Upload } from "lucide-react";
import { useToast } from "../hooks/useToast";
import client from "../api/client";

const ManualReportForm = ({ onSubmitSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    workDescription: "",
    hoursWorked: "",
    additionalTasks: [],
  });

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    hoursSpent: "",
    status: "completed",
  });

  const [attachments, setAttachments] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { toast } = useToast();

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleNewTaskChange = (field, value) => {
    setNewTask((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addTask = () => {
    if (!newTask.title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a task title",
        variant: "destructive",
      });
      return;
    }

    setFormData((prev) => ({
      ...prev,
      additionalTasks: [
        ...prev.additionalTasks,
        { ...newTask, id: Date.now() },
      ],
    }));

    setNewTask({
      title: "",
      description: "",
      hoursSpent: "",
      status: "completed",
    });
  };

  const removeTask = (taskId) => {
    setFormData((prev) => ({
      ...prev,
      additionalTasks: prev.additionalTasks.filter(
        (task) => task.id !== taskId
      ),
    }));
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    setAttachments((prev) => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a report title",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.workDescription.trim()) {
      toast({
        title: "Error",
        description: "Please describe the work performed",
        variant: "destructive",
      });
      return false;
    }

    if (formData.additionalTasks.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one additional task",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      // For now, we'll submit without file uploads
      // In a real implementation, you'd handle file uploads separately
      const reportData = {
        ...formData,
        attachments: attachments.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
        })),
      };

      const response = await client.post("/api/reports/manual", reportData);

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Manual report submitted for approval",
        });

        if (onSubmitSuccess) {
          onSubmitSuccess(response.data.data);
        }

        // Reset form
        setFormData({
          title: "",
          description: "",
          workDescription: "",
          hoursWorked: "",
          additionalTasks: [],
        });
        setAttachments([]);
      }
    } catch (error) {
      console.error("Error submitting manual report:", error);
      toast({
        title: "Error",
        description: "Failed to submit manual report",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTotalHours = () => {
    const mainHours = parseFloat(formData.hoursWorked) || 0;
    const taskHours = formData.additionalTasks.reduce((sum, task) => {
      return sum + (parseFloat(task.hoursSpent) || 0);
    }, 0);
    return mainHours + taskHours;
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center">
          <FileText className="mr-2 h-5 w-5" />
          Submit Manual Report
        </CardTitle>
        <p className="text-sm text-gray-600">
          Submit additional work that wasn't tracked in the regular task system
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Report Title *
              </label>
              <Input
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Enter report title"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">
                Total Hours Worked
              </label>
              <Input
                type="number"
                step="0.5"
                value={formData.hoursWorked}
                onChange={(e) =>
                  handleInputChange("hoursWorked", e.target.value)
                }
                placeholder="0.0"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-sm font-medium mb-1 block">
              Report Description
            </label>
            <Textarea
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Brief description of this report"
              rows={2}
            />
          </div>

          {/* Work Description */}
          <div>
            <label className="text-sm font-medium mb-1 block">
              Work Description *
            </label>
            <Textarea
              value={formData.workDescription}
              onChange={(e) =>
                handleInputChange("workDescription", e.target.value)
              }
              placeholder="Describe the work you performed in detail"
              rows={4}
              required
            />
          </div>

          {/* Additional Tasks */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Additional Tasks *
            </label>

            {/* Add New Task */}
            <Card className="mb-4">
              <CardContent className="p-4">
                <h4 className="font-medium mb-3">Add Task</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Input
                    value={newTask.title}
                    onChange={(e) =>
                      handleNewTaskChange("title", e.target.value)
                    }
                    placeholder="Task title"
                  />
                  <Input
                    value={newTask.description}
                    onChange={(e) =>
                      handleNewTaskChange("description", e.target.value)
                    }
                    placeholder="Task description"
                  />
                  <Input
                    type="number"
                    step="0.5"
                    value={newTask.hoursSpent}
                    onChange={(e) =>
                      handleNewTaskChange("hoursSpent", e.target.value)
                    }
                    placeholder="Hours spent"
                  />
                  <Button type="button" onClick={addTask} className="w-full">
                    <Plus className="mr-1 h-4 w-4" />
                    Add Task
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Task List */}
            {formData.additionalTasks.length > 0 && (
              <div className="space-y-2">
                {formData.additionalTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 border rounded-lg bg-gray-50"
                  >
                    <div className="flex-1">
                      <h5 className="font-medium">{task.title}</h5>
                      {task.description && (
                        <p className="text-sm text-gray-600">
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center space-x-4 mt-1">
                        <Badge variant="outline">
                          <Clock className="mr-1 h-3 w-3" />
                          {task.hoursSpent || 0}h
                        </Badge>
                        <Badge variant="default">{task.status}</Badge>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeTask(task.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* File Attachments */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Attachments (Optional)
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm text-gray-600">Click to upload files</p>
                <p className="text-xs text-gray-500">
                  PDF, DOC, DOCX, JPG, PNG up to 10MB
                </p>
              </label>
            </div>

            {/* Attachment List */}
            {attachments.length > 0 && (
              <div className="mt-3 space-y-2">
                {attachments.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 border rounded"
                  >
                    <div className="flex items-center">
                      <FileText className="mr-2 h-4 w-4" />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-gray-500 ml-2">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeAttachment(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Summary */}
          <Card className="bg-blue-50">
            <CardContent className="p-4">
              <h4 className="font-medium mb-2">Report Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Total Tasks</p>
                  <p className="font-medium">
                    {formData.additionalTasks.length}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Total Hours</p>
                  <p className="font-medium">{getTotalHours().toFixed(1)}h</p>
                </div>
                <div>
                  <p className="text-gray-600">Attachments</p>
                  <p className="font-medium">{attachments.length}</p>
                </div>
                <div>
                  <p className="text-gray-600">Status</p>
                  <Badge variant="outline">Pending Approval</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit for Approval"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ManualReportForm;
