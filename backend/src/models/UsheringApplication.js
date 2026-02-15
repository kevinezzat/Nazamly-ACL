import mongoose from 'mongoose';
const { Schema } = mongoose;

const usheringApplicationSchema = new Schema({
  usheringForm: { 
    type: Schema.Types.ObjectId, 
    ref: 'UsheringForm', 
    required: true,
    index: true
  },
  student: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  studentData: {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    emergencyContact: { type: String, required: true, trim: true }
  },
  selectedTeam: { 
    type: String, 
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['Active', 'Cancelled'],
    default: 'Active'
  },
  appliedAt: { 
    type: Date, 
    default: Date.now 
  },
  cancelledAt: { 
    type: Date 
  },
  // Soft delete
  deletedAt: { 
    type: Date, 
    default: null 
  }
}, { timestamps: true });

// Compound index to ensure student can only have one ACTIVE application per form
// Cancelled applications can exist alongside, and will be overwritten on reapplication
usheringApplicationSchema.index(
  { usheringForm: 1, student: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { 
      deletedAt: null,
      status: 'Active'
    } 
  }
);

// Index for querying applications by status (excluding soft-deleted)
usheringApplicationSchema.index(
  { usheringForm: 1, status: 1 },
  { partialFilterExpression: { deletedAt: null } }
);

// Index for querying by team (excluding soft-deleted)
usheringApplicationSchema.index(
  { usheringForm: 1, selectedTeam: 1, status: 1 },
  { partialFilterExpression: { deletedAt: null } }
);

// Method to cancel application
usheringApplicationSchema.methods.cancel = function() {
  this.status = 'Cancelled';
  this.cancelledAt = new Date();
  return this.save();
};

// Soft delete method
usheringApplicationSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted application
usheringApplicationSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if application is deleted
usheringApplicationSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
usheringApplicationSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Pre-find middleware to exclude soft deleted by default
usheringApplicationSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

export default mongoose.model('UsheringApplication', usheringApplicationSchema);
