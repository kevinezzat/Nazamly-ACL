import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSalesReport } from '../../services/reportService';
import { Sidebar as EventsOfficeSidebar } from '../../components/EventsOffice';
import AdminSidebar from '../../components/Admin/sidebarAdmin';
import toast from 'react-hot-toast';

const SalesReport = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filters
  const [eventType, setEventType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortByRevenue, setSortByRevenue] = useState('desc');
  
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
      if (eventType) filters.eventType = eventType;
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (sortByRevenue) filters.sortByRevenue = sortByRevenue;

      const result = await getSalesReport(filters);
      
      if (result.success) {
        setReportData(result.data);
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    } catch (err) {
      const errorMsg = err?.message || 'Failed to load sales report';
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
  }, [eventType, startDate, endDate, sortByRevenue]);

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

  const handleClearFilters = () => {
    setEventType('');
    setStartDate('');
    setEndDate('');
    setSortByRevenue('desc');
    // Page will be reset by the filter change useEffect
  };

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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  const handleSidebarSelect = (item) => {
    console.log('SalesReport sidebar select:', item);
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

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)' }}>
      {isAdminRoute ? (
        <AdminSidebar activeId={'reports-sales'} onSelect={handleSidebarSelect} />
      ) : (
        <EventsOfficeSidebar activeId={'reports-sales'} onSelect={handleSidebarSelect} />
      )}

      <div className="flex-1 p-6">
        <h1 className="text-3xl font-bold mb-6 font-brand" style={{ color: 'var(--text-primary)' }}>
          Sales & Revenue Report
        </h1>

        {/* Filter Section */}
        <div className="rounded-lg p-6 mb-6" style={{ backgroundColor: 'var(--card-surface)' }}>
          <h2 className="text-xl font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Filters
          </h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <option value="Bazaar">Bazaar</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Trip">Trip</option>
                  <option value="Booth">Booth</option>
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

              {/* Sort by Revenue */}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Sort by Revenue
                </label>
                <select
                  value={sortByRevenue}
                  onChange={(e) => setSortByRevenue(e.target.value)}
                  className="w-full px-3 py-2 rounded border"
                  style={{ 
                    backgroundColor: 'var(--input-surface)', 
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)'
                  }}
                >
                  <option value="desc">Highest to Lowest</option>
                  <option value="asc">Lowest to Highest</option>
                </select>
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
          </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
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
                  Total Revenue
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
                  {formatCurrency(reportData.summary?.totalRevenue)}
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Ticket Revenue
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {formatCurrency(reportData.summary?.ticketRevenue)}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {reportData.summary?.totalTicketsSold || 0} tickets sold
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Vendor Fee Revenue
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {formatCurrency(reportData.summary?.vendorFeeRevenue)}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {reportData.summary?.totalApprovedVendors || 0} vendors
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Avg. Ticket Price
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {formatCurrency(reportData.summary?.averageTicketPrice)}
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--card-surface)' }}>
                <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Avg. Revenue/Event
                </div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {formatCurrency(reportData.summary?.averageRevenuePerEvent)}
                </div>
              </div>
            </div>

            {/* Platform Booth Revenue (if applicable) */}
            {reportData.summary?.platformBoothRevenue > 0 && (
              <div className="rounded-lg p-4 mb-6 border-l-4" style={{ backgroundColor: 'var(--card-surface)', borderLeftColor: 'var(--primary)' }}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Platform Booth Revenue (Independent Booths)
                    </div>
                    <div className="text-xl font-bold mt-1" style={{ color: 'var(--primary)' }}>
                      {formatCurrency(reportData.summary?.platformBoothRevenue)}
                    </div>
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {reportData.summary?.platformBoothVendors || 0} vendors
                  </div>
                </div>
              </div>
            )}

            {/* Type Breakdown (if available) */}
            {reportData.typeBreakdown && (
              <div className="rounded-lg p-6 mb-6" style={{ backgroundColor: 'var(--card-surface)' }}>
                <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                  Revenue by Event Type
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(reportData.typeBreakdown).map(([type, data]) => {
                    const isVendorBased = ['Bazaar', 'Booth'].includes(type);
                    return (
                      <div key={type} className="p-4 rounded border" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                          {type}
                        </div>
                        <div className="text-xl font-bold mb-1" style={{ color: 'var(--primary)' }}>
                          {formatCurrency(data.totalRevenue)}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {data.eventCount} events • {isVendorBased 
                            ? `${data.totalPaidVendors || 0} vendors` 
                            : `${data.totalTicketsSold || 0} tickets`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Events Table */}
            <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--card-surface)' }}>
              <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Revenue Breakdown (showing {reportData.events?.length || 0} of {reportData.pagination?.total || 0} events)
                </h2>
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
                          Date
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Price/Fee
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Sales/Vendors
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Capacity
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Rate
                        </th>
                        <th className="px-4 py-3 text-right text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Revenue
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.events.map((event, index) => {
                        const isVendorBased = event.revenueSource === 'vendor_fees';
                        return (
                          <tr 
                            key={event.eventId || index}
                            className="border-t"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                              <div className="font-medium">{event.eventName}</div>
                              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {event.location}
                              </div>
                            </td>
                            <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                              <span 
                                className="inline-block px-2 py-1 text-xs rounded" 
                                style={{ backgroundColor: 'var(--bg-main)' }}
                              >
                                {event.eventType}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {formatDate(event.startDate)}
                            </td>
                            <td className="px-4 py-3 text-center font-medium" style={{ color: 'var(--text-primary)' }}>
                              {isVendorBased 
                                ? (event.vendorFeePerBooth ? formatCurrency(event.vendorFeePerBooth) : 'Varies')
                                : formatCurrency(event.ticketPrice)
                              }
                              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {isVendorBased ? 'per booth' : 'per ticket'}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center font-medium" style={{ color: 'var(--text-primary)' }}>
                              {isVendorBased 
                                ? `${event.paidVendors || 0} paid`
                                : `${event.ticketsSold || 0} tickets`
                              }
                            </td>
                            <td className="px-4 py-3 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {event.capacity || 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {event.occupancyRate ? `${event.occupancyRate}%` : 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-right font-bold" style={{ color: 'var(--primary)' }}>
                              {formatCurrency(event.revenue)}
                            </td>
                          </tr>
                        );
                      })}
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
                  No paid events found matching the selected filters.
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

export default SalesReport;
