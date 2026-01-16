import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CircularProgress, Alert } from '@mui/material';

const VLOG = ({ apiBase = import.meta.env.VITE_BACKEND_API_URL }) => {
  const [visitors, setVisitors] = useState([]);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const token = () => localStorage.getItem("authToken");

  useEffect(() => {
    fetchVisitorLogs();
  }, []);

  const fetchVisitorLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${apiBase}/sg/visitor-logs`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const data = res.data?.data ?? [];
      setVisitors(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch visitor logs error:", err);
      setError(err.response?.data?.message || "Failed to fetch visitor logs");
    } finally {
      setLoading(false);
    }
  };

  const toggleVisitorStatus = async (visitor) => {
    setProcessingId(visitor.visitor_id);
    try {
      if (visitor.check_in_status === 'checked_in') {
        // Check out
        await axios.post(
          `${apiBase}/sg/visitor/check-out`,
          { visitor_id: visitor.visitor_id },
          { headers: { Authorization: `Bearer ${token()}` } }
        );
        setSuccessMessage(`${visitor.name} checked out successfully`);
      } else {
        // Check in
        await axios.post(
          `${apiBase}/sg/visitor/check-in`,
          { visitor_id: visitor.visitor_id },
          { headers: { Authorization: `Bearer ${token()}` } }
        );
        setSuccessMessage(`${visitor.name} checked in successfully`);
      }
      // Refresh logs
      await fetchVisitorLogs();
      if (selectedVisitor?.visitor_id === visitor.visitor_id) {
        setSelectedVisitor(null);
      }
    } catch (err) {
      console.error("Toggle status error:", err);
      setError(err.response?.data?.message || "Failed to update visitor status");
    } finally {
      setProcessingId(null);
    }
  };

  const handleShowInfo = (visitor) => {
    setSelectedVisitor(visitor);
  };

  const handleCloseModal = () => {
    setSelectedVisitor(null);
  };

  const stats = {
    total: visitors.length,
    checkedIn: visitors.filter(v => v.check_in_status === 'checked_in').length,
    checkedOut: visitors.filter(v => v.check_in_status === 'checked_out').length
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-2xl font-semibold text-gray-800">Visitor Management System</h1>
        <p className="text-sm text-gray-500 mt-1">Track and manage visitor check-ins and check-outs</p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mx-6 mt-4">
          <Alert severity="error">
            {error}
            <button 
              onClick={fetchVisitorLogs}
              className="ml-4 underline font-medium hover:no-underline"
            >
              Retry
            </button>
          </Alert>
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="mx-6 mt-4">
          <Alert severity="success" onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <CircularProgress sx={{ mb: 2 }} />
            <p className="text-gray-600">Loading visitor logs...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats Bar */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex gap-8">
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Total Visitors</div>
                <div className="text-2xl font-semibold text-gray-800 mt-1">{stats.total}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Checked In</div>
                <div className="text-2xl font-semibold text-gray-800 mt-1">{stats.checkedIn}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Checked Out</div>
                <div className="text-2xl font-semibold text-gray-800 mt-1">{stats.checkedOut}</div>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="p-6">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Visitor Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Company</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Check-In Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {visitors.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                        No visitors logged yet
                      </td>
                    </tr>
                  ) : (
                    visitors.map((visitor) => (
                      <tr key={visitor.visitor_id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleShowInfo(visitor)}
                            className="text-gray-900 font-medium hover:text-blue-600 transition-colors"
                          >
                            {visitor.name}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{visitor.visitor_type || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{visitor.company_name || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{visitor.phone || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {visitor.check_in_time ? new Date(visitor.check_in_time).toLocaleString() : 'Not checked in'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${
                            visitor.check_in_status === 'checked_in'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                              : 'bg-gray-100 text-gray-700 border border-gray-300'
                          }`}>
                            {visitor.check_in_status === 'checked_in' ? 'Checked In' : 'Checked Out'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => toggleVisitorStatus(visitor)}
                            disabled={processingId === visitor.visitor_id}
                            className={`px-4 py-2 text-sm font-medium rounded border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              visitor.check_in_status === 'checked_in'
                                ? 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                            }`}
                          >
                            {processingId === visitor.visitor_id ? (
                              <span className="flex items-center gap-2">
                                <CircularProgress size={16} color="inherit" />
                                Processing...
                              </span>
                            ) : (
                              visitor.check_in_status === 'checked_in' ? 'Check Out' : 'Check In'
                            )}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Visitor Info Modal */}
      {selectedVisitor && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(4px)', backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
          onClick={handleCloseModal}
        >
          <div 
            className="bg-white rounded-lg shadow-2xl w-full max-w-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">Visitor Details</h3>
              <button 
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none focus:outline-none"
              >
                ×
              </button>
            </div>
            
            <div className="px-6 py-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Name</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.name}</p>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Status</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${
                    selectedVisitor.check_in_status === 'checked_in'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'bg-gray-100 text-gray-700 border border-gray-300'
                  }`}>
                    {selectedVisitor.check_in_status === 'checked_in' ? 'Checked In' : 'Checked Out'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Visitor Type</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.visitor_type || 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Company</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.company_name || 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Phone</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.phone || 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Email</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.email || 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Check-In Time</label>
                  <p className="text-sm text-gray-900">
                    {selectedVisitor.check_in_time ? new Date(selectedVisitor.check_in_time).toLocaleString() : 'Not checked in'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Check-Out Time</label>
                  <p className="text-sm text-gray-900">
                    {selectedVisitor.check_out_time ? new Date(selectedVisitor.check_out_time).toLocaleString() : 'Not checked out'}
                  </p>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">ID Proof Type</label>
                  <p className="text-sm text-gray-900">{selectedVisitor.id_proof_type || 'N/A'}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => toggleVisitorStatus(selectedVisitor)}
                disabled={processingId === selectedVisitor.visitor_id}
                className={`px-4 py-2 text-sm font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedVisitor.check_in_status === 'checked_in'
                    ? 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    : 'bg-blue-600 text-white border border-blue-600 hover:bg-blue-700'
                }`}
              >
                {processingId === selectedVisitor.visitor_id ? 'Processing...' : (selectedVisitor.check_in_status === 'checked_in' ? 'Check Out' : 'Check In')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VLOG;