/**
 * Court Model
 * Represents a physical sports facility
 * Reservations are now stored in a separate Reservation collection for scalability
 */

import mongoose from 'mongoose';
const { Schema } = mongoose;

const courtSchema = new Schema({
  name: { 
    type: String, 
    required: true,
    unique: true,
    trim: true
  },
  type: { 
    type: String, 
    enum: ['Basketball', 'Tennis', 'Football'],
    required: true 
  },
  location: { 
    type: String, 
    required: true 
  },
  capacity: { 
    type: Number, 
    required: true,
    min: 1
  },
  amenities: [{ 
    type: String 
  }], // e.g., ["Night lighting", "Scoreboard", "Seating area"]
  status: { 
    type: String, 
    enum: ['Active', 'Maintenance', 'Closed'],
    default: 'Active'
  },
  // Soft delete
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

// Soft delete method
courtSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted court
courtSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if court is deleted
courtSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Query helper to exclude soft deleted documents by default
courtSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
courtSchema.query.onlyDeleted = function() {
  return this.where({ deletedAt: { $ne: null } });
};

// Pre-find middleware to exclude soft deleted by default
courtSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Indexes for query optimization
courtSchema.index({ type: 1, status: 1 }); // Filter by type and status
courtSchema.index({ deletedAt: 1 }); // Soft delete filter
courtSchema.index({ name: 'text' }); // Text search

export default mongoose.model('Court', courtSchema);
