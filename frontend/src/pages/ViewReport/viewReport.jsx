import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAttendanceReport } from '../../services/reportService';
import { Sidebar as EventsOfficeSidebar } from '../../components/EventsOffice';
import AdminSidebar from '../../components/Admin/sidebarAdmin';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import api from '../../utils/api';

const ViewReport = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportingAll, setExportingAll] = useState(false);
  
  // Filters
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Pagination (server-side)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchReport = async (page = currentPage) => {
    setLoading(true);
    setError(null);
    
    try {
      const filters = {
        page,
        limit: pageSize
      };
      if (eventName.trim()) filters.eventName = eventName.trim();
      if (eventType) filters.eventType = eventType;
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;

      const result = await getAttendanceReport(filters);
      
      if (result.success) {
        setReportData(result.data);
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    } catch (err) {
      const errorMsg = err?.message || 'Failed to load attendance report';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchReport(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically fetch when filters change (reset to page 1)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage === 1) {
        fetchReport(1);
      } else {
        setCurrentPage(1); // This will trigger the page change effect
      }
    }, 500); // 500ms debounce
    
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventName, eventType, startDate, endDate]);

  // Fetch when page changes (but not on initial render)
  const isFirstRender = React.useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchReport(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // Fetch when pageSize changes (reset to page 1)
  const isFirstPageSizeRender = React.useRef(true);
  useEffect(() => {
    if (isFirstPageSizeRender.current) {
      isFirstPageSizeRender.current = false;
      return;
    }
    setCurrentPage(1);
    fetchReport(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSize]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    // No need to call fetchReport here anymore, it's automatic
  };

  const handleClearFilters = () => {
    setEventName('');
    setEventType('');
    setStartDate('');
    setEndDate('');
    // Page will be reset by the filter change useEffect
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const handleExportRegistrations = async (event) => {
    // Don't export conferences
    if (event.eventType === 'Conference') {
      toast.error('Export is not available for conferences');
      return;
    }

    const toastId = toast.loading('Fetching registration data...');
    
    try {
      // Fetch detailed registrations for this event
      const response = await api.get(`/reports/attendance/${event.eventId}`);
      const data = response.data;

      const activeRegistrations = (data.registrations || []).filter(r => r.status !== 'Cancelled');

      if (activeRegistrations.length === 0) {
        toast.error('No registrations found for this event', { id: toastId });
        return;
      }

      // Prepare data for Excel
      const excelData = activeRegistrations.map((reg, index) => ({
        '#': index + 1,
        'First Name': reg.firstName || 'N/A',
        'Last Name': reg.lastName || 'N/A',
        'Email': reg.email || 'N/A',
        'Role': reg.role || 'N/A',
        'Registered At': reg.registeredAt ? new Date(reg.registeredAt).toLocaleString() : 'N/A'
      }));

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 5 },  // #
        { wch: 15 }, // First Name
        { wch: 15 }, // Last Name
        { wch: 30 }, // Email
        { wch: 12 }, // Role
        { wch: 20 }  // Registered At
      ];

      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Registrations');

      // Generate filename
      const filename = `${event.eventName.replace(/[^a-z0-9]/gi, '_')}_Registrations_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      // Download file
      XLSX.writeFile(wb, filename);
      
      toast.success(`Exported ${excelData.length} registrations`, { id: toastId });
    } catch (error) {
      console.error('Export error:', error);
      toast.error(error.response?.data?.message || 'Failed to export registrations', { id: toastId });
    }
  };

  const handleExportAll = async () => {
    setExportingAll(true);
    const toastId = toast.loading('Fetching all registration data...');
    
    try {
      // Filter out conferences
      const eventsToExport = (reportData?.events || []).filter(e => e.eventType !== 'Conference');
      
      if (eventsToExport.length === 0) {
        toast.error('No events available for export', { id: toastId });
        setExportingAll(false);
        return;
      }

      // Fetch detailed registrations for all events
      const allRegistrations = [];
      let totalCount = 0;

      for (const event of eventsToExport) {
        if (!event.totalRegistrations || event.totalRegistrations === 0) {
          continue;
        }

        try {
          const response = await api.get(`/reports/attendance/${event.eventId}`);
          const data = response.data;

          const activeRegistrations = (data.registrations || []).filter(r => r.status !== 'Cancelled');
          if (activeRegistrations.length > 0) {
            // Add event info to each active (non-cancelled) registration
            const registrationsWithEvent = activeRegistrations.map(reg => ({
              'First Name': reg.firstName || 'N/A',
              'Last Name': reg.lastName || 'N/A',
              'Email': reg.email || 'N/A',
              'Event Name': event.eventName,
              'Event Type': event.eventType,
              'Event Location': event.location || 'N/A',
              'Event Start Date': formatDate(event.startDate),
              'Role': reg.role || 'N/A',
              'Registered At': reg.registeredAt ? new Date(reg.registeredAt).toLocaleString() : 'N/A'
            }));
            
            allRegistrations.push(...registrationsWithEvent);
            totalCount += registrationsWithEvent.length;
          }
        } catch (err) {
          console.error(`Failed to fetch registrations for ${event.eventName}:`, err);
          // Continue with other events
        }
      }

      if (allRegistrations.length === 0) {
        toast.error('No registrations found across all events', { id: toastId });
        setExportingAll(false);
        return;
      }

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(allRegistrations);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 15 }, // First Name
        { wch: 15 }, // Last Name
        { wch: 30 }, // Email
        { wch: 30 }, // Event Name
        { wch: 15 }, // Event Type
        { wch: 20 }, // Event Location
        { wch: 15 }, // Event Start Date
        { wch: 12 }, // Role
        { wch: 20 }  // Registered At
      ];

      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'All Registrations');

      // Generate filename
      const filename = `All_Event_Registrations_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      // Download file
      XLSX.writeFile(wb, filename);
      
      toast.success(`Exported ${totalCount} registrations from ${eventsToExport.length} events`, { id: toastId });
    } catch (error) {
      console.error('Export all error:', error);
      toast.error('Failed to export all registrations', { id: toastId });
    } finally {
      setExportingAll(false);
    }
  };

  const handleSidebarSelect = (item) => {
    console.log('ViewReport sidebar select:', item);
    const prefix = isAdminRoute ? '/admin' : '/eventsoffice';
    
    if (item.id === 'reports-sales') {
      navigate(`${prefix}/sales-report`);
    } else if (item.id === 'reports-attendees') {
      navigate(`${prefix}/reports`);
    } else if (item.id === 'events') {
      navigate(`${prefix}/events`);
    } else if (item.id === 'bazaar') {
      navigate(`${prefix}/bazaars`);
    } else if (item.id === 'booths') {
      navigate(`${prefix}/booths`);
    } else if (item.id === 'users') {
      navigate('/admin');
    } else {
      console.log('Unhandled item:', item.id);
    }
  };

  // Page change handlers
  const handlePageChange = (newPage) => {
    const totalPages = reportData?.pagination?.pages || 1;
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handlePageSizeChange = (e) => {
    const val = Number(e.target.value) || 10;
    setPageSize(val);
    // Page reset and fetch will be handled by the pageSize useEffect
  };

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)' }}>
      {isAdminRoute ? (
        <AdminSidebar activeId={'reports-attendees'} onSelect={handleSidebarSelect} />
      ) : (
        <EventsOfficeSidebar activeId={'reports-attendees'} onSelect={handleSidebarSelect} />
      )}

      <div className="flex-1 p-6">
        <h1 className="text-3xl font-bold mb-6 font-brand" style={{ color: 'var(--text-primary)' }}>
          Event Registration Report
        </h1>

        {/* Filter Section */}
        <div className="rounded-lg p-6 mb-6" style={{ backgroundColor: 'var(--card-surface)' }}>
          <h2 className="text-xl font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Filters
          </h2>
          <form onSubmit={handleFilterSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
              {/* Event Name */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Event Name
                </label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="Search by event name"
                  className="w-full px-3 py-2 rounded border"
                  style={{ 
                    backgroundColor: 'var(--input-surface)', 
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)'
                  }}
                />
              </div>

              {/* Event Type */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2 rounded border"
                  style={{ 
                    backgroundColor: 'var(--input-surface)', 
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)'
                  }}
                >
                  <option value="">All Types</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Trip">Trip</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded border"
                  style={{ 
                    backgroundColor: 'var(--input-surface)', 
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)'
                  }}
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded border"
                  style={{ 
                    backgroundColor: 'var(--input-surface)', 
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)'
                  }}
                />
              </div>
            </div>

            {/* Clear Filters Button */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={loading}
                className="px-6 py-2 rounded font-medium transition-colors disabled:opacity-50"
                style={{ 
                  backgroundColor: 'var(--card-surface)', 
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                Clear Filters
              </button>
            </div>
          </form>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
            Loading report...
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="rounded-lg p-4 mb-6" style={{ backgroundColor: '#fee', color: '#c33' }}>
            <p className="font-medium">Error: {error}</p>
          </div>
        )}

        {/* Report Data */}
        {!loading && !error && reportData && (
          <>
            {/* Summary Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Total Events
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {reportData.summary?.totalEvents || 0}
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Total Registrations
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {reportData.summary?.totalRegistrations || 0}
                </div>
              </div>
            </div>

            {/* Events Table */}
            <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--card-surface)' }}>
              <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
                <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Events Breakdown (showing {reportData.events?.length || 0} of {reportData.pagination?.total || 0} events)
                </h2>
                {(
                  <button
                    onClick={handleExportAll}
                    disabled={exportingAll || !reportData.events || reportData.events.filter(e => e.eventType !== 'Conference' && e.totalRegistrations > 0).length === 0}
                    className="px-6 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md flex items-center gap-2"
                    style={{ 
                      backgroundColor: 'var(--primary)', 
                      color: 'white' 
                    }}
                    title="Export all registrations (excluding conferences)"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {exportingAll ? 'Exporting...' : 'Export All Registrations'}
                  </button>
                )}
              </div>

              {reportData.events && reportData.events.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead style={{ backgroundColor: 'var(--bg-main)' }}>
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Event Name
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Type
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Location
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Start Date
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          End Date
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Total Registrations
                        </th>
                        {(
                          <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                            Actions
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.events.map((event, index) => (
                        <tr 
                          key={event.eventId || index}
                          className="border-t"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                            <div className="font-medium">{event.eventName}</div>
                          </td>
                          <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                            <span className="inline-block px-2 py-1 text-xs rounded" style={{ backgroundColor: 'var(--bg-main)' }}>
                              {event.eventType}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            {event.location}
                          </td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            {formatDate(event.startDate)}
                          </td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            {formatDate(event.endDate)}
                          </td>
                          <td className="px-4 py-3 text-center font-medium" style={{ color: 'var(--text-primary)' }}>
                            {event.totalRegistrations || 0}
                          </td>
                          {(
                            <td className="px-4 py-3 text-center">
                              {['Workshop','Trip'].includes(event.eventType) ? (
                                <button
                                  onClick={() => handleExportRegistrations(event)}
                                  disabled={!event.totalRegistrations || event.totalRegistrations === 0}
                                  className="px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md flex items-center gap-2 mx-auto"
                                  style={{
                                    backgroundColor: 'var(--primary)',
                                    color: 'white'
                                  }}
                                  title="Export registrations to Excel"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                  Export
                                </button>
                              ) : (
                                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>N/A</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {/* Pagination Controls */}
                  <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                    <div className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <span>Rows per page:</span>
                      <select
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        className="px-2 py-1 rounded border"
                        style={{ backgroundColor: 'var(--input-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Page {currentPage} of {reportData.pagination?.pages || 1} ({reportData.pagination?.total || 0} total)
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1 || loading}
                        className="px-3 py-1 rounded border disabled:opacity-50"
                        style={{ backgroundColor: 'var(--card-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                      >
                        Prev
                      </button>
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage >= (reportData.pagination?.pages || 1) || loading}
                        className="px-3 py-1 rounded border disabled:opacity-50"
                        style={{ backgroundColor: 'var(--card-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="px-6 py-8 text-center" style={{ color: 'var(--text-secondary)' }}>
                  No workshops or trips found matching the selected filters.
                </div>
              )}
            </div>

            {/* Report Footer */}
            <div className="mt-4 text-sm text-right" style={{ color: 'var(--text-secondary)' }}>
              Report generated at: {formatDate(reportData.generatedAt)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ViewReport;
