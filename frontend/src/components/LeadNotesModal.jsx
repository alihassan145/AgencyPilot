import React, { useState } from "react";
import { StandardForm } from "./StandardForm";
import { StandardButton } from "./StandardButton";

const LeadNotesModal = ({ lead, onAddNote, onClose }) => {
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newNote.trim()) {
      setError("Note content is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onAddNote(lead._id, newNote.trim());
      setNewNote("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-3xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Lead Notes - {lead.companyName}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Lead Info */}
          <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-md">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p>
                  <strong>Contact Person:</strong> {lead.contactPerson}
                </p>
                <p>
                  <strong>Email:</strong> {lead.email}
                </p>
              </div>
              <div>
                <p>
                  <strong>Phone:</strong> {lead.phone}
                </p>
                <p>
                  <strong>Status:</strong>
                  <span
                    className={`ml-1 px-2 py-1 rounded text-xs ${
                      lead.status === "new"
                        ? "bg-blue-100 text-blue-800"
                        : lead.status === "contacted"
                        ? "bg-yellow-100 text-yellow-800"
                        : lead.status === "inprogress"
                        ? "bg-purple-100 text-purple-800"
                        : lead.status === "converted"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {lead.status?.toUpperCase()}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Add New Note */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">
              Add New Note
            </h4>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <StandardForm onSubmit={handleSubmit}>
              <div className="mb-4">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your note about this lead..."
                />
              </div>

              <div className="flex justify-end">
                <StandardButton
                  type="submit"
                  loading={loading}
                  disabled={!newNote.trim()}
                >
                  Add Note
                </StandardButton>
              </div>
            </StandardForm>
          </div>

          {/* Existing Notes */}
          <div>
            <h4 className="text-md font-medium text-gray-900 mb-3">
              Notes History ({lead.notes?.length || 0})
            </h4>

            {lead.notes && lead.notes.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {lead.notes
                  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                  .map((note, index) => (
                    <div
                      key={index}
                      className="bg-white border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="text-sm font-medium text-gray-900">
                          {note.createdBy?.name || "Unknown User"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatDate(note.createdAt)}
                        </div>
                      </div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap">
                        {note.content}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <p>No notes yet</p>
                <p className="text-sm">
                  Add the first note to start tracking interactions with this
                  lead.
                </p>
              </div>
            )}
          </div>

          {/* Close Button */}
          <div className="flex justify-end mt-6">
            <StandardButton variant="outline" onClick={onClose}>
              Close
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadNotesModal;
