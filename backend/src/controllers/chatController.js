import ChatMessage from '../models/ChatMessage.js';
import Event from '../models/Event.js';

/**
 * Chat Controller
 * Handles REST API endpoints for chat history retrieval
 */

/**
 * Get chat message history for a specific event
 * Returns non-deleted messages sorted chronologically with sender details
 * @route GET /api/chat/:eventId
 * @access Private (requires authentication)
 */
export const getChatHistory = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { limit = 100 } = req.query; // Default limit: 100 messages

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        message: 'Event not found',
      });
    }

    // Fetch non-deleted messages from database
    const messages = await ChatMessage.find({
      eventId,
      isDeleted: false, // Exclude soft-deleted messages
    })
      .sort({ timestamp: 1 }) // Sort chronologically (oldest first)
      .limit(parseInt(limit, 10))
      .populate({
        path: 'senderId',
        select: 'name firstName lastName role profilePicture',
      })
      .lean(); // Return plain JavaScript objects for better performance

    // Format messages with conditional display name based on user role
    const formattedMessages = messages.map((message) => {
      // Handle case where sender might be deleted/not found
      if (!message.senderId) {
        return {
          _id: message._id,
          eventId: message.eventId,
          senderId: null,
          senderName: 'Unknown User',
          senderRole: null,
          senderProfilePicture: null,
          messageContent: message.messageContent,
          timestamp: message.timestamp,
          isEdited: message.isEdited,
          editableUntil: message.editableUntil,
        };
      }

      // Construct display name based on user role
      let senderName;
      if (message.senderId.role === 'Vendor') {
        // Vendors use 'name' field
        senderName = message.senderId.name || 'Unknown Vendor';
      } else {
        // Students, Staff, Professors, TAs use 'firstName' and 'lastName'
        if (message.senderId.firstName && message.senderId.lastName) {
          senderName = `${message.senderId.firstName} ${message.senderId.lastName}`;
        } else {
          senderName = message.senderId.name || 'Unknown User';
        }
      }

      return {
        _id: message._id,
        eventId: message.eventId,
        senderId: message.senderId._id,
        senderName,
        senderRole: message.senderId.role,
        senderProfilePicture: message.senderId.profilePicture,
        messageContent: message.messageContent,
        timestamp: message.timestamp,
        isEdited: message.isEdited,
        editableUntil: message.editableUntil,
      };
    });

    // Return formatted chat history
    res.status(200).json({
      message: 'Chat history retrieved successfully',
      data: {
        eventId,
        eventTitle: event.title,
        messageCount: formattedMessages.length,
        messages: formattedMessages,
      },
    });
  } catch (error) {
    console.error('❌ Error in getChatHistory:', error);
    res.status(500).json({
      message: 'Failed to retrieve chat history',
      error: error.message,
    });
  }
};

/**
 * Get chat statistics for an event (optional enhancement)
 * Returns message count, participant count, etc.
 * @route GET /api/chat/:eventId/stats
 * @access Private (requires authentication)
 */
export const getChatStats = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        message: 'Event not found',
      });
    }

    // Get total message count (including deleted)
    const totalMessages = await ChatMessage.countDocuments({ eventId });

    // Get active message count (excluding deleted)
    const activeMessages = await ChatMessage.countDocuments({
      eventId,
      isDeleted: false,
    });

    // Get unique participant count
    const participants = await ChatMessage.distinct('senderId', { eventId });

    // Get latest message timestamp
    const latestMessage = await ChatMessage.findOne({ eventId })
      .sort({ timestamp: -1 })
      .select('timestamp');

    res.status(200).json({
      message: 'Chat statistics retrieved successfully',
      data: {
        eventId,
        eventTitle: event.title,
        totalMessages,
        activeMessages,
        deletedMessages: totalMessages - activeMessages,
        uniqueParticipants: participants.length,
        lastMessageAt: latestMessage ? latestMessage.timestamp : null,
      },
    });
  } catch (error) {
    console.error('❌ Error in getChatStats:', error);
    res.status(500).json({
      message: 'Failed to retrieve chat statistics',
      error: error.message,
    });
  }
};
