import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import BoothApplication from '../models/BoothApplication.js';
import Transaction from '../models/Transaction.js';

/**
 * Generate attendance report for all events (Requirement 52 & 53)
 * EventsOffice/Admin can view total number of registrations in events
 * Filter by event name, event type, and date (Requirement 53)
 * @param {Object} filters - Optional filters
 * @param {string} filters.eventName - Filter by event name (case-insensitive partial match)
 * @param {string} filters.eventType - Filter by event type (Bazaar, Workshop, etc.)
 * @param {Date} filters.startDate - Filter events starting from this date
 * @param {Date} filters.endDate - Filter events ending before this date
 * @param {string} filters.status - Filter by event status (Published, Cancelled, etc.)
 * @param {Object} pagination - Pagination options
 * @param {number} pagination.page - Page number (default: 1)
 * @param {number} pagination.limit - Items per page (default: 20)
 * @returns {Promise<Object>} Registration report with statistics
 */
export const generateAttendanceReport = async (filters = {}, pagination = { page: 1, limit: 20 }) => {
  // 1. Build event query based on filters
  const eventQuery = { 
    deletedAt: null, // Exclude soft-deleted events
    // Restrict attendance reports to Workshops and Trips only
    type: { $in: ['Workshop', 'Trip'] }
  };

  // Filter by event name (case-insensitive word match from start) - Requirement 53
  if (filters.eventName) {
    // Match whole words that start with the search term
    // \b ensures word boundary, so "spring" matches "Spring Bazaar" but not "Offspring"
    const searchTerm = filters.eventName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // Escape special regex chars
    eventQuery.name = { $regex: `\\b${searchTerm}`, $options: 'i' };
  }

  if (filters.eventType) {
    // Enforce only Workshop or Trip even if client sends other types
    const allowed = ['Workshop', 'Trip'];
    if (allowed.includes(filters.eventType)) {
      eventQuery.type = filters.eventType;
    }
  }

  // Only include Published and Completed events (exclude Draft, Cancelled, Pending)
  eventQuery.status = { $in: ['Published', 'Completed'] };

  if (filters.startDate || filters.endDate) {
    eventQuery.startDate = {};
    if (filters.startDate) {
      eventQuery.startDate.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      eventQuery.startDate.$lte = new Date(filters.endDate);
    }
  }

  // 2. Get total count for pagination
  const totalEvents = await Event.countDocuments(eventQuery);

  if (totalEvents === 0) {
    return {
      summary: {
        totalEvents: 0,
        totalRegistrations: 0
      },
      events: [],
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: 0,
        pages: 0
      },
      generatedAt: new Date()
    };
  }

  // 3. Get ALL matching events (for global summary calculation)
  const allEvents = await Event.find(eventQuery)
    .select('_id')
    .lean();

  const allEventIds = allEvents.map(e => e._id);

  // 4. Get registration statistics for ALL events (for global summary)
  const allRegistrationStats = await EventRegistration.aggregate([
    {
      $match: {
        event: { $in: allEventIds }
      }
    },
    {
      $group: {
        _id: '$event',
        totalRegistrations: {
          $sum: {
            $cond: [{ $ne: ['$status', 'Cancelled'] }, 1, 0]
          }
        }
      }
    }
  ]);

  // Calculate global summary from ALL events
  const globalTotalRegistrations = allRegistrationStats.reduce(
    (sum, stat) => sum + stat.totalRegistrations, 0
  );

  // 5. Get paginated events for display
  const skip = (pagination.page - 1) * pagination.limit;
  const events = await Event.find(eventQuery)
    .select('name type location startDate endDate status')
    .sort({ startDate: -1 })
    .skip(skip)
    .limit(pagination.limit)
    .lean();

  const eventIds = events.map(e => e._id);

  // 6. Get registration statistics for paginated events
  const registrationStats = await EventRegistration.aggregate([
    {
      $match: {
        event: { $in: eventIds }
      }
    },
    {
      $group: {
        _id: '$event',
        totalRegistrations: {
          $sum: {
            $cond: [{ $ne: ['$status', 'Cancelled'] }, 1, 0]
          }
        }
      }
    }
  ]);

  // 7. Create a map for quick lookup
  const statsMap = new Map(
    registrationStats.map(stat => [
      stat._id.toString(),
      {
        totalRegistrations: stat.totalRegistrations
      }
    ])
  );

  // 8. Combine event data with statistics
  const eventsWithStats = events.map(event => {
    const stats = statsMap.get(event._id.toString()) || {
      totalRegistrations: 0
    };

    return {
      eventId: event._id,
      eventName: event.name,
      eventType: event.type,
      location: event.location,
      startDate: event.startDate,
      endDate: event.endDate,
      status: event.status,
      ...stats
    };
  });

  // 9. Global summary statistics (from ALL matching events)
  const summary = {
    totalEvents: totalEvents,
    totalRegistrations: globalTotalRegistrations
  };

  // 10. Return comprehensive report with pagination
  return {
    summary: {
      ...summary,
      totalEventsInDb: totalEvents
    },
    events: eventsWithStats,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total: totalEvents,
      pages: Math.ceil(totalEvents / pagination.limit)
    },
    filters: {
      eventName: filters.eventName || null,
      eventType: filters.eventType || 'All',
      startDate: filters.startDate || null,
      endDate: filters.endDate || null
    },
    generatedAt: new Date()
  };
};

