import mongoose from 'mongoose';
const { Schema } = mongoose;

const eventSchema = new Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['Workshop', 'Trip', 'Bazaar', 'Conference', 'Booth'], required: true },
  description: { type: String },
  location: { type: String },
  startDate: { type: Date },
  endDate: { type: Date },
  registrationDeadline: { type: Date },
  status: { type: String, enum: ['Pending', 'Published', 'Cancelled', 'Rejected'], default: 'Pending' },
  creator: { type: Schema.Types.ObjectId, ref: 'User' },
  // Review workflow fields
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' }, // EventOffice user who reviewed
  reviewedAt: { type: Date }, // When the review happened
  rejectionReason: { type: String }, // Reason for rejection
  editRequests: { type: String }, // Requested edits/changes
  editRequestPending: { type: Boolean, default: false }, // Flag: EventOffice requested edits, waiting for professor to update
  // Professor/Instructor information
  professorName: { type: String }, // For workshops/conferences led by a professor
  // Type specific fields (nullable)
  price: { type: Number },
  capacity: { type: Number },
  agenda: { type: String },
  faculty: { type: String },
  budget: { type: Number },
  participationFee: { type: Number, default: 0, min: 0 }, // Vendor participation fee for bazaars
  // Conference specific fields
  websiteLink: { type: String }, // Conference website link
  fundingSource: { type: String, enum: ['External', 'GUC', null] }, // Source of funding
  extraResources: { type: String }, // Extra required resources
  // Gym session fields
  // Gym session fields were moved to a dedicated GymSession model
  
  // Access restriction fields (Req 50)
  restrictedTo: [{ 
    type: String, 
    enum: ['Student', 'Staff', 'TA', 'Professor', 'Vendor'],
  }], // Empty array = no restrictions (open to all), otherwise restricted to specified roles
  
  // Archive flag for past events
  archived: { type: Boolean, default: false },
  archivedAt: { type: Date, default: null },
  archivedBy: { type: Schema.Types.ObjectId, ref: 'User' }, // EventOffice user who archived
  
  // Rating fields
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0, min: 0 },
  
  // Favorite count
  favoriteCount: { type: Number, default: 0, min: 0 },
  
  // Image fields for event photos
  heroImage: {
    url: { type: String },
    publicId: { type: String }
  },
  images: {
    type: [{
      url: { type: String, required: true },
      publicId: { type: String, required: true }
    }],
    validate: {
      validator: function(arr) {
        return arr.length <= 5;
      },
      message: 'Maximum 5 gallery images allowed'
    },
    default: []
  },
  
  // Soft delete
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

// Soft delete method
eventSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted event
eventSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if event is deleted
eventSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Archive event
eventSchema.methods.archive = function(userId) {
  this.archived = true;
  this.archivedAt = new Date();
  if (userId) {
    this.archivedBy = userId;
  }
  return this.save();
};

// Unarchive event
eventSchema.methods.unarchive = function() {
  this.archived = false;
  this.archivedAt = null;
  this.archivedBy = null;
  return this.save();
};

// Check if event is archived
eventSchema.methods.isArchived = function() {
  return this.archived === true;
};

// Check if user can access event based on restrictions (Req 50)
eventSchema.methods.canUserAccess = function(userRole) {
  // If no restrictions, event is open to all
  if (!this.restrictedTo || this.restrictedTo.length === 0) {
    return true;
  }
  // Check if user's role is in the restricted list
  return this.restrictedTo.includes(userRole);
};

// Check if event is restricted
eventSchema.methods.isRestricted = function() {
  return this.restrictedTo && this.restrictedTo.length > 0;
};

// Query helper to exclude soft deleted documents by default
eventSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
eventSchema.query.onlyDeleted = function() {
  return this.where({ deletedAt: { $ne: null } });
};

// Query helper to exclude archived events
eventSchema.query.notArchived = function() {
  return this.where({ archived: false });
};

// Query helper to find only archived events
eventSchema.query.onlyArchived = function() {
  return this.where({ archived: true });
};

// Pre-find middleware to exclude soft deleted by default
eventSchema.pre(/^find/, function(next) {
  // Only apply if deletedAt filter hasn't been explicitly set
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Cascade delete - Remove related waitlist entries when event is deleted
eventSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  try {
    // Import EventWaitlist model dynamically to avoid circular dependency
    const EventWaitlist = mongoose.model('EventWaitlist');
    await EventWaitlist.deleteMany({ event: this._id });
    console.log(`Deleted waitlist entries for event: ${this._id}`);
    next();
  } catch (error) {
    next(error);
  }
});

eventSchema.pre('deleteMany', async function(next) {
  try {
    // Get all event IDs that will be deleted
    const events = await this.model.find(this.getFilter()).select('_id');
    const eventIds = events.map(e => e._id);
    
    if (eventIds.length > 0) {
      const EventWaitlist = mongoose.model('EventWaitlist');
      const result = await EventWaitlist.deleteMany({ event: { $in: eventIds } });
      console.log(`Deleted ${result.deletedCount} waitlist entries for ${eventIds.length} events`);
    }
    next();
  } catch (error) {
    next(error);
  }
});

// Indexes for query optimization
eventSchema.index({ type: 1, status: 1, startDate: 1 }); // Main filtering + sorting
eventSchema.index({ deletedAt: 1 }); // Soft delete filter
eventSchema.index({ archived: 1 }); // Archive filter
eventSchema.index({ creator: 1 }); // Creator lookup
eventSchema.index({ name: 'text', description: 'text', professorName: 'text' }); // Text search

export default mongoose.model('Event', eventSchema);
