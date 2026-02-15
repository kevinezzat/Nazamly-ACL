import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import EventWaitlist from '../models/EventWaitlist.js';
import BoothApplication from '../models/BoothApplication.js';
import xlsx from 'xlsx';
import { deleteImage } from './uploadService.js';
import { 
  notifyEventOfficeOfWorkshopSubmission,
  notifyProfessorWorkshopPublished,
  notifyProfessorWorkshopRejected,
  notifyProfessorWorkshopEditsRequested,
  notifyUsersOfNewEvent
} from './notificationService.js';
import { attachIsFavorite } from './favoriteService.js';

// Helper: Attach approved vendors' company names and logos to Bazaar events
const attachBazaarVendors = async (events, { status = 'approved' } = {}) => {
  if (!Array.isArray(events) || events.length === 0) return events;

  const bazaarIds = events
    .filter(e => e && e.type === 'Bazaar')
    .map(e => e._id);

  if (!bazaarIds.length) return events;

  const match = { event: { $in: bazaarIds } };
  if (status) match.status = status;

  const approvedApps = await BoothApplication.find(match)
    .populate('vendor', 'CompanyName firstName lastName companyLogo')
    .select('event vendor')
    .lean()
    .exec();

  const vendorsByEvent = approvedApps.reduce((acc, app) => {
    const key = String(app.event);
    if (!acc[key]) acc[key] = [];
    const v = app.vendor || {};
    const name = v.CompanyName || [v.firstName, v.lastName].filter(Boolean).join(' ').trim();
    const logo = v.companyLogo?.url || null;
    if (name) {
      acc[key].push({
        name: name,
        logo: logo
      });
    }
    return acc;
  }, {});

  for (const e of events) {
    if (e.type === 'Bazaar') {
      const key = String(e._id);
      const vendors = vendorsByEvent[key] || [];
      // Remove duplicates based on vendor name
      const uniqueVendors = [];
      const seenNames = new Set();
      for (const vendor of vendors) {
        if (!seenNames.has(vendor.name)) {
          seenNames.add(vendor.name);
          uniqueVendors.push(vendor);
        }
      }
      e.vendors = uniqueVendors;
    }
  }

  return events;
};

export const createBazaar = async (data) => {
  const e = new Event({ ...data, type: 'Bazaar', status: 'Published' });
  const savedEvent = await e.save();
  
  // Note: Points for events are awarded by cron job when registration deadline passes
  // (Unlike gym sessions which use instant scheduling)
  
  // Notify users about the new bazaar event
  try {
    await notifyUsersOfNewEvent(savedEvent);
  } catch (notificationError) {
    console.error('Failed to send new bazaar event notifications:', notificationError);
    // Don't throw - event was created successfully
  }
  
  return savedEvent;
};

export const findEventById = async (id, userId = null) => {
  let event = await Event.findById(id).lean();
  
  if (!event) return null;
  
  // Attach isFavorite flag
  if (userId) {
    event = await attachIsFavorite(event, userId);
  } else {
    event.isFavorite = false;
  }
  
  // Add registration count if event has capacity
  if (event.capacity) {
    const registrationCount = await EventRegistration.countDocuments({
      event: id,
      status: { $ne: 'Cancelled' }
    });
    event.registrationCount = registrationCount;
  }
  
  // Add isOnWaitlist flag if userId is provided
  if (userId) {
    const waitlistEntry = await EventWaitlist.findOne({
      event: id,
      user: userId
    });
    event.isOnWaitlist = !!waitlistEntry;
  } else {
    event.isOnWaitlist = false;
  }
  
  return event;
};

export const updateEvent = async (id, update) => {
  // Get the event to check if it's a workshop with pending edit requests
  const event = await Event.findById(id);
  
  // If it's a workshop with pending edit requests, clear the flag and reset for re-review
  if (event && event.type === 'Workshop' && event.editRequestPending === true) {
    update.editRequestPending = false; // Clear the pending flag
    update.status = 'Pending'; // Reset to Pending for EventOffice to re-review
  }
  
  const updatedEvent = await Event.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  
  // Note: Points for events are awarded by cron job when registration deadline passes
  // (Unlike gym sessions which use instant scheduling)
  
  return updatedEvent;
};