/**
 * Generate attendance report for a single event
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Detailed attendance report for one event
 */
export const generateEventAttendanceReport = async (eventId) => {
  // 1. Get event details
  const event = await Event.findById(eventId)
    .select('name type location startDate endDate status capacity')
    .lean();

  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Get all registrations with user details
  const registrations = await EventRegistration.find({ event: eventId })
    .populate('user', 'firstName lastName email role')
    .select('status registeredAt cancelledAt registrationData')
    .lean();

  // 3. Calculate statistics
  const stats = {
    totalRegistrations: registrations.filter(r => r.status !== 'Cancelled').length,
    totalAttendees: registrations.filter(r => r.status === 'Attended').length,
    totalNoShows: registrations.filter(r => r.status === 'NoShow').length,
    totalCancelled: registrations.filter(r => r.status === 'Cancelled').length,
    totalRegistered: registrations.filter(r => r.status === 'Registered').length
  };

  stats.attendanceRate = stats.totalRegistrations > 0
    ? ((stats.totalAttendees / stats.totalRegistrations) * 100).toFixed(2)
    : 0;

  // 4. Breakdown by role
  const roleBreakdown = registrations
    .filter(r => r.status !== 'Cancelled')
    .reduce((acc, reg) => {
      const role = reg.registrationData?.role || reg.user?.role || 'Unknown';
      if (!acc[role]) {
        acc[role] = { total: 0, attended: 0, noShow: 0, registered: 0 };
      }
      acc[role].total++;
      if (reg.status === 'Attended') acc[role].attended++;
      if (reg.status === 'NoShow') acc[role].noShow++;
      if (reg.status === 'Registered') acc[role].registered++;
      return acc;
    }, {});

  // 5. Return detailed report
  return {
    event: {
      id: event._id,
      name: event.name,
      type: event.type,
      location: event.location,
      startDate: event.startDate,
      endDate: event.endDate,
      status: event.status,
      capacity: event.capacity
    },
    statistics: stats,
    roleBreakdown,
    registrations: registrations.map(reg => ({
      userId: reg.user?._id,
      firstName: reg.registrationData?.firstName || reg.user?.firstName,
      lastName: reg.registrationData?.lastName || reg.user?.lastName,
      email: reg.registrationData?.email || reg.user?.email,
      role: reg.registrationData?.role || reg.user?.role,
      status: reg.status,
      registeredAt: reg.registeredAt,
      cancelledAt: reg.cancelledAt
    })),
    generatedAt: new Date()
  };
};

