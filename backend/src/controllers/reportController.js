import { generateAttendanceReport, generateEventAttendanceReport, generateSalesReport } from '../services/reportService.js';

/**
 * Get attendance report for all events (Requirement 52 & 53)
 * EventsOffice/Admin can view total number of attendees in events
 * Filter by event name, event type, and date (Requirement 53)
 * GET /api/reports/attendance
 */
export const getAttendanceReportHandler = async (req, res) => {
  try {
    const { eventName, eventType, startDate, endDate, status, page, limit } = req.query;

    const filters = {};
    if (eventName) filters.eventName = eventName;
    if (eventType) filters.eventType = eventType;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (status) filters.status = status;

    // Parse pagination parameters
    const pagination = {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20
    };

    const report = await generateAttendanceReport(filters, pagination);

    res.status(200).json(report);
  } catch (error) {
    console.error('Get attendance report error:', error);
    res.status(500).json({ 
      message: 'Failed to generate attendance report', 
      error: error.message 
    });
  }
};

/**
 * Get detailed attendance report for a single event
 * GET /api/reports/attendance/:eventId
 */
export const getEventAttendanceReportHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    const report = await generateEventAttendanceReport(eventId);

    res.status(200).json(report);
  } catch (error) {
    console.error('Get event attendance report error:', error);
    
    if (error.message === 'Event not found') {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    res.status(500).json({ 
      message: 'Failed to generate event attendance report', 
      error: error.message 
    });
  }
};

/**
 * Get sales/revenue report for all paid events (Requirement 54, 55 & 56)
 * EventsOffice/Admin can view revenue from different events
 * Filter by event type and date (Requirement 55)
 * Sort by revenue (Requirement 56)
 * GET /api/reports/sales
 */
export const getSalesReportHandler = async (req, res) => {
  try {
    const { eventType, startDate, endDate, sortByRevenue, includeZeroRevenue, page, limit } = req.query;

    const filters = {};
    if (eventType) filters.eventType = eventType;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (sortByRevenue && ['asc', 'desc'].includes(sortByRevenue)) {
      filters.sortByRevenue = sortByRevenue;
    }
    // Default to exclude zero-revenue events (only show events with actual revenue)
    filters.includeZeroRevenue = includeZeroRevenue === 'true';

    // Parse pagination parameters
    const pagination = {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20
    };

    const report = await generateSalesReport(filters, pagination);

    res.status(200).json(report);
  } catch (error) {
    console.error('Get sales report error:', error);
    res.status(500).json({ 
      message: 'Failed to generate sales report', 
      error: error.message 
    });
  }
};