export const createTrip = async (data) => {
  const e = new Event({ ...data, type: 'Trip', status: 'Published' });
  const savedEvent = await e.save();
  
  // Note: Trips award points immediately upon registration, not at registration deadline
  // So we don't schedule points for trips
  
  // Notify users about the new trip event
  try {
    await notifyUsersOfNewEvent(savedEvent);
  } catch (notificationError) {
    console.error('Failed to send new trip event notifications:', notificationError);
    // Don't throw - event was created successfully
  }
  
  return savedEvent;
};

export const createConference = async (data) => {
  const e = new Event({ ...data, type: 'Conference', status: 'Published' });
  const savedEvent = await e.save();
  
  // Note: Points for events are awarded by cron job when registration deadline passes
  // (Unlike gym sessions which use instant scheduling)
  
  // Notify users about the new conference event
  try {
    await notifyUsersOfNewEvent(savedEvent);
  } catch (notificationError) {
    console.error('Failed to send new conference event notifications:', notificationError);
    // Don't throw - event was created successfully
  }
  
  return savedEvent;
};

export const createGymSession = async (data) => {
  // Calculate endDate based on startDate + duration
  const endDate = new Date(data.startDate);
  endDate.setMinutes(endDate.getMinutes() + data.durationMinutes);
  
  const e = new Event({ 
    ...data, 
    type: 'GymSession',
    status: 'Published', // Gym sessions are published immediately
    endDate: endDate,
    capacity: data.maxParticipants // Map maxParticipants to capacity
  });
  const savedEvent = await e.save();
  
  // Notify users about the new gym session
  try {
    await notifyUsersOfNewEvent(savedEvent);
  } catch (notificationError) {
    console.error('Failed to send new gym session notifications:', notificationError);
    // Don't throw - event was created successfully
  }
  
  return savedEvent;
};

export const cancelGymSession = async (id) => {
  return await Event.findByIdAndUpdate(
    id, 
    { status: 'Cancelled' }, 
    { new: true, runValidators: true }
  );
};

/**
 * Create a new workshop (Req 35)
 * Workshops are created with 'Pending' status and require EventsOffice review
 * Notifies EventOffice users upon creation
 */
export const createWorkshop = async (data) => {
  const e = new Event({ ...data, type: 'Workshop', status: 'Pending' });
  const savedWorkshop = await e.save();
  
  // Populate creator information for the notification
  await savedWorkshop.populate('creator', 'firstName lastName email');
  
  // Notify EventOffice users about the new workshop submission
  try {
    await notifyEventOfficeOfWorkshopSubmission(savedWorkshop);
  } catch (notificationError) {
    console.error('Failed to send workshop submission notifications:', notificationError);
    // Don't throw - workshop was created successfully, notification failure shouldn't block
  }
  
  return savedWorkshop;
};

/**
 * Get all workshops created by a specific professor (Req 37)
 * Includes status and any requested edits from EventOffice review
 */
export const getWorkshopsByCreator = async (creatorId) => {
  return await Event.find({
    type: 'Workshop',
    creator: creatorId
  })
    .populate('reviewedBy', 'email firstName lastName role')
    .sort({ createdAt: -1 })
    .select('+rejectionReason +editRequests') // Ensure these fields are included
    .lean();
};

/**
 * Get workshop participants for a professor's workshop
 * Returns list of registered participants and remaining spots
 */
export const getWorkshopParticipants = async (eventId, professorId) => {
  // Find the workshop
  const workshop = await Event.findById(eventId);
  
  if (!workshop) {
    throw new Error('Workshop not found');
  }

  // Verify it's a workshop
  if (workshop.type !== 'Workshop') {
    throw new Error('This endpoint is only for workshops');
  }

  // Verify the professor is the creator
  if (workshop.creator.toString() !== professorId.toString()) {
    throw new Error('You can only view participants for workshops you created');
  }

  // Get all registered participants
  const participants = await EventRegistration.find({
    event: eventId,
    status: { $in: ['Registered', 'Attended', 'NoShow'] }
  })
    .populate('user', 'email firstName lastName role universityId')
    .sort({ registeredAt: -1 })
    .lean();

  // Count current registrations
  const totalRegistered = participants.length;

  // Calculate remaining spots
  const remainingSpots = workshop.capacity ? workshop.capacity - totalRegistered : null;

  return {
    workshop: {
      _id: workshop._id,
      name: workshop.name,
      type: workshop.type,
      location: workshop.location,
      startDate: workshop.startDate,
      endDate: workshop.endDate,
      capacity: workshop.capacity,
      status: workshop.status
    },
    participants: participants.map(p => ({
      _id: p._id,
      user: p.user,
      registrationData: p.registrationData,
      status: p.status,
      registeredAt: p.registeredAt,
      rating: p.rating,
      review: p.review
    })),
    stats: {
      totalRegistered,
      capacity: workshop.capacity || 'Unlimited',
      remainingSpots: remainingSpots !== null ? (remainingSpots >= 0 ? remainingSpots : 0) : 'Unlimited'
    }
  };
};

