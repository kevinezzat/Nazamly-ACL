import mongoose from 'mongoose';
import { ROLE_VALUES } from '../constants/roles.js'; 

const { Schema, model } = mongoose;

const pollSchema = new Schema({
    title: {
        type: String,
        required: [true, 'A poll title is required.'], // e.g., "Main Hall Booth Selection"
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    
    // --- NEW: The duration the booth will actually exist ---
    eventDuration: {
        startDate: {
            type: Date,
            required: [true, 'Event start date is required.']
        },
        endDate: {
            type: Date,
            required: [true, 'Event end date is required.']
        }
    },

/**
     * The duration the POLL is open for voting.
     * These are now optional.
     */
    votingPeriod: {
        startDate: {
            type: Date,
            default: null // Not required
        },
        endDate: {
            type: Date,
            default: null // Not required
        }
    },

    /**
     * The specific vendor applications competing for this slot.
     */
    options: [{
        type: Schema.Types.ObjectId,
        ref: 'BoothApplication',
        required: true
    }],

    status: {
        type: String,
        enum: ['draft', 'active', 'closed'],
        default: 'draft'
    },

    /**
     * Who can vote? (Student, Staff, TA, etc.)
     */
    allowedVoters: [{
        type: String,
        enum: ROLE_VALUES,
        required: true
    }],

    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User', 
        required: true
    },

    // Optional: Cache results here after poll closes
    resultsCache: [{
        application: { type: Schema.Types.ObjectId, ref: 'BoothApplication' },
        voteCount: { type: Number, default: 0 }
    }],

    // Soft delete
    deletedAt: { type: Date, default: null }

}, { timestamps: true });

// Soft delete method
pollSchema.methods.softDelete = function() {
    this.deletedAt = new Date();
    return this.save();
};

// Restore soft deleted poll
pollSchema.methods.restore = function() {
    this.deletedAt = null;
    return this.save();
};

// Check if poll is deleted
pollSchema.methods.isDeleted = function() {
    return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
pollSchema.query.notDeleted = function() {
    return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
pollSchema.query.onlyDeleted = function() {
    return this.where({ deletedAt: { $ne: null } });
};

// Pre-find middleware to exclude soft deleted by default
pollSchema.pre(/^find/, function(next) {
    // Only apply if deletedAt filter hasn't been explicitly set
    if (!this.getOptions().includeDeleted) {
        this.where({ deletedAt: null });
    }
    next();
});

/**
 * We must update the validation hook to only run
 * if a voting endDate is actually provided.
 */
pollSchema.pre('save', function(next) {
    // Only validate this logic if both dates are set
    if (this.eventDuration.startDate && this.votingPeriod.endDate) {
        if (this.eventDuration.startDate <= this.votingPeriod.endDate) {
            const err = new Error('The booth event cannot start before the voting period ends.');
            return next(err);
        }
    }
    next();
});

// Update index to handle null start/end dates
pollSchema.index({ status: 1, 'votingPeriod.endDate': -1 }); 
pollSchema.index({ status: 1, 'votingPeriod.startDate': -1 });
pollSchema.index({ deletedAt: 1 }); // Soft delete filter

export default model('Poll', pollSchema);