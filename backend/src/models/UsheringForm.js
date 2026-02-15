import mongoose from 'mongoose';
const { Schema } = mongoose;

const usheringFormSchema = new Schema({
  event: { 
    type: Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true
  },
  neededUshersNumber: { 
    type: Number, 
    required: true,
    min: 1
  },
  teams: {
    type: [{
      name: { 
        type: String, 
        required: true,
        trim: true
      },
      description: { 
        type: String, 
        required: true,
        trim: true
      },
      calendarLink: { 
        type: String, 
        required: true,
        trim: true
      }
    }],
    required: true,
    validate: {
      validator: function(teams) {
        return teams.length >= 1;
      },
      message: 'At least one team is required'
    }
  },
  compensation: { 
    type: String, 
    required: true,
    trim: true
  },
  signupDeadline: { 
    type: Date, 
    required: true
  },
  isSignupOpen: { 
    type: Boolean, 
    default: true 
  },
  createdBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  // Soft delete
  deletedAt: { 
    type: Date, 
    default: null 
  }
}, { timestamps: true });

// Partial index for querying forms by event (excluding soft-deleted)
// This allows multiple forms per event if previous ones are deleted
usheringFormSchema.index(
  { event: 1 }, 
  { partialFilterExpression: { deletedAt: null } }
);

// Index for filtering by signup status (excluding soft-deleted)
usheringFormSchema.index(
  { isSignupOpen: 1 }, 
  { partialFilterExpression: { deletedAt: null } }
);

// Soft delete method
usheringFormSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted form
usheringFormSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if form is deleted
usheringFormSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
usheringFormSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Pre-find middleware to exclude soft deleted by default
usheringFormSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

export default mongoose.model('UsheringForm', usheringFormSchema);