/**
 * Get workshops for EventsOffice review with optional filtering, search and pagination.
 * @param {Object} options
 * @param {string|null} options.status - Optional status filter (Pending, Published, Rejected, Cancelled)
 * @param {number} options.page - Page number (1-based)
 * @param {number} options.limit - Items per page
 * @param {string} options.search - Optional search query (matches name, description, professorName)
 * @returns {Promise<{workshops: Array, pagination: Object}>}
 */
export const getAllWorkshops = async ({ status = null, page = 1, limit = 10, search } = {}) => {
  // Sanitize pagination inputs
  const safePage = Number(page) > 0 ? Number(page) : 1;
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100); // cap at 100 to prevent abuse
  const skip = (safePage - 1) * safeLimit;

  // Build base filter
  const filter = { type: 'Workshop' };
  if (status) {
    filter.status = status; // status already normalized by controller
  }

  // Build search conditions (case-insensitive regex OR group)
  if (search) {
    const regex = { $regex: search, $options: 'i' };
    filter.$or = [
      { name: regex },
      { description: regex },
      { professorName: regex }
    ];
  }

  // Execute paginated query
  const workshops = await Event.find(filter)
    .populate('creator', 'email firstName lastName')
    .populate('reviewedBy', 'email firstName lastName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit)
    .lean();

  const totalCount = await Event.countDocuments(filter);
  const pages = Math.ceil(totalCount / safeLimit) || 1;

  return {
    workshops,
    pagination: {
      total: totalCount,
      page: safePage,
      limit: safeLimit,
      pages,
      hasNextPage: safePage < pages,
      hasPrevPage: safePage > 1
    }
  };
};

/**
 * Cleanup event images from Cloudinary
 * Deletes hero image and all gallery images
 * @param {string} eventId - Event ID
 */
export const cleanupEventImages = async (eventId) => {
  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return;
    }

    // Delete hero image if exists
    if (event.heroImage?.publicId) {
      try {
        await deleteImage(event.heroImage.publicId);
      } catch (error) {
        console.error(`Error deleting hero image for event ${eventId}:`, error);
      }
    }

    // Delete all gallery images
    if (event.images && event.images.length > 0) {
      for (const image of event.images) {
        if (image.publicId) {
          try {
            await deleteImage(image.publicId);
          } catch (error) {
            console.error(`Error deleting gallery image ${image.publicId}:`, error);
          }
        }
      }
    }
  } catch (error) {
    console.error(`Error in cleanupEventImages for event ${eventId}:`, error);
  }
};

/**
 * Soft delete an event
 * Sets deletedAt timestamp instead of removing from database
 */
export const deleteEvent = async (id) => {
  const event = await Event.findById(id);
  if (!event) {
    return null;
  }
  
  // Note: Points for events are awarded by cron job, no scheduled jobs to cancel
  
  // Cleanup images from Cloudinary before soft delete
  await cleanupEventImages(id);
  
  return await event.softDelete();
};

/**
 * Restore a soft deleted event
 */
export const restoreEvent = async (id) => {
  const event = await Event.findById(id).setOptions({ includeDeleted: true });
  if (!event) {
    return null;
  }
  return await event.restore();
};

/**
 * Permanently delete an event (hard delete)
 * Use with caution - this cannot be undone
 */
export const permanentlyDeleteEvent = async (id) => {
  return await Event.findByIdAndDelete(id);
};

/**
 * Archive an event (Req 47)
 * EventOffice can archive events that have already passed
 * @param {string} id - Event ID
 * @param {string} userId - User ID of EventOffice member archiving the event
 * @returns {Promise<Object>} Archived event
 */
