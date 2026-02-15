import mongoose from 'mongoose';
const { Schema } = mongoose;

const eventCommentSchema = new Schema({
  event: { 
    type: Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true,
    index: true
  },
  user: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  comment: { 
    type: String, 
    required: true,
    maxlength: 2000
  },
  // Allow users to edit their comments
  editedAt: { 
    type: Date, 
    default: null 
  },
  // Soft delete
  deletedAt: { 
    type: Date, 
    default: null 
  }
}, { timestamps: true });

// Compound index for querying comments by event
eventCommentSchema.index({ event: 1, createdAt: -1 });

// Index for querying user's comments
eventCommentSchema.index({ user: 1, createdAt: -1 });

// Method to soft delete comment
eventCommentSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Method to restore deleted comment
eventCommentSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Query helper to exclude soft deleted comments
eventCommentSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Pre-find middleware to exclude soft deleted by default
eventCommentSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

export default mongoose.model('EventComment', eventCommentSchema);
