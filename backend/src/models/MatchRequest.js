import mongoose from 'mongoose';
const { Schema } = mongoose;

const matchRequestSchema = new Schema({
  // User who posted the request
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Court details
  court: {
    type: Schema.Types.ObjectId,
    ref: 'Court',
    required: true,
    index: true
  },
  
  // Sport type for filtering
  sport: {
    type: String,
    enum: ['Basketball', 'Tennis', 'Football'],
    required: true,
    index: true
  },
  
  // Date and time
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  timeSlot: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        // Match format like "10:00 - 11:30"
        return /^([0-1][0-9]|2[0-3]):([0-5][0-9])\s*-\s*([0-1][0-9]|2[0-3]):([0-5][0-9])$/.test(v);
      },
      message: 'Time slot must be in format "HH:MM - HH:MM"'
    }
  },
  
  // Skill level
  skillLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Pro'],
    required: true,
    index: true
  },

  // Capacity management
  capacity: {
    type: Number,
    required: true,
    min: 2,
    default: 2
  },
  
  currentPlayers: {
    type: Number,
    required: true,
    default: 1,
    min: 1
  },
  
  joinedPlayers: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Contact info (email or phone)
  contactInfo: {
    type: String,
    required: true,
    maxlength: 200
  },
  
  // Status
  status: {
    type: String,
    enum: ['Active', 'Cancelled', 'Expired', 'Fulfilled'],
    default: 'Active',
    index: true
  },
  
  // Expiration (auto-expire after the date/time passes)
  expiresAt: {
    type: Date,
    required: true,
    index: true
  },
  
  // Soft delete
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
matchRequestSchema.index({ sport: 1, date: 1, status: 1 });
matchRequestSchema.index({ user: 1, status: 1, createdAt: -1 });
matchRequestSchema.index({ expiresAt: 1, status: 1 }); // For auto-expiration queries
matchRequestSchema.index({ deletedAt: 1 });

// Soft delete methods
matchRequestSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

matchRequestSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

matchRequestSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Cancel request
matchRequestSchema.methods.cancel = function() {
  this.status = 'Cancelled';
  return this.save();
};

// Check if expired
matchRequestSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt;
};

// Auto-expire if past expiration time
matchRequestSchema.methods.checkAndExpire = async function() {
  if (this.status === 'Active' && this.isExpired()) {
    this.status = 'Expired';
    await this.save();
  }
  return this;
};

// Query helpers
matchRequestSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

matchRequestSchema.query.active = function() {
  return this.where({ status: 'Active', expiresAt: { $gt: new Date() } });
};

// Pre-find middleware to exclude soft deleted by default
matchRequestSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

export default mongoose.model('MatchRequest', matchRequestSchema);