export const archiveEvent = async (id, userId) => {
  const event = await Event.findById(id);
  if (!event) {
    return null;
  }
  return await event.archive(userId);
};

/**
 * Unarchive an event (Req 47)
 * @param {string} id - Event ID
 * @returns {Promise<Object>} Unarchived event
 */
export const unarchiveEvent = async (id) => {
  const event = await Event.findById(id);
  if (!event) {
    return null;
  }
  return await event.unarchive();
};

/**
 * Auto-archive events that have already passed
 * Can be used as a scheduled job or manual trigger
 * @param {string} userId - User ID of EventOffice member (optional for scheduled jobs)
 * @returns {Promise<Object>} Result with count of archived events
 */
export const autoArchivePastEvents = async (userId = null) => {
  const now = new Date();
  
  // Find all non-archived events that have ended
  const pastEvents = await Event.find({
    archived: false,
    endDate: { $lt: now }
  });

  let archivedCount = 0;
  for (const event of pastEvents) {
    await event.archive(userId);
    archivedCount++;
  }

  return {
    success: true,
    archivedCount,
    message: `Successfully archived ${archivedCount} past event(s)`
  };
};

/**
 * Update access restrictions for an event (Req 50)
 * @param {string} id - Event ID
 * @param {Array<string>} restrictedTo - Array of roles that can access the event (empty = open to all)
 * @returns {Promise<Object>} Updated event
 */
export const updateEventRestrictions = async (id, restrictedTo) => {
  const event = await Event.findById(id);
  if (!event) {
    return null;
  }

  // Update the restrictedTo field
  event.restrictedTo = restrictedTo || [];
  return await event.save();
};

/**
 * Check if an event has any active registrations
 * @param {string} eventId - Event ID to check
 * @returns {Promise<number>} Number of active registrations for the event
 */
export const getEventRegistrationCount = async (eventId) => {
  // Count only active registrations (not cancelled)
  const count = await EventRegistration.countDocuments({
    event: eventId,
    status: { $ne: 'Cancelled' }
  });
  return count;
};

/**
 * Get all events with filtering, sorting, and pagination
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @param {string} options.type - Event type filter
 * @param {string} options.status - Event status filter
 * @param {string} options.location - Location filter
 * @param {Date} options.startDateFrom - Start date from filter
 * @param {Date} options.startDateTo - Start date to filter
 * @param {string} options.sortBy - Field to sort by
 * @param {string} options.sortOrder - Sort order (asc/desc)
 * @param {string} options.search - Generic search query (searches name, description, professorName)
 * @param {string} options.eventName - Specific search by event name
 * @param {string} options.professorName - Specific search by professor name
 * @returns {Promise<Object>} Events with pagination info
 */
