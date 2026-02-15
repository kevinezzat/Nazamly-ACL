import { bazaarCreateSchema, bazaarUpdateSchema, tripCreateSchema, tripUpdateSchema, conferenceCreateSchema, conferenceUpdateSchema, gymSessionCreateSchema, gymSessionUpdateSchema, workshopCreateSchema, workshopUpdateSchema, eventsQuerySchema, rejectWorkshopSchema, requestEditsSchema, eventCreateSchema, updateWorkshopStatusSchema, updateRestrictionsSchema, eventIdParamSchema } from '../validators/eventsValidator.js';
import { ROLES } from '../constants/roles.js';
import { createBazaar, createTrip, createConference, createGymSession, cancelGymSession, createWorkshop, getWorkshopsByCreator, getWorkshopParticipants, getAllWorkshops, publishWorkshop, rejectWorkshop, requestWorkshopEdits, findEventById, updateEvent, getAllEvents, deleteEvent, getEventRegistrationCount, archiveEvent, unarchiveEvent, autoArchivePastEvents, exportEventRegistrations, updateEventRestrictions } from '../services/eventsService.js';
import {
  uploadImage,
  deleteImage,
  replaceImage,
  generatePublicId,
  validateFileBuffer,
  UPLOAD_FOLDERS,
  IMAGE_TRANSFORMATIONS
} from '../services/uploadService.js';

/**
 * Helper function to verify event ownership
 * Checks if user is EventOffice/Admin or the event creator
 * @param {Object} event - Event document
 * @param {string} userId - User ID
 * @param {string} userRole - User role
 * @returns {boolean} True if user has permission
 */
const verifyEventOwnership = (event, userId, userRole) => {
  // EventOffice and Admin can modify any event
  if ([ROLES.EVENT_OFFICE, ROLES.ADMIN].includes(userRole)) {
    return true;
  }
  
  // Professors can only modify their own workshops
  if (userRole === ROLES.PROFESSOR && event.type === 'Workshop') {
    return event.creator && event.creator.toString() === userId.toString();
  }
  
  return false;
};

/**
 * Unified event creation handler
 * Creates different event types based on the 'type' field in request body
 * POST /api/events
 */
