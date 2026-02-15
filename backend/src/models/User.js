import mongoose from 'mongoose';
import { ROLE_VALUES } from '../constants/roles.js';
import { USER_STATUS, USER_STATUS_VALUES } from '../constants/statuses.js';
const { Schema } = mongoose;

const userSchema = new Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    status: { type: String, enum: USER_STATUS_VALUES, default: USER_STATUS.ACTIVE },
    role: { 
        type: String,
        enum: ROLE_VALUES,
        required: true 
    },

    // Staff/Professor/TA/Student
    firstName: { type: String },
    lastName: { type: String },
    universityId: { 
        type: String, 
        sparse: true, // Allows null/undefined values and only enforces uniqueness when present
        unique: true 
    },
    
    //Vendor
    CompanyName: { type: String },
    taxCard: {
        url: { type: String },
        publicId: { type: String }
    },
    companyLogo: {
        url: { type: String },
        publicId: { type: String }
    },

	//Admin/Event Office
    adminName: { type: String },

    // Profile Picture
    profilePicture: {
        url: { type: String },
        publicId: { type: String }
    },

    // Wallet for payments and refunds
    walletBalance: {
        type: Number,
        default: 0,
        min: 0,
        required: true
    },

    // Google Calendar Integration
    googleCalendarConnected: {
        type: Boolean,
        default: false
    },
    googleRefreshToken: {
        type: String,
        select: false // Security: Don't return this field by default
    },

    // Soft delete
    deletedAt: { type: Date, default: null },

}, { timestamps: true });

// Soft delete method
userSchema.methods.softDelete = function() {
    this.deletedAt = new Date();
    return this.save();
};

// Restore soft deleted user
userSchema.methods.restore = function() {
    this.deletedAt = null;
    return this.save();
};

// Check if user is deleted
userSchema.methods.isDeleted = function() {
    return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
userSchema.query.notDeleted = function() {
    return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
userSchema.query.onlyDeleted = function() {
    return this.where({ deletedAt: { $ne: null } });
};

// Pre-find middleware to exclude soft deleted by default
userSchema.pre(/^find/, function(next) {
    // Only apply if deletedAt filter hasn't been explicitly set
    if (!this.getOptions().includeDeleted) {
        this.where({ deletedAt: null });
    }
    next();
});

// Indexes for query optimization
userSchema.index({ role: 1, status: 1, createdAt: -1 }); // Main filtering + sorting
userSchema.index({ deletedAt: 1 }); // Soft delete filter
userSchema.index({ email: 'text' }); // Text search on email
userSchema.index({ universityId: 1 }, { sparse: true }); // Unique university ID for students/staff

export default mongoose.model('User', userSchema);