export const getAllEvents = async (options) => {
  const {
    page = 1,
    limit = 10,
    type,
    excludeTypes,
    status,
    location,
    isArchived,
    startDateFrom,
    startDateTo,
    strictStartDate,
    sortBy = 'startDate',
    sortOrder = 'asc',
    search,
    eventName,
    professorName,
    userId // Add userId to attach isFavorite flag
  } = options;

  const skip = (page - 1) * limit;

  // Build filter query
  const filter = { deletedAt: null }; // Exclude soft-deleted events by default to ensure countDocuments matches find

  // Handle type filtering with possible exclusions
  if (type && excludeTypes) {
    // Both type and excludeTypes provided - use type directly (excludeTypes is ignored when filtering specific type)
    filter.type = type;
  } else if (type) {
    // Only type filter
    filter.type = type;
  } else if (excludeTypes) {
    // Only excludeTypes - exclude these types from results
    const typesToExclude = Array.isArray(excludeTypes) ? excludeTypes : [excludeTypes];
    if (typesToExclude.length > 0) {
      filter.type = { $nin: typesToExclude };
    }
  }

  if (status) {
    filter.status = status;
  }

  if (location) {
    filter.location = { $regex: location, $options: 'i' }; // Case-insensitive search
  }

  // Filter by archived status (model field is 'archived', not 'isArchived')
  if (isArchived !== undefined) {
    filter.archived = isArchived;
  }

  // Date range filtering (supports ongoing events)
  // Overlap semantics:
  // - If both from/to provided: return events whose [startDate, endDate] overlaps [from, to]
  //   i.e., (endDate >= from) AND (startDate <= to)
  // - If only from provided: return events that haven't ended yet: (endDate >= from) OR (startDate >= from)
  //   Prefer endDate >= from, but keep startDate >= from for events with missing endDate
  // - If only to provided: events that started on/before 'to': (startDate <= to)
  
  let dateCondition = null;
  
  if (startDateFrom || startDateTo) {
    const from = startDateFrom ? new Date(startDateFrom) : null;
    const to = startDateTo ? new Date(startDateTo) : null;

    // Guard invalid dates
    const validFrom = from && !isNaN(from.getTime()) ? from : null;
    const validTo = to && !isNaN(to.getTime()) ? to : null;

    if (validFrom && validTo) {
      // Overlapping interval: endDate >= from AND startDate <= to
      dateCondition = {
        $and: [
          { $or: [
            { endDate: { $gte: validFrom } },
            // In case endDate is null/missing, use startDate as minimal window
            { startDate: { $gte: validFrom } }
          ]},
          { startDate: { $lte: validTo } }
        ]
      };
    } else if (validFrom) {
      if (strictStartDate) {
        // Strict start date filtering: include events starting on or after 'from'
        dateCondition = {
          startDate: { $gte: validFrom }
        };
      } else {
        // Ongoing since 'from': include events not ended yet or starting in future
        dateCondition = {
          $or: [
            { endDate: { $gte: validFrom } },
            { startDate: { $gte: validFrom } }
          ]
        };
      }
    } else if (validTo) {
      // Events that have started on/before 'to'
      filter.startDate = { $lte: validTo };
    }
  }

  // Build search conditions
  // Generic search (searches across name, description, and professorName)
  let searchCondition = null;
  
  if (search) {
    // Generic search uses OR across multiple fields
    searchCondition = {
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { professorName: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ]
    };
  }

  // Specific event name search (AND condition)
  if (eventName) {
    filter.name = { $regex: eventName, $options: 'i' };
  }

  // Specific professor name search (AND condition)
  if (professorName) {
    filter.professorName = { $regex: professorName, $options: 'i' };
  }
  
  // Combine date and search conditions if both exist
  if (dateCondition && searchCondition) {
    // Both date filter and search exist, combine them with $and
    if (!filter.$and) {
      filter.$and = [];
    }
    filter.$and.push(dateCondition, searchCondition);
  } else if (dateCondition) {
    // Only date condition exists
    Object.assign(filter, dateCondition);
  } else if (searchCondition) {
    // Only search condition exists
    Object.assign(filter, searchCondition);
  }

  // Build sort object
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  // Execute query with pagination
  let events = await Event.find(filter)
    .populate('creator', 'email role firstName lastName CompanyName adminName')
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean();


    // Always enrich Bazaar events with approved vendor names
    await attachBazaarVendors(events, { status: 'approved' });

  // Attach isFavorite flag if userId is provided
  if (userId) {
    events = await attachIsFavorite(events, userId);
  }

  // Add registrationCount for events with capacity
  for (const event of events) {
    if (event.capacity) {
      event.registrationCount = await EventRegistration.countDocuments({
        event: event._id,
        status: { $ne: 'Cancelled' }
      });
    }
  }

  // Add isOnWaitlist flag if userId is provided
  if (userId) {
    const eventIds = events.map(e => e._id);
    const waitlistEntries = await EventWaitlist.find({
      event: { $in: eventIds },
      user: userId
    }).select('event').lean();
    
    const waitlistEventIds = new Set(waitlistEntries.map(w => w.event.toString()));
    
    for (const event of events) {
      event.isOnWaitlist = waitlistEventIds.has(event._id.toString());
    }
  }

  // Get total count for pagination
  const totalCount = await Event.countDocuments(filter);

  return {
    events,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPrevPage: page > 1
    }
  };
};

/**
 * Publish a workshop (Req 40)
 * Changes status from Pending to Published
 */
