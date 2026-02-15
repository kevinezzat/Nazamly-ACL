import EventComment from '../models/EventComment.js';
import EventRegistration from '../models/EventRegistration.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import { sendCommentDeletionWarningEmail } from './commentDeletionEmail.js';

/**
 * Add a comment to an event (only if user attended)
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @param {string} commentText - Comment text
 * @returns {Promise<Object>} Created comment
 */
export const addComment = async (eventId, userId, commentText) => {
  // 1. Check if event exists
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // 2. Check if user is registered for the event
  const registration = await EventRegistration.findOne({
    event: eventId,
    user: userId
  });

  if (!registration) {
    throw new Error('You must be registered for this event to comment');
  }

  // 3. Check if registration is cancelled
  if (registration.status === 'Cancelled') {
    throw new Error('Cannot comment on an event you cancelled');
  }

  // 4. Check if event has ended
  if (event.endDate && new Date() < new Date(event.endDate)) {
    throw new Error('Cannot comment on an event that has not ended yet');
  }

  // 5. Create the comment
  const comment = new EventComment({
    event: eventId,
    user: userId,
    comment: commentText
  });

  await comment.save();

  // 6. Return populated comment
  return await EventComment.findById(comment._id)
    .populate('user', 'firstName lastName email role')
    .populate('event', 'name type location startDate endDate')
    .lean();
};

/**
 * Get all comments for an event (public - no auth required)
 * @param {string} eventId - Event ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Comments with pagination
 */
export const getEventComments = async (eventId, options = {}) => {
  const {
    page = 1,
    limit = 20,
    sortOrder = 'desc'
  } = options;

  const skip = (page - 1) * limit;

  // Build sort object
  const sort = { createdAt: sortOrder === 'asc' ? 1 : -1 };

  const comments = await EventComment.find({ event: eventId })
    .populate('user', 'firstName lastName role')
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await EventComment.countDocuments({ 
    event: eventId,
    deletedAt: null 
  });

  return {
    comments,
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
 * Get user's own comments
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Comments with pagination
 */
export const getUserComments = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 20,
    sortOrder = 'desc'
  } = options;

  const skip = (page - 1) * limit;

  // Build sort object
  const sort = { createdAt: sortOrder === 'asc' ? 1 : -1 };

  const comments = await EventComment.find({ user: userId })
    .populate('event', 'name type location startDate endDate')
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await EventComment.countDocuments({ 
    user: userId,
    deletedAt: null 
  });

  return {
    comments,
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
 * Update a comment (only by the comment author)
 * @param {string} commentId - Comment ID
 * @param {string} userId - User ID
 * @param {string} newCommentText - New comment text
 * @returns {Promise<Object>} Updated comment
 */
export const updateComment = async (commentId, userId, newCommentText) => {
  const comment = await EventComment.findById(commentId);

  if (!comment) {
    throw new Error('Comment not found');
  }

  // Check if user is the author
  if (comment.user.toString() !== userId.toString()) {
    throw new Error('You can only edit your own comments');
  }

  // Check if comment is deleted
  if (comment.deletedAt) {
    throw new Error('Cannot edit a deleted comment');
  }

  // Update comment
  comment.comment = newCommentText;
  comment.editedAt = new Date();
  await comment.save();

  // Return populated comment
  return await EventComment.findById(comment._id)
    .populate('user', 'firstName lastName email role')
    .populate('event', 'name type location startDate endDate')
    .lean();
};

/**
 * Delete a comment (only by the comment author)
 * @param {string} commentId - Comment ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Deleted comment
 */
export const deleteComment = async (commentId, userId) => {
  const comment = await EventComment.findById(commentId);

  if (!comment) {
    throw new Error('Comment not found');
  }

  // Check if user is the author
  if (comment.user.toString() !== userId.toString()) {
    throw new Error('You can only delete your own comments');
  }

  // Check if already deleted
  if (comment.deletedAt) {
    throw new Error('Comment is already deleted');
  }

  // Soft delete
  await comment.softDelete();

  return { message: 'Comment deleted successfully' };
};

/**
 * Get a single comment by ID
 * @param {string} commentId - Comment ID
 * @returns {Promise<Object>} Comment
 */
export const getCommentById = async (commentId) => {
  const comment = await EventComment.findById(commentId)
    .populate('user', 'firstName lastName email role')
    .populate('event', 'name type location startDate endDate')
    .lean();

  if (!comment) {
    throw new Error('Comment not found');
  }

  return comment;
};

/**
 * Admin delete any comment (Requirement 18)
 * Admin can delete any inappropriate comment regardless of author
 * Sends warning email to comment author (Requirement 21)
 * @param {string} commentId - Comment ID
 * @returns {Promise<Object>} Deleted comment
 */
export const adminDeleteComment = async (commentId) => {
  // Populate comment with user and event data before deletion
  const comment = await EventComment.findById(commentId)
    .populate('user', 'firstName email')
    .populate('event', 'name');

  if (!comment) {
    throw new Error('Comment not found');
  }

  // Check if already deleted
  if (comment.deletedAt) {
    throw new Error('Comment is already deleted');
  }

  // Send warning email to the comment author (Requirement 21)
  if (comment.user && comment.user.email && comment.event) {
    await sendCommentDeletionWarningEmail({
      to: comment.user.email,
      firstName: comment.user.firstName,
      commentText: comment.comment,
      eventName: comment.event.name
    });
  }

  // Soft delete (admin can delete any comment)
  await comment.softDelete();

  return { message: 'Comment deleted successfully by admin' };
};
