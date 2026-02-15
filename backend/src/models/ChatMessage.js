import mongoose from 'mongoose';

/**
 * ChatMessage Schema
 * Stores all chat messages for event-specific chat rooms
 * Supports message editing (within 15-minute window) and soft deletion
 */
const chatMessageSchema = new mongoose.Schema(
  {
    // Reference to the event this message belongs to
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
      index: true, // Index for efficient queries by event
    },

    // Reference to the user who sent the message
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender ID is required'],
      index: true, // Index for efficient queries by sender
    },

    // The actual message content (after profanity filtering)
    messageContent: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
    },

    // Timestamp when the message was originally sent
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
    },

    // Flag indicating if the message has been edited
    isEdited: {
      type: Boolean,
      default: false,
    },

    // Flag for soft deletion (message remains in DB but marked as deleted)
    isDeleted: {
      type: Boolean,
      default: false,
      index: true, // Index for efficient filtering of deleted messages
    },

    // Timestamp until which the message can be edited (timestamp + 15 minutes)
    editableUntil: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields automatically
  }
);

/**
 * Compound Index for Optimized Chat History Retrieval
 * - Efficiently queries messages by eventId sorted by timestamp
 * - Critical for fetching chat history in chronological order
 */
chatMessageSchema.index({ eventId: 1, timestamp: 1 });

/**
 * Compound Index for Filtering Non-Deleted Messages
 * - Efficiently queries active messages by event
 * - Used by the getChatHistory API endpoint
 */
chatMessageSchema.index({ eventId: 1, isDeleted: 1, timestamp: 1 });

/**
 * Pre-save Hook: Set editableUntil timestamp
 * Automatically calculates the edit window (15 minutes from timestamp)
 */
chatMessageSchema.pre('save', function (next) {
  // Only set editableUntil on new messages (not on updates)
  if (this.isNew && !this.editableUntil) {
    this.editableUntil = new Date(this.timestamp.getTime() + 15 * 60 * 1000); // 15 minutes
  }
  next();
});

/**
 * Instance Method: Check if message is still editable
 * @returns {boolean} True if current time is before editableUntil
 */
chatMessageSchema.methods.isEditableNow = function () {
  return new Date() < this.editableUntil;
};

/**
 * Instance Method: Check if user is the message owner
 * @param {mongoose.Types.ObjectId} userId - User ID to check
 * @returns {boolean} True if userId matches senderId
 */
chatMessageSchema.methods.isOwner = function (userId) {
  return this.senderId.toString() === userId.toString();
};

/**
 * Static Method: Get chat history for an event (non-deleted messages only)
 * @param {mongoose.Types.ObjectId} eventId - Event ID
 * @param {number} limit - Maximum number of messages to retrieve (default: 100)
 * @returns {Promise<Array>} Array of messages with populated sender details
 */
chatMessageSchema.statics.getChatHistory = async function (eventId, limit = 100) {
  return this.find({ eventId, isDeleted: false })
    .sort({ timestamp: 1 }) // Oldest first (chronological order)
    .limit(limit)
    .populate({
      path: 'senderId',
      select: 'name firstName lastName role profilePicture',
    })
    .lean(); // Return plain JavaScript objects for better performance
};

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);

export default ChatMessage;