export const publishWorkshop = async (eventId, reviewerId) => {
  const event = await Event.findByIdAndUpdate(
    eventId,
    {
      status: 'Published',
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      rejectionReason: null, // Clear any previous rejection
      editRequests: null // Clear any previous edit requests
    },
    { new: true, runValidators: true }
  );
  
  // Note: Points for events are awarded by cron job when registration deadline passes
  // (Unlike gym sessions which use instant scheduling)
  
  // Notify professor about approval and all users about new event
  if (event) {
    try {
      await event.populate('creator', 'firstName lastName email');
      await notifyProfessorWorkshopPublished(event);
      
      // Also notify all eligible users about the newly published workshop
      await notifyUsersOfNewEvent(event);
    } catch (notificationError) {
      console.error('Failed to send workshop approval notification:', notificationError);
      // Don't throw - workshop was published successfully
    }
  }
  
  return event;
};

/**
 * Reject a workshop (Req 41)
 * Changes status to Rejected with optional reason
 */
export const rejectWorkshop = async (eventId, reviewerId, reason) => {
  const event = await Event.findByIdAndUpdate(
    eventId,
    {
      status: 'Rejected',
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      rejectionReason: reason
    },
    { new: true, runValidators: true }
  );
  
  // Notify professor about rejection
  if (event) {
    try {
      await event.populate('creator', 'firstName lastName email');
      await notifyProfessorWorkshopRejected(event, reason);
    } catch (notificationError) {
      console.error('Failed to send workshop rejection notification:', notificationError);
      // Don't throw - workshop was rejected successfully
    }
  }
  
  return event;
};

/**
 * Request edits for a workshop (Req 42)
 * Keeps status as Pending but adds edit requests
 */
export const requestWorkshopEdits = async (eventId, reviewerId, editRequests) => {
  const event = await Event.findByIdAndUpdate(
    eventId,
    {
      status: 'Pending', // Keep as pending for professor to make edits
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      editRequests: editRequests,
      editRequestPending: true // Flag that edit request is pending
    },
    { new: true, runValidators: true }
  );
  
  // Notify professor about edit requests
  if (event) {
    try {
      await event.populate('creator', 'firstName lastName email');
      await notifyProfessorWorkshopEditsRequested(event, editRequests);
    } catch (notificationError) {
      console.error('Failed to send workshop edit request notification:', notificationError);
      // Don't throw - edit request was saved successfully
    }
  }
  
  return event;
};

/**
 * Export registered users for an event to Excel (Req 49)
 * Exports names of those registered for any event (except conferences)
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Excel buffer and event details
 */
export const exportEventRegistrations = async (eventId) => {
  // Get event details
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // Check if event is a conference (conferences are excluded)
  if (event.type === 'Conference') {
    throw new Error('Cannot export registrations for conferences');
  }

  // Get all active registrations (excluding cancelled)
  const registrations = await EventRegistration.find({
    event: eventId,
    status: { $ne: 'Cancelled' }
  })
    .populate('user', 'firstName lastName email universityId role')
    .sort({ registeredAt: 1 }) // Sort by registration date
    .lean();

  // Prepare data for Excel
  const data = registrations.map((reg, index) => ({
    'No.': index + 1,
    'First Name': reg.registrationData?.firstName || reg.user?.firstName || '',
    'Last Name': reg.registrationData?.lastName || reg.user?.lastName || '',
    'Email': reg.registrationData?.email || reg.user?.email || '',
    'University ID': reg.registrationData?.universityId || reg.user?.universityId || '',
    'Role': reg.registrationData?.role || reg.user?.role || '',
    'Status': reg.status || 'Registered',
    'Registered At': reg.registeredAt ? new Date(reg.registeredAt).toLocaleString() : ''
  }));

  // Create workbook and worksheet
  const workbook = xlsx.utils.book_new();
  const worksheet = xlsx.utils.json_to_sheet(data);

  // Set column widths for better readability
  worksheet['!cols'] = [
    { wch: 5 },  // No.
    { wch: 15 }, // First Name
    { wch: 15 }, // Last Name
    { wch: 30 }, // Email
    { wch: 15 }, // University ID
    { wch: 12 }, // Role
    { wch: 12 }, // Status
    { wch: 20 }  // Registered At
  ];

  // Add worksheet to workbook
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Registrations');

  // Generate buffer
  const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return {
    buffer,
    event: {
      name: event.name,
      type: event.type,
      startDate: event.startDate
    },
    count: registrations.length
  };
};