export const createEventHandler = async (req, res) => {
  try {
    // First validate the unified schema to check type field
    const { error: typeError, value: typeValue } = eventCreateSchema.validate(req.body, { abortEarly: false });
    if (typeError) {
      return res.status(400).json({ message: typeError.details.map(d => d.message).join(', ') });
    }

    const { type } = typeValue;

    // Role-based authorization check
    if (type === 'Workshop' && req.user.role !== ROLES.PROFESSOR) {
      return res.status(403).json({ message: 'Only Professors can create workshops' });
    }
    if (type !== 'Workshop' && req.user.role !== ROLES.EVENT_OFFICE) {
      return res.status(403).json({ message: 'Only EventOffice can create this event type' });
    }

    // Validate against type-specific schema
    let schema, service, message;
    switch (type) {
      case 'Bazaar':
        schema = bazaarCreateSchema;
        service = createBazaar;
        message = 'Bazaar created';
        break;
      case 'Trip':
        schema = tripCreateSchema;
        service = createTrip;
        message = 'Trip created';
        break;
      case 'Conference':
        schema = conferenceCreateSchema;
        service = createConference;
        message = 'Conference created';
        break;
      case 'Workshop':
        schema = workshopCreateSchema;
        service = createWorkshop;
        message = 'Workshop created';
        break;
      default:
        return res.status(400).json({ message: `Unsupported event type: ${type}` });
    }

    // Validate with type-specific schema
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });
    }

    // Type-specific validation logic
    if (type === 'Bazaar' || type === 'Trip') {
      if (value.registrationDeadline && new Date(value.registrationDeadline) >= new Date(value.startDate)) {
        return res.status(400).json({ message: 'Registration deadline must be before start date' });
      }
    }

    // For trips, set default registration deadline if not provided
    if (type === 'Trip' && !value.registrationDeadline && value.startDate) {
      const start = new Date(value.startDate);
      if (!isNaN(start.getTime())) {
        value.registrationDeadline = new Date(start.getTime() - 24 * 60 * 60 * 1000);
      }
    }

    // Attach creator
    value.creator = req.user._id;

    // Create event
    const created = await service(value);
    return res.status(201).json({ message, event: created });

  } catch (err) {
    console.error('Create event error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createBazaarHandler = async (req, res) => {
  try {
    const { error, value } = bazaarCreateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    const now = new Date();
    if (new Date(value.registrationDeadline) >= new Date(value.startDate)) {
      return res.status(400).json({ message: 'Registration deadline must be before start date' });
    }

    // Attach creator
    value.creator = req.user._id;

    const created = await createBazaar(value);
    return res.status(201).json({ message: 'Bazaar created', event: created });
  } catch (err) {
    console.error('Create bazaar error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createTripHandler = async (req, res) => {
  try {
    const { error, value } = tripCreateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // If provided, validate that registration deadline is before start date
    if (value.registrationDeadline) {
      if (new Date(value.registrationDeadline) >= new Date(value.startDate)) {
        return res.status(400).json({ message: 'Registration deadline must be before start date' });
      }
    } else if (value.startDate) {
      // Default: set registrationDeadline to 24h before startDate if not provided
      const start = new Date(value.startDate);
      if (!isNaN(start.getTime())) {
        const defaultDeadline = new Date(start.getTime() - 24 * 60 * 60 * 1000);
        value.registrationDeadline = defaultDeadline;
      }
    }

    // Attach creator
    value.creator = req.user._id;

    const created = await createTrip(value);
    return res.status(201).json({ message: 'Trip created', event: created });
  } catch (err) {
    console.error('Create trip error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createConferenceHandler = async (req, res) => {
  try {
    const { error, value } = conferenceCreateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Attach creator
    value.creator = req.user._id;

    const created = await createConference(value);
    return res.status(201).json({ message: 'Conference created', event: created });
  } catch (err) {
    console.error('Create conference error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Create a gym session (Req 84)
 * Only EventOffice can create gym sessions
 */
export const createGymSessionHandler = async (req, res) => {
  try {
    const { error, value } = gymSessionCreateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Attach creator
    value.creator = req.user._id;

    const created = await createGymSession(value);
    return res.status(201).json({ message: 'Gym session created', event: created });
  } catch (err) {
    console.error('Create gym session error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Cancel a gym session (Req 85)
 * Only EventOffice can cancel gym sessions
 */
export const cancelGymSessionHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if it's a gym session
    if (event.type !== 'GymSession') {
      return res.status(400).json({ message: 'This endpoint is only for gym sessions' });
    }

    // Check if already cancelled
    if (event.status === 'Cancelled') {
      return res.status(400).json({ message: 'Gym session is already cancelled' });
    }

    // Cancel the session
    const cancelled = await cancelGymSession(eventId);

    return res.status(200).json({ 
      message: 'Gym session cancelled successfully',
      event: cancelled
    });

  } catch (err) {
    console.error('Cancel gym session error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Edit a gym session (Req 86)
 * Only date, time, and duration can be edited
 * Only EventOffice can edit gym sessions
 */
export const editGymSessionHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if it's a gym session
    if (event.type !== 'GymSession') {
      return res.status(400).json({ message: 'This endpoint is only for gym sessions' });
    }

    // Validate update data (only startDate and durationMinutes allowed)
    const { error, value } = gymSessionUpdateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // If durationMinutes is updated, recalculate endDate
    if (value.durationMinutes) {
      const startDate = value.startDate ? new Date(value.startDate) : new Date(event.startDate);
      const endDate = new Date(startDate);
      endDate.setMinutes(endDate.getMinutes() + value.durationMinutes);
      value.endDate = endDate;
    } else if (value.startDate) {
      // If only startDate is updated, recalculate endDate with existing duration
      const endDate = new Date(value.startDate);
      endDate.setMinutes(endDate.getMinutes() + event.durationMinutes);
      value.endDate = endDate;
    }

    // Update the session
    const updated = await updateEvent(eventId, value);

    return res.status(200).json({ 
      message: 'Gym session updated successfully',
      event: updated
    });

  } catch (err) {
    console.error('Edit gym session error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Create a workshop (Req 35)
 * Only Professors can create workshops
 */
export const createWorkshopHandler = async (req, res) => {
  try {
    const { error, value } = workshopCreateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Validate that registration deadline is before start date
    if (new Date(value.registrationDeadline) >= new Date(value.startDate)) {
      return res.status(400).json({ message: 'Registration deadline must be before the workshop start date' });
    }

    // Validate that end date is after start date
    if (new Date(value.endDate) <= new Date(value.startDate)) {
      return res.status(400).json({ message: 'Workshop end date must be after start date' });
    }

    // Attach creator (professor)
    value.creator = req.user._id;

    const created = await createWorkshop(value);
    return res.status(201).json({ message: 'Workshop created successfully', event: created });
  } catch (err) {
    console.error('Create workshop error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get all workshops created by the logged-in professor (Req 37)
 */
export const getMyWorkshopsHandler = async (req, res) => {
  try {
    const workshops = await getWorkshopsByCreator(req.user._id);
    return res.status(200).json({ workshops });
  } catch (err) {
    console.error('Get my workshops error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get participants for a professor's workshop
 * Shows list of registered participants and remaining spots
 */
export const getWorkshopParticipantsHandler = async (req, res) => {
  try {
    // Validate eventId parameter
    const { error } = eventIdParamSchema.validate(req.params);
    if (error) {
      return res.status(400).json({ 
        message: error.details.map(d => d.message).join(', ') 
      });
    }

    const { eventId } = req.params;
    const professorId = req.user._id;

    const result = await getWorkshopParticipants(eventId, professorId);
    
    return res.status(200).json({
      message: 'Workshop participants retrieved successfully',
      ...result
    });
  } catch (err) {
    console.error('Get workshop participants error:', err);
    
    // Handle specific error messages
    if (err.message === 'Workshop not found') {
      return res.status(404).json({ message: err.message });
    }
    if (err.message === 'This endpoint is only for workshops') {
      return res.status(400).json({ message: err.message });
    }
    if (err.message === 'You can only view participants for workshops you created') {
      return res.status(403).json({ message: err.message });
    }
    
    return res.status(500).json({ message: 'Server error while fetching participants' });
  }
};

/**
 * Get all workshops for EventsOffice to review
 * Query parameter: status (optional) - filter by Pending, Published, or Rejected
 */
export const getAllWorkshopsHandler = async (req, res) => {
  try {
    const { status, page, limit, search } = req.query;

    // Normalize status to Title Case for DB query while accepting lower-case from client
    let normalizedStatus = null;
    if (status) {
      normalizedStatus = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
      if (!['Pending', 'Published', 'Rejected', 'Cancelled'].includes(normalizedStatus)) {
        return res.status(400).json({
          message: 'Invalid status. Must be one of: Pending, Published, Rejected, Cancelled'
        });
      }
    }

    const result = await getAllWorkshops({
      status: normalizedStatus,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10,
      search: search || undefined
    });

    return res.status(200).json({
      workshops: result.workshops,
      pagination: result.pagination,
      filter: normalizedStatus || 'all'
    });
  } catch (err) {
    console.error('Get all workshops error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Publish a workshop (Req 40)
 * EventOffice accepts and publishes a workshop created by a professor
 */
export const publishWorkshopHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify it's a workshop
    if (event.type !== 'Workshop') {
      return res.status(400).json({ message: 'Only workshops can be published through this endpoint' });
    }

    // Verify it's in Pending status
    if (event.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot publish workshop with status: ${event.status}. Only pending workshops can be published.` });
    }

    // Publish the workshop
    const publishedWorkshop = await publishWorkshop(eventId, req.user._id);

    return res.status(200).json({
      message: 'Workshop published successfully',
      event: publishedWorkshop
    });

  } catch (err) {
    console.error('Publish workshop error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Reject a workshop (Req 41)
 * EventOffice rejects a workshop with a reason
 */
export const rejectWorkshopHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Validate request body
    const { error, value } = rejectWorkshopSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify it's a workshop
    if (event.type !== 'Workshop') {
      return res.status(400).json({ message: 'Only workshops can be rejected through this endpoint' });
    }

    // Verify it's in Pending status
    if (event.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot reject workshop with status: ${event.status}. Only pending workshops can be rejected.` });
    }

    // Reject the workshop
    const rejectedWorkshop = await rejectWorkshop(eventId, req.user._id, value.reason);

    return res.status(200).json({
      message: 'Workshop rejected',
      event: rejectedWorkshop
    });

  } catch (err) {
    console.error('Reject workshop error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Request edits for a workshop (Req 42)
 * EventOffice requests changes to workshop details
 */
export const requestWorkshopEditsHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Validate request body
    const { error, value } = requestEditsSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify it's a workshop
    if (event.type !== 'Workshop') {
      return res.status(400).json({ message: 'Only workshops can have edit requests through this endpoint' });
    }

    // Verify it's in Pending status
    if (event.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot request edits for workshop with status: ${event.status}. Only pending workshops can have edit requests.` });
    }

    // Request edits
    const updatedWorkshop = await requestWorkshopEdits(eventId, req.user._id, value.editRequests);

    return res.status(200).json({
      message: 'Edit requests sent to professor',
      event: updatedWorkshop
    });

  } catch (err) {
    console.error('Request workshop edits error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Update workshop status (Unified endpoint)
 * EventOffice can publish, reject, or request edits for a workshop
 * PATCH /api/events/workshops/:eventId/status
 */
export const updateWorkshopStatusHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Validate request body
    const { error, value } = updateWorkshopStatusSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify it's a workshop
    if (event.type !== 'Workshop') {
      return res.status(400).json({ message: 'Only workshops can have status updates through this endpoint' });
    }

    // Verify it's in Pending status
    if (event.status !== 'Pending') {
      return res.status(400).json({ 
        message: `Cannot update workshop with status: ${event.status}. Only pending workshops can have status updates.` 
      });
    }

    const { status, comment } = value;
    
    // Check if trying to request edits when there's already a pending edit request
    if (status === 'edits_requested' && event.editRequestPending === true) {
      return res.status(400).json({
        message: 'Cannot request edits: This workshop already has pending edit requests. Please wait for the professor to submit updates.'
      });
    }

    let updatedWorkshop;
    let message;

    // Route to appropriate service function based on status
    switch (status) {
      case 'published':
        updatedWorkshop = await publishWorkshop(eventId, req.user._id);
        message = 'Workshop published successfully';
        break;
      
      case 'rejected':
        updatedWorkshop = await rejectWorkshop(eventId, req.user._id, comment);
        message = 'Workshop rejected';
        break;
      
      case 'edits_requested':
        updatedWorkshop = await requestWorkshopEdits(eventId, req.user._id, comment);
        message = 'Edit requests sent to professor';
        break;
      
      default:
        return res.status(400).json({ message: `Invalid status: ${status}` });
    }

    return res.status(200).json({
      message,
      event: updatedWorkshop
    });

  } catch (err) {
    console.error('Update workshop status error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateEventHandler = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    // Get event first to determine type
    const event = await findEventById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    // Choose validator based on event type
    let schema;
    if (event.type === 'Bazaar') {
      schema = bazaarUpdateSchema;
    } else if (event.type === 'Trip') {
      schema = tripUpdateSchema;
    } else if (event.type === 'Conference') {
      schema = conferenceUpdateSchema;
    } else if (event.type === 'GymSession') {
      schema = gymSessionUpdateSchema;
    } else if (event.type === 'Workshop') {
      schema = workshopUpdateSchema;
    } else {
      // Default to bazaar schema for now, will add others later
      schema = bazaarUpdateSchema;
    }

    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });

    // Only allow edits before start
    if (event.startDate && new Date() >= new Date(event.startDate)) {
      return res.status(400).json({ message: "Can't edit an event that has already started" });
    }

    // Check ownership (route already verified role: Admin/EventOffice/Vendor)
    const isOwner = event.creator && event.creator.toString() === req.user._id.toString();
    const isPrivilegedRole = [ROLES.ADMIN, ROLES.EVENT_OFFICE].includes(req.user.role);
    
    if (!isOwner && !isPrivilegedRole) {
      return res.status(403).json({ message: 'You can only edit your own events' });
    }

    const updated = await updateEvent(eventId, value);
    return res.status(200).json({ message: 'Event updated', event: updated });
  } catch (err) {
    console.error('Update event error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get all events with filtering, sorting, and pagination
 * Public endpoint - no authentication required
 */
export const getAllEventsHandler = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = eventsQuerySchema.validate(req.query, { abortEarly: false });
    
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters',
        errors: error.details.map(d => d.message)
      });
    }

    // Add userId to options if user is authenticated
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;
    const options = {
      ...value,
      userId
    };

    // Get events from service
    const result = await getAllEvents(options);

    // Return success response
    return res.status(200).json({
      message: 'Events retrieved successfully',
      data: result.events,
      pagination: result.pagination
    });

  } catch (err) {
    console.error('Get all events error:', err);
    return res.status(500).json({ 
      message: 'Server error while fetching events',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

/**
 * Get single event by ID
 * Public endpoint
 */
export const getEventByIdHandler = async (req, res) => {
  try {
    const { eventId } = req.params;
    // Guard: ensure eventId looks like a Mongo ObjectId to avoid CastErrors
    if (!/^[0-9a-fA-F]{24}$/.test(eventId)) {
      return res.status(400).json({ message: 'Invalid event id' });
    }

    // Get userId if user is authenticated
    const userId = (req.user && (req.user._id?.toString?.() || req.user.id)) || null;

    const event = await findEventById(eventId, userId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    return res.status(200).json({ message: 'Event retrieved', data: event });
  } catch (err) {
    console.error('Get event by ID error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Delete an event (Req 48)
 * Only Admin/EventOffice can delete events
 * Events can only be deleted if no one has registered for them
 */
export const deleteEventHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if anyone has registered for this event (excluding cancelled registrations)
    const registrationCount = await getEventRegistrationCount(eventId);
    if (registrationCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete event with existing registrations',
        registrationCount 
      });
    }

    // Delete the event
    await deleteEvent(eventId);

    return res.status(200).json({ 
      message: 'Event deleted successfully',
      deletedEvent: {
        id: event._id,
        name: event.name,
        type: event.type
      }
    });

  } catch (err) {
    console.error('Delete event error:', err);
    return res.status(500).json({ 
      message: 'Server error while deleting event',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

/**
 * Archive an event (Req 47)
 * EventOffice can archive events that have already passed
 * PATCH /api/events/:eventId/archive
 */
export const archiveEventHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is already archived
    if (event.archived) {
      return res.status(400).json({ message: 'Event is already archived' });
    }

    // Check if event has ended (optional - can archive any event)
    const now = new Date();
    if (event.endDate && event.endDate > now) {
      return res.status(400).json({ 
        message: 'Cannot archive event that has not ended yet',
        endDate: event.endDate
      });
    }

    // Archive the event
    const archivedEvent = await archiveEvent(eventId, req.user._id);

    return res.status(200).json({
      message: 'Event archived successfully',
      event: archivedEvent
    });

  } catch (err) {
    console.error('Archive event error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Unarchive an event (Req 47)
 * EventOffice can unarchive events
 * PATCH /api/events/:eventId/unarchive
 */
export const unarchiveEventHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is archived
    if (!event.archived) {
      return res.status(400).json({ message: 'Event is not archived' });
    }

    // Unarchive the event
    const unarchivedEvent = await unarchiveEvent(eventId);

    return res.status(200).json({
      message: 'Event unarchived successfully',
      event: unarchivedEvent
    });

  } catch (err) {
    console.error('Unarchive event error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Auto-archive all past events (Req 47)
 * EventOffice can trigger automatic archiving of all events that have passed
 * POST /api/events/archive/auto
 */
export const autoArchivePastEventsHandler = async (req, res) => {
  try {
    const result = await autoArchivePastEvents(req.user._id);

    return res.status(200).json(result);

  } catch (err) {
    console.error('Auto-archive past events error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Export event registrations to Excel (Req 49)
 * EventOffice can export names of those registered for any event (except conferences)
 * GET /api/events/:eventId/export
 */
export const exportEventRegistrationsHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    const result = await exportEventRegistrations(eventId);

    // Generate filename with event name and date
    const sanitizedEventName = result.event.name.replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `${sanitizedEventName}_Registrations_${dateStr}.xlsx`;

    // Set headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', result.buffer.length);

    // Send the buffer
    return res.send(result.buffer);

  } catch (err) {
    console.error('Export event registrations error:', err);
    
    // Handle specific errors
    if (err.message === 'Event not found') {
      return res.status(404).json({ message: 'Event not found' });
    }
    if (err.message === 'Cannot export registrations for conferences') {
      return res.status(400).json({ message: 'Cannot export registrations for conferences' });
    }
    
    return res.status(500).json({ message: 'Server error while exporting registrations' });
  }
};

/**
 * Update access restrictions for an event (Req 50)
 * EventOffice can restrict events to specific user roles
 * PATCH /api/events/:eventId/restrictions
 */
export const updateEventRestrictionsHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Validate request body
    const { error, value } = updateRestrictionsSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({ message: error.details.map(d => d.message).join(', ') });
    }

    const { restrictedTo } = value;

    // Check if event exists
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Update restrictions
    const updatedEvent = await updateEventRestrictions(eventId, restrictedTo);

    const restrictionMessage = !restrictedTo || restrictedTo.length === 0
      ? 'Event is now open to all users'
      : `Event is now restricted to: ${restrictedTo.join(', ')}`;

    return res.status(200).json({
      message: 'Event restrictions updated successfully',
      restrictionMessage,
      event: updatedEvent
    });

  } catch (err) {
    console.error('Update event restrictions error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Upload hero image for an event
 * POST /api/events/:eventId/hero-image
 */
export const uploadEventHeroImageHandler = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file'
      });
    }

    // Validate file buffer
    validateFileBuffer(req.file.buffer);

    // Get event
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false, 
        message: 'Event not found' 
      });
    }

    // Verify ownership
    if (!verifyEventOwnership(event, req.user._id, req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this event'
      });
    }

    // Upload image (replaces old one if exists)
    const uploadResult = await replaceImage(
      req.file.buffer,
      event.heroImage?.publicId,
      {
        folder: UPLOAD_FOLDERS.EVENT_IMAGES,
        publicId: generatePublicId('event_hero', eventId),
        transformation: IMAGE_TRANSFORMATIONS.EVENT_HERO
      }
    );

    // Update event
    const updatedEvent = await updateEvent(eventId, {
      heroImage: {
        url: uploadResult.url,
        publicId: uploadResult.publicId
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Hero image uploaded successfully',
      data: { heroImage: updatedEvent.heroImage }
    });

  } catch (error) {
    console.error('Error uploading event hero image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload hero image',
      error: error.message
    });
  }
};

/**
 * Upload gallery images for an event
 * POST /api/events/:eventId/images
 */
export const uploadEventGalleryImagesHandler = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one image'
      });
    }

    // Get event
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false, 
        message: 'Event not found' 
      });
    }

    // Verify ownership
    if (!verifyEventOwnership(event, req.user._id, req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this event'
      });
    }

    // Check if adding these images would exceed the limit
    const currentImageCount = event.images?.length || 0;
    const newImageCount = req.files.length;
    const totalCount = currentImageCount + newImageCount;

    if (totalCount > 5) {
      return res.status(400).json({
        success: false,
        message: `Cannot upload ${newImageCount} image(s). Current: ${currentImageCount}, Maximum: 5. You can upload ${5 - currentImageCount} more image(s).`
      });
    }

    // Validate all files first
    req.files.forEach(file => validateFileBuffer(file.buffer));

    // Upload all images with rollback on failure
    const uploadedImages = [];
    try {
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        const uploadResult = await uploadImage(file.buffer, {
          folder: UPLOAD_FOLDERS.EVENT_IMAGES,
          publicId: generatePublicId(`event_${eventId}`, `img_${Date.now()}_${i}`),
          transformation: IMAGE_TRANSFORMATIONS.EVENT_THUMBNAIL
        });
        
        uploadedImages.push({
          url: uploadResult.url,
          publicId: uploadResult.publicId
        });
      }

      // All uploads successful, update event
      const updatedEvent = await updateEvent(eventId, {
        images: [...(event.images || []), ...uploadedImages]
      });

      return res.status(200).json({
        success: true,
        message: `${uploadedImages.length} image(s) uploaded successfully`,
        data: { images: updatedEvent.images }
      });

    } catch (uploadError) {
      // Rollback: delete any successfully uploaded images
      console.error('Error during gallery upload, rolling back:', uploadError);
      
      for (const image of uploadedImages) {
        try {
          await deleteImage(image.publicId);
        } catch (deleteError) {
          console.error('Error deleting image during rollback:', deleteError);
        }
      }

      throw uploadError;
    }

  } catch (error) {
    console.error('Error uploading event gallery images:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload gallery images',
      error: error.message
    });
  }
};

/**
 * Delete hero image from an event
 * DELETE /api/events/:eventId/hero-image
 */
export const deleteEventHeroImageHandler = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Get event
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false, 
        message: 'Event not found' 
      });
    }

    // Verify ownership
    if (!verifyEventOwnership(event, req.user._id, req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this event'
      });
    }

    // Check if hero image exists
    if (!event.heroImage || !event.heroImage.publicId) {
      return res.status(404).json({
        success: false,
        message: 'No hero image found for this event'
      });
    }

    // Delete from Cloudinary
    await deleteImage(event.heroImage.publicId);

    // Update event (set to null)
    const updatedEvent = await updateEvent(eventId, {
      heroImage: null
    });

    return res.status(200).json({
      success: true,
      message: 'Hero image deleted successfully',
      data: { event: updatedEvent }
    });

  } catch (error) {
    console.error('Error deleting event hero image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete hero image',
      error: error.message
    });
  }
};

/**
 * Delete a specific gallery image from an event
 * DELETE /api/events/:eventId/images/:publicId
 */
export const deleteEventGalleryImageHandler = async (req, res) => {
  try {
    const { eventId, publicId } = req.params;

    // Get event
    const event = await findEventById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false, 
        message: 'Event not found' 
      });
    }

    // Verify ownership
    if (!verifyEventOwnership(event, req.user._id, req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this event'
      });
    }

    // Check if image exists in gallery
    const imageIndex = event.images?.findIndex(img => img.publicId === publicId);
    if (imageIndex === -1 || imageIndex === undefined) {
      return res.status(404).json({
        success: false,
        message: 'Image not found in event gallery'
      });
    }

    // Delete from Cloudinary
    await deleteImage(publicId);

    // Remove from images array
    const updatedImages = event.images.filter(img => img.publicId !== publicId);
    const updatedEvent = await updateEvent(eventId, {
      images: updatedImages
    });

    return res.status(200).json({
      success: true,
      message: 'Gallery image deleted successfully',
      data: { images: updatedEvent.images }
    });

  } catch (error) {
    console.error('Error deleting event gallery image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete gallery image',
      error: error.message
    });
  }
};
