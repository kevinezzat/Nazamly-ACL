import mongoose from 'mongoose';
import { SIGNUP_REQUEST_STATUS, SIGNUP_REQUEST_STATUS_VALUES } from '../constants/statuses.js';
import { ROLE_VALUES } from '../constants/roles.js';
const { Schema } = mongoose;

const signupRequestSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  universityId: { type: String, required: true, unique: true },

  status: { 
    type: String, 
    enum: SIGNUP_REQUEST_STATUS_VALUES, 
    default: SIGNUP_REQUEST_STATUS.PENDING 
  },

  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' }, // admin who reviewed
  reviewedAt: { type: Date },
  assignedRole: { type: String, enum: ROLE_VALUES }, // Role assigned by admin

  // Email verification fields
  verificationToken: { type: String },
  verificationTokenExpires: { type: Date },
  verifiedAt: { type: Date },

  // Soft delete
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

// Soft delete method
signupRequestSchema.methods.softDelete = function() {
    this.deletedAt = new Date();
    return this.save();
};

// Restore soft deleted signup request
signupRequestSchema.methods.restore = function() {
    this.deletedAt = null;
    return this.save();
};

// Check if signup request is deleted
signupRequestSchema.methods.isDeleted = function() {
    return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
signupRequestSchema.query.notDeleted = function() {
    return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
signupRequestSchema.query.onlyDeleted = function() {
    return this.where({ deletedAt: { $ne: null } });
};

// Pre-find middleware to exclude soft deleted by default
signupRequestSchema.pre(/^find/, function(next) {
    // Only apply if deletedAt filter hasn't been explicitly set
    if (!this.getOptions().includeDeleted) {
        this.where({ deletedAt: null });
    }
    next();
});

export default mongoose.model('SignupRequest', signupRequestSchema);
