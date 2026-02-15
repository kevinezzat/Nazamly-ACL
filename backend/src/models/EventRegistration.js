import mongoose from 'mongoose';
const { Schema } = mongoose;

const eventRegistrationSchema = new Schema({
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
  // Stored at registration time for record-keeping
  registrationData: {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    universityId: { type: String, required: true },
    role: { 
      type: String, 
      enum: ['Student', 'Staff', 'TA', 'Professor'],
      required: true 
    }
  },
  status: {
    type: String,
    enum: ['Registered', 'Cancelled', 'Attended', 'NoShow'],
    default: 'Registered'
  },
  registeredAt: { type: Date, default: Date.now },
  cancelledAt: { type: Date },
  // Payment details
  paymentDetails: {
    amount: { type: Number },
    method: { 
      type: String, 
      enum: ['Card', 'Wallet', null],
      default: null 
    },
    transactionId: { type: String }, // Stripe payment intent ID for card payments
    status: { 
      type: String, 
      enum: ['Pending', 'Completed', 'Failed', 'Refunded'],
      default: 'Completed'
    },
    paidAt: { type: Date },
    refundedAt: { type: Date }
  },
  // Rating fields
  rating: { 
    type: Number, 
    min: 1, 
    max: 5,
    default: null 
  },
  review: { 
    type: String, 
    maxlength: 1000,
    default: null 
  },
  ratedAt: { type: Date, default: null },
  // Reminder tracking fields
  reminder24hSent: { type: Boolean, default: false },
  reminder1hSent: { type: Boolean, default: false },
  reminder24hSentAt: { type: Date, default: null },
  reminder1hSentAt: { type: Date, default: null },
  // Google Calendar integration
  googleCalendarEventId: { type: String, default: null },
  googleCalendarSynced: { type: Boolean, default: false },
  // Reward points tracking
  pointsAwarded: { type: Boolean, default: false }
}, { timestamps: true });

// Compound index to ensure user can only register once per event
eventRegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

// Index for querying registrations by status
eventRegistrationSchema.index({ event: 1, status: 1 });

// Index for Stripe payment intent lookups (webhook)
eventRegistrationSchema.index({ 'paymentDetails.transactionId': 1 }, { sparse: true });

// Method to cancel registration
eventRegistrationSchema.methods.cancel = function() {
  this.status = 'Cancelled';
  this.cancelledAt = new Date();
  return this.save();
};

export default mongoose.model('EventRegistration', eventRegistrationSchema);