/**
 * Generate sales/revenue report for all events (Requirement 54 & 55)
 * EventsOffice/Admin can view revenue from different events
 * - For Workshop/Trip: Revenue = ticket sales (registrations × price)
 * - For Bazaar/Booth: Revenue = vendor participation fees (from approved BoothApplications)
 * Filter by event type and date (Requirement 55)
 * @param {Object} filters - Optional filters
 * @param {string} filters.eventType - Filter by event type (Bazaar, Workshop, etc.)
 * @param {Date} filters.startDate - Filter events starting from this date
 * @param {Date} filters.endDate - Filter events ending before this date
 * @param {Object} pagination - Pagination options
 * @param {number} pagination.page - Page number (default: 1)
 * @param {number} pagination.limit - Items per page (default: 20)
 * @returns {Promise<Object>} Sales report with revenue statistics
 */
export const generateSalesReport = async (filters = {}, pagination = { page: 1, limit: 20 }) => {
  // 1. Build event query based on filters
  const eventQuery = { 
    deletedAt: null,
    // Whitelist revenue-eligible event types to avoid Gym or unexpected types
    type: { $in: ['Workshop', 'Trip', 'Bazaar', 'Booth'] }
  };

  if (filters.eventType) {
    eventQuery.type = filters.eventType;
  }

  if (filters.startDate || filters.endDate) {
    eventQuery.startDate = {};
    if (filters.startDate) {
      eventQuery.startDate.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      eventQuery.startDate.$lte = new Date(filters.endDate);
    }
  }

  // 2. Get total count for pagination
  const totalEvents = await Event.countDocuments(eventQuery);

  if (totalEvents === 0) {
    return {
      summary: {
        totalEvents: 0,
        totalEventsInDb: 0,
        totalRevenue: 0,
        totalTicketsSold: 0,
        totalVendorFees: 0,
        averageTicketPrice: 0,
        averageRevenuePerEvent: 0
      },
      events: [],
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: 0,
        pages: 0
      },
      filters: {
        eventType: filters.eventType || 'All',
        startDate: filters.startDate || null,
        endDate: filters.endDate || null
      },
      generatedAt: new Date()
    };
  }

  // 3. Get ALL events matching filters (for global summary calculations)
  const allEvents = await Event.find(eventQuery)
    .select('name type location startDate endDate price capacity status participationFee')
    .lean();

  const allEventIds = allEvents.map(e => e._id);
  
  // Separate ALL event IDs by type for different revenue calculations
  const allTicketBasedEventIds = allEvents
    .filter(e => ['Workshop', 'Trip'].includes(e.type))
    .map(e => e._id);
  
  const allVendorBasedEventIds = allEvents
    .filter(e => ['Bazaar', 'Booth'].includes(e.type))
    .map(e => e._id);

  // 4. Get registration counts for ALL ticket-based events (for global stats)
  const allSalesStats = await EventRegistration.aggregate([
    {
      $match: {
        event: { $in: allTicketBasedEventIds },
        status: { $ne: 'Cancelled' }
      }
    },
    {
      $group: {
        _id: '$event',
        ticketsSold: { $sum: 1 }
      }
    }
  ]);

  // 5. Get vendor booth revenue for ALL Bazaar/Booth events (for global stats)
  const allBoothApplicationIds = await BoothApplication.find({
    event: { $in: allVendorBasedEventIds },
    status: 'approved'
  }).select('_id event participationFee').lean();

  const allPaidBoothStats = await Transaction.aggregate([
    {
      $match: {
        'metadata.application': { $in: allBoothApplicationIds.map(a => a._id) },
        type: 'PAYMENT'
      }
    },
    {
      $lookup: {
        from: 'boothapplications',
        localField: 'metadata.application',
        foreignField: '_id',
        as: 'application'
      }
    },
    {
      $unwind: '$application'
    },
    {
      $group: {
        _id: '$application.event',
        totalPaidRevenue: { $sum: { $abs: '$amount' } },
        paidVendors: { $sum: 1 }
      }
    }
  ]);

  const allApprovedBoothStats = await BoothApplication.aggregate([
    {
      $match: {
        event: { $in: allVendorBasedEventIds },
        status: 'approved'
      }
    },
    {
      $group: {
        _id: '$event',
        totalExpectedFees: { 
          $sum: { $ifNull: ['$participationFee', 0] }
        },
        approvedVendors: { $sum: 1 }
      }
    }
  ]);

  // 6. Get platform booth revenue (booths without event)
  const platformBoothApplications = await BoothApplication.find({
    event: null,
    status: 'approved'
  }).select('_id participationFee').lean();

  const platformPaidStats = await Transaction.aggregate([
    {
      $match: {
        'metadata.application': { $in: platformBoothApplications.map(a => a._id) },
        type: 'PAYMENT'
      }
    },
    {
      $group: {
        _id: null,
        totalPaidRevenue: { $sum: { $abs: '$amount' } },
        paidVendors: { $sum: 1 }
      }
    }
  ]);

  // 7. Create maps for quick lookup (from ALL events data)
  const allSalesMap = new Map(
    allSalesStats.map(stat => [stat._id.toString(), stat])
  );
  
  const allPaidBoothMap = new Map(
    allPaidBoothStats.map(stat => [stat._id.toString(), stat])
  );
  
  const allApprovedBoothMap = new Map(
    allApprovedBoothStats.map(stat => [stat._id.toString(), stat])
  );

  // 8. Calculate revenue for ALL events (for global summary)
  const allEventsWithRevenue = allEvents.map(event => {
    const eventIdStr = event._id.toString();
    const isVendorBased = ['Bazaar', 'Booth'].includes(event.type);
    
    if (isVendorBased) {
      const paidStats = allPaidBoothMap.get(eventIdStr) || { totalPaidRevenue: 0, paidVendors: 0 };
      const approvedStats = allApprovedBoothMap.get(eventIdStr) || { approvedVendors: 0, totalExpectedFees: 0 };
      
      return {
        eventId: event._id,
        eventName: event.name,
        eventType: event.type,
        location: event.location,
        startDate: event.startDate,
        endDate: event.endDate,
        status: event.status,
        vendorFeePerBooth: event.participationFee || 0,
        approvedVendors: approvedStats.approvedVendors,
        paidVendors: paidStats.paidVendors,
        revenue: paidStats.totalPaidRevenue,
        expectedRevenue: approvedStats.totalExpectedFees,
        revenueSource: 'vendor_fees',
        ticketPrice: null,
        ticketsSold: null,
        capacity: event.capacity,
        occupancyRate: null
      };
    } else {
      const sales = allSalesMap.get(eventIdStr) || { ticketsSold: 0 };
      const ticketsSold = sales.ticketsSold || 0;
      const price = typeof event.price === 'number' ? event.price : 0;
      const revenue = ticketsSold * price;
      
      return {
        eventId: event._id,
        eventName: event.name,
        eventType: event.type,
        location: event.location,
        startDate: event.startDate,
        endDate: event.endDate,
        status: event.status,
        ticketPrice: price,
        capacity: event.capacity,
        ticketsSold,
        revenue,
        revenueSource: 'ticket_sales',
        occupancyRate: event.capacity 
          ? ((ticketsSold / event.capacity) * 100).toFixed(2)
          : null,
        vendorFeePerBooth: null,
        approvedVendors: null
      };
    }
  });

  // 9. Calculate GLOBAL summary statistics from ALL events
  const allTicketBasedEvents = allEventsWithRevenue.filter(e => e.revenueSource === 'ticket_sales' && e.revenue > 0);
  const allVendorBasedEvents = allEventsWithRevenue.filter(e => e.revenueSource === 'vendor_fees' && e.revenue > 0);
  
  const globalTicketRevenue = allTicketBasedEvents.reduce((sum, e) => sum + e.revenue, 0);
  const globalVendorRevenue = allVendorBasedEvents.reduce((sum, e) => sum + e.revenue, 0);
  
  const platformRevenue = (!filters.eventType || filters.eventType === 'Booth') 
    ? (platformPaidStats[0]?.totalPaidRevenue || 0) 
    : 0;
  const platformVendorCount = platformPaidStats[0]?.paidVendors || 0;

  const globalEventsWithRevenue = allEventsWithRevenue.filter(e => e.revenue > 0);

  const globalSummary = {
    // Count only events with revenue for displayed totals
    totalEvents: globalEventsWithRevenue.length,
    revenueEvents: globalEventsWithRevenue.length, // Events with actual revenue
    totalRevenue: globalTicketRevenue + globalVendorRevenue + platformRevenue,
    totalTicketsSold: allTicketBasedEvents.reduce((sum, e) => sum + (e.ticketsSold || 0), 0),
    ticketRevenue: globalTicketRevenue,
    totalApprovedVendors: allVendorBasedEvents.reduce((sum, e) => sum + (e.paidVendors || 0), 0) + platformVendorCount,
    vendorFeeRevenue: globalVendorRevenue + platformRevenue,
    platformBoothRevenue: platformRevenue,
    platformBoothVendors: platformVendorCount,
    averageTicketPrice: allTicketBasedEvents.length > 0
      ? (allTicketBasedEvents.reduce((sum, e) => sum + (e.ticketPrice || 0), 0) / allTicketBasedEvents.length).toFixed(2)
      : 0,
    averageRevenuePerEvent: globalEventsWithRevenue.length > 0
      ? ((globalTicketRevenue + globalVendorRevenue) / globalEventsWithRevenue.length).toFixed(2)
      : 0
  };

  // 10. Calculate GLOBAL type breakdown from ALL events
  const globalTypeBreakdown = {};
  if (!filters.eventType) {
    // Only include events with actual revenue in breakdown counts
    globalEventsWithRevenue.forEach(event => {
      if (!globalTypeBreakdown[event.eventType]) {
        globalTypeBreakdown[event.eventType] = {
          eventCount: 0,
          totalRevenue: 0,
          totalTicketsSold: 0,
          totalPaidVendors: 0
        };
      }
      globalTypeBreakdown[event.eventType].eventCount++;
      globalTypeBreakdown[event.eventType].totalRevenue += event.revenue;
      if (event.ticketsSold !== null) {
        globalTypeBreakdown[event.eventType].totalTicketsSold += event.ticketsSold;
      }
      if (event.paidVendors !== null) {
        globalTypeBreakdown[event.eventType].totalPaidVendors += event.paidVendors;
      }
    });
    
    if (globalTypeBreakdown['Booth'] && platformRevenue > 0) {
      globalTypeBreakdown['Booth'].totalRevenue += platformRevenue;
      globalTypeBreakdown['Booth'].totalPaidVendors += platformVendorCount;
      globalTypeBreakdown['Booth'].platformBoothRevenue = platformRevenue;
    }
  }

  // 11. Sort ALL events by revenue if requested (before pagination)
  let sortedEvents = [...allEventsWithRevenue];
  if (filters.sortByRevenue) {
    if (filters.sortByRevenue === 'asc') {
      sortedEvents.sort((a, b) => a.revenue - b.revenue);
    } else if (filters.sortByRevenue === 'desc') {
      sortedEvents.sort((a, b) => b.revenue - a.revenue);
    }
  } else {
    // Default sort by date
    sortedEvents.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
  }

  // 12. Filter by includeZeroRevenue if needed
  if (!filters.includeZeroRevenue) {
    sortedEvents = sortedEvents.filter(e => e.revenue > 0);
  }

  // 13. Apply pagination to get events for current page
  const skip = (pagination.page - 1) * pagination.limit;
  const paginatedEvents = sortedEvents.slice(skip, skip + pagination.limit);
  const totalAfterFilter = sortedEvents.length;

  // 14. Return comprehensive sales report
  return {
    summary: {
      ...globalSummary,
      totalEventsInDb: totalEvents
    },
    typeBreakdown: Object.keys(globalTypeBreakdown).length > 0 ? globalTypeBreakdown : undefined,
    events: paginatedEvents,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total: totalAfterFilter,
      pages: Math.ceil(totalAfterFilter / pagination.limit)
    },
    filters: {
      eventType: filters.eventType || 'All',
      startDate: filters.startDate || null,
      endDate: filters.endDate || null,
      sortByRevenue: filters.sortByRevenue || null
    },
    generatedAt: new Date()
  };
};
