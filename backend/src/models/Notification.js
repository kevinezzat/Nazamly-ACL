import mongoose from 'mongoose';
const { Schema } = mongoose;

const notificationSchema = new Schema({
  recipient: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true // Index for faster queries by recipient
  },
  type: { 
    type: String, 
    enum: [
      'workshop_submission',
      'event_cancelled', 
      'registration_confirmed',
      'booth_application_status',
      'event_published',
      'workshop_rejected',
      'workshop_edits_requested',
      'loyalty_partner_added',
      'vendor_application_pending',
      'event_reminder',
      'wallet_refund',
      'points_awarded',
      'points_deducted',
      'ushering_cancellation',
      'ushering_capacity_reached',
      'ushering_form_deleted'
    ], 
    required: true 
  },
  message: { 
    type: String, 
    required: true 
  },
  relatedEvent: { 
    type: Schema.Types.ObjectId, 
    ref: 'Event',
    default: null 
  },
  relatedUser: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  read: { 
    type: Boolean, 
    default: false,
    index: true // Index for faster unread queries
  },
  // Soft delete
  deletedAt: { 
    type: Date, 
    default: null 
  }
}, { 
  timestamps: true // Automatically adds createdAt and updatedAt
});

// Soft delete method
notificationSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted notification
notificationSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if notification is deleted
notificationSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Mark as read
notificationSchema.methods.markAsRead = function() {
  this.read = true;
  return this.save();
};

// Mark as unread
notificationSchema.methods.markAsUnread = function() {
  this.read = false;
  return this.save();
};

// Query helper to exclude soft deleted documents by default
notificationSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
notificationSchema.query.onlyDeleted = function() {
  return this.where({ deletedAt: { $ne: null } });
};

// Query helper to find unread notifications
notificationSchema.query.unread = function() {
  return this.where({ read: false });
};

// Query helper to find read notifications
notificationSchema.query.read = function() {
  return this.where({ read: true });
};

// Pre-find middleware to exclude soft deleted by default
notificationSchema.pre(/^find/, function(next) {
  // Only apply if deletedAt filter hasn't been explicitly set
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Compound indexes for common queries
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 }); // Get user's notifications sorted by date
notificationSchema.index({ recipient: 1, deletedAt: 1, read: 1 }); // Get unread count
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // Auto-delete after 90 days (optional TTL)

export default mongoose.model('Notification', notificationSchema);
