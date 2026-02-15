/**
 * CourtReservation Model
 * Represents a court reservation made by a user
 * Separate collection for scalability (replaces embedded timeSlots in Court)
 */

import mongoose from 'mongoose';
const { Schema } = mongoose;

const courtReservationSchema = new Schema({
  // Reference to the court being reserved
  court: {
    type: Schema.Types.ObjectId,
    ref: 'Court',
    required: true,
    index: true
  },
  
  // Reference to the user making the reservation
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Date of the reservation (normalized to midnight)
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  // Start time in HH:MM format (e.g., "08:15")
  startTime: {
    type: String,
    required: true,
    match: /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/,
    validate: {
      validator: function(v) {
        // Must be one of the valid university time slots
        const validStartTimes = ['08:15', '10:00', '11:45', '13:45', '15:45'];
        return validStartTimes.includes(v);
      },
      message: props => `${props.value} is not a valid university time slot start time`
    }
  },
  
  // End time in HH:MM format (e.g., "09:45")
  endTime: {
    type: String,
    required: true,
    match: /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/
  },
  
  // Reservation status
  status: {
    type: String,
    enum: ['Confirmed', 'Cancelled'],
    default: 'Confirmed',
    index: true
  },
  
  // Track if reward points have been awarded
  pointsAwarded: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true // Adds createdAt and updatedAt automatically
});

// Compound index for availability lookups
// Optimizes queries like: "Find all confirmed reservations for this court on this date"
courtReservationSchema.index({ court: 1, date: 1, status: 1 });

// Index for user history queries
// Optimizes queries like: "Show me all my past reservations"
courtReservationSchema.index({ user: 1, date: -1 });

// Compound unique index to prevent double-booking
// A court cannot have multiple confirmed reservations at the same date/time
courtReservationSchema.index(
  { court: 1, date: 1, startTime: 1, status: 1 },
  { 
    unique: true,
    partialFilterExpression: { status: 'Confirmed' }
  }
);

/**
 * Instance method to cancel a reservation
 * @returns {Promise<CourtReservation>} The updated reservation
 */
courtReservationSchema.methods.cancel = function() {
  this.status = 'Cancelled';
  return this.save();
};

/**
 * Instance method to check if reservation is active
 * @returns {boolean} True if confirmed, false otherwise
 */
courtReservationSchema.methods.isActive = function() {
  return this.status === 'Confirmed';
};

/**
 * Static method to find overlapping reservations
 * @param {ObjectId} courtId - Court ID
 * @param {Date} date - Reservation date
 * @param {string} startTime - Start time (HH:MM)
 * @param {string} endTime - End time (HH:MM)
 * @param {ObjectId} [excludeReservationId] - Optional reservation ID to exclude from check
 * @returns {Promise<Array>} Array of overlapping reservations
 */
courtReservationSchema.statics.findOverlapping = async function(courtId, date, startTime, endTime, excludeReservationId = null) {
  const query = {
    court: courtId,
    date: date,
    status: 'Confirmed',
    $or: [
      // Case 1: Existing reservation starts at the same time
      { startTime: startTime },
      // Case 2: Existing reservation ends at the same time (shouldn't happen with fixed slots)
      { endTime: endTime },
      // Case 3: New reservation falls within existing reservation
      { startTime: { $lt: startTime }, endTime: { $gt: startTime } },
      // Case 4: New reservation encompasses existing reservation
      { startTime: { $gte: startTime }, endTime: { $lte: endTime } }
    ]
  };
  
  if (excludeReservationId) {
    query._id = { $ne: excludeReservationId };
  }
  
  return await this.find(query);
};

/**
 * Static method to get user's reservations
 * @param {ObjectId} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of reservations
 */
courtReservationSchema.statics.getUserReservations = async function(userId, { status, fromDate, toDate } = {}) {
  const query = { user: userId };
  
  if (status) {
    query.status = status;
  }
  
  if (fromDate || toDate) {
    query.date = {};
    if (fromDate) query.date.$gte = fromDate;
    if (toDate) query.date.$lte = toDate;
  }
  
  return await this.find(query)
    .populate('court', 'name type location')
    .sort({ date: -1, startTime: -1 });
};

/**
 * Pre-save middleware to normalize date to midnight
 */
courtReservationSchema.pre('save', function(next) {
  if (this.isModified('date')) {
    // Normalize date to midnight UTC
    const normalized = new Date(this.date);
    normalized.setUTCHours(0, 0, 0, 0);
    this.date = normalized;
  }
  next();
});

export default mongoose.model('CourtReservation', courtReservationSchema);
