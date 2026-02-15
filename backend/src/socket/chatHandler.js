import ChatMessage from '../models/ChatMessage.js';
import Event from '../models/Event.js';
import mongoose from 'mongoose';

// Simple profanity filter - replace bad words with asterisks
const profanityFilter = (text) => {
  const badWords = [
    'damn', 'hell', 'shit', 'fuck', 'ass', 'bitch', 'bastard', 'crap',
    'dick', 'pussy', 'cock', 'asshole', 'motherfucker', 'bullshit',
    'piss', 'slut', 'whore', 'fag', 'nigger', 'cunt'
  ];
  
  let filtered = text;
  badWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    filtered = filtered.replace(regex, '****');
  });
  
  return filtered;
};

/**
 * Register Chat Event Handlers
 * Handles all Socket.io events for the group chat feature
 * @param {Server} io - Socket.io server instance
 */
export const registerChatHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`💬 Chat handler ready for user ${socket.userId}`);

    /**
     * Event: join_event
     * User joins a specific event's chat room
     * Validates event existence before allowing join
     */
    socket.on('join_event', async (data, callback) => {
      try {
        const { eventId } = data;

        // Validate eventId format
        if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
          const error = { message: 'Invalid event ID format' };
          console.log(`❌ Join failed: ${error.message}`);
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Check if event exists in database
        const event = await Event.findById(eventId);
        if (!event) {
          const error = { message: 'Event not found' };
          console.log(`❌ Join failed: Event ${eventId} not found`);
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Join the Socket.io room (room name = eventId)
        socket.join(eventId);
        console.log(`✅ User ${socket.userId} joined chat room for event ${eventId}`);

        // Notify user of successful join
        const response = {
          success: true,
          message: `Joined chat for event: ${event.title}`,
          eventId,
        };

        // Use callback if provided, otherwise emit event
        if (callback) {
          callback(response);
        } else {
          socket.emit('joined_event', response);
        }
      } catch (error) {
        console.error('❌ Error in join_event:', error);
        const errorResponse = { message: 'Failed to join event chat' };
        return callback ? callback(errorResponse) : socket.emit('error', errorResponse);
      }
    });

    /**
     * Event: send_message
     * User sends a message to the event chat room
     * Applies profanity filter, saves to DB, and broadcasts to room
     */
    socket.on('send_message', async (data, callback) => {
      try {
        const { eventId, messageContent } = data;

        // Validate input
        if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
          const error = { message: 'Invalid event ID' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        if (!messageContent || typeof messageContent !== 'string' || messageContent.trim().length === 0) {
          const error = { message: 'Message content is required' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Check if event exists
        const event = await Event.findById(eventId);
        if (!event) {
          const error = { message: 'Event not found' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Apply profanity filter to message content
        const sanitizedContent = profanityFilter(messageContent.trim());

        // Create timestamp and editableUntil (15 minutes from now)
        const timestamp = new Date();
        const editableUntil = new Date(timestamp.getTime() + 15 * 60 * 1000);

        // Save message to database
        const chatMessage = new ChatMessage({
          eventId,
          senderId: socket.user._id,
          messageContent: sanitizedContent,
          timestamp,
          editableUntil,
          isEdited: false,
          isDeleted: false,
        });

        await chatMessage.save();

        // Populate sender details for broadcasting
        await chatMessage.populate({
          path: 'senderId',
          select: 'name firstName lastName role profilePicture',
        });

        // Format message for clients with display name
        const formattedMessage = {
          _id: chatMessage._id,
          eventId: chatMessage.eventId,
          senderId: chatMessage.senderId._id,
          senderName: getSenderDisplayName(chatMessage.senderId),
          senderRole: chatMessage.senderId.role,
          senderProfilePicture: chatMessage.senderId.profilePicture,
          messageContent: chatMessage.messageContent,
          timestamp: chatMessage.timestamp,
          isEdited: chatMessage.isEdited,
          editableUntil: chatMessage.editableUntil,
        };

        // Broadcast message to all users in the event room
        io.to(eventId).emit('new_message', formattedMessage);

        console.log(`📤 Message sent by user ${socket.userId} to event ${eventId}`);

        // Send confirmation to sender
        if (callback) {
          callback({ success: true, message: formattedMessage });
        }
      } catch (error) {
        console.error('❌ Error in send_message:', error);
        const errorResponse = { message: 'Failed to send message' };
        return callback ? callback(errorResponse) : socket.emit('error', errorResponse);
      }
    });

    /**
     * Event: update_message
     * User edits their own message (within 15-minute window)
     * Applies profanity filter and broadcasts update to room
     */
    socket.on('update_message', async (data, callback) => {
      try {
        const { messageId, newContent } = data;

        // Validate input
        if (!messageId || !mongoose.Types.ObjectId.isValid(messageId)) {
          const error = { message: 'Invalid message ID' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        if (!newContent || typeof newContent !== 'string' || newContent.trim().length === 0) {
          const error = { message: 'New message content is required' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Find the message
        const message = await ChatMessage.findById(messageId);
        if (!message) {
          const error = { message: 'Message not found' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Check if message is deleted
        if (message.isDeleted) {
          const error = { message: 'Cannot edit deleted message' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Verify ownership
        if (message.senderId.toString() !== socket.user._id.toString()) {
          const error = { message: 'Unauthorized: You can only edit your own messages' };
          console.log(`❌ Edit failed: User ${socket.userId} attempted to edit message owned by ${message.senderId}`);
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Check if message is still editable (within 15-minute window)
        if (!message.isEditableNow()) {
          const error = { message: 'Edit window expired. Messages can only be edited within 15 minutes.' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Apply profanity filter
        const sanitizedContent = profanityFilter(newContent.trim());

        // Update message in database
        message.messageContent = sanitizedContent;
        message.isEdited = true;
        await message.save();

        // Prepare update payload (minimal format as requested)
        const updatePayload = {
          messageId: message._id,
          newContent: message.messageContent,
          isEdited: true,
        };

        // Broadcast update to all users in the event room
        io.to(message.eventId.toString()).emit('message_updated', updatePayload);

        console.log(`✏️ Message ${messageId} updated by user ${socket.userId}`);

        // Send confirmation to sender
        if (callback) {
          callback({ success: true, ...updatePayload });
        }
      } catch (error) {
        console.error('❌ Error in update_message:', error);
        const errorResponse = { message: 'Failed to update message' };
        return callback ? callback(errorResponse) : socket.emit('error', errorResponse);
      }
    });

    /**
     * Event: delete_message
     * User soft-deletes their own message
     * Broadcasts deletion to room
     */
    socket.on('delete_message', async (data, callback) => {
      try {
        const { messageId } = data;

        // Validate input
        if (!messageId || !mongoose.Types.ObjectId.isValid(messageId)) {
          const error = { message: 'Invalid message ID' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Find the message
        const message = await ChatMessage.findById(messageId);
        if (!message) {
          const error = { message: 'Message not found' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Check if already deleted
        if (message.isDeleted) {
          const error = { message: 'Message already deleted' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Verify ownership
        if (message.senderId.toString() !== socket.user._id.toString()) {
          const error = { message: 'Unauthorized: You can only delete your own messages' };
          console.log(`❌ Delete failed: User ${socket.userId} attempted to delete message owned by ${message.senderId}`);
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Soft delete the message
        message.isDeleted = true;
        await message.save();

        // Prepare delete payload (minimal format as requested)
        const deletePayload = {
          messageId: message._id,
          isDeleted: true,
        };

        // Broadcast deletion to all users in the event room
        io.to(message.eventId.toString()).emit('message_deleted', deletePayload);

        console.log(`🗑️ Message ${messageId} deleted by user ${socket.userId}`);

        // Send confirmation to sender
        if (callback) {
          callback({ success: true, ...deletePayload });
        }
      } catch (error) {
        console.error('❌ Error in delete_message:', error);
        const errorResponse = { message: 'Failed to delete message' };
        return callback ? callback(errorResponse) : socket.emit('error', errorResponse);
      }
    });

    /**
     * Event: leave_event
     * User leaves a specific event's chat room
     */
    socket.on('leave_event', (data, callback) => {
      try {
        const { eventId } = data;

        if (!eventId) {
          const error = { message: 'Event ID is required' };
          return callback ? callback(error) : socket.emit('error', error);
        }

        // Leave the Socket.io room
        socket.leave(eventId);
        console.log(`👋 User ${socket.userId} left chat room for event ${eventId}`);

        const response = { success: true, message: 'Left event chat', eventId };

        if (callback) {
          callback(response);
        } else {
          socket.emit('left_event', response);
        }
      } catch (error) {
        console.error('❌ Error in leave_event:', error);
        const errorResponse = { message: 'Failed to leave event chat' };
        return callback ? callback(errorResponse) : socket.emit('error', errorResponse);
      }
    });

    /**
     * Event: disconnect
     * Automatic cleanup when user disconnects
     */
    socket.on('disconnect', () => {
      console.log(`🔌 User ${socket.userId} disconnected from chat`);
      // Socket.io automatically removes user from all rooms on disconnect
    });
  });
};

/**
 * Helper: Get sender display name based on user role
 * Vendors use 'name', others use 'firstName lastName'
 * @param {Object} sender - Populated sender object
 * @returns {string} Display name
 */
function getSenderDisplayName(sender) {
  if (sender.role === 'Vendor') {
    return sender.name || 'Unknown Vendor';
  }
  if (sender.firstName && sender.lastName) {
    return `${sender.firstName} ${sender.lastName}`;
  }
  return sender.name || 'Unknown User';
}
