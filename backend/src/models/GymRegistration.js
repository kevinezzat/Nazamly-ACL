import mongoose from 'mongoose';
const { Schema } = mongoose;

const gymRegistrationSchema = new Schema({
  gymSession: { 
    type: Schema.Types.ObjectId, 
    ref: 'GymSession', 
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
    enum: ['Registered', 'Cancelled'],
    default: 'Registered'
  },
  registeredAt: { type: Date, default: Date.now },
  cancelledAt: { type: Date },
  pointsAwarded: { type: Boolean, default: false }
}, { timestamps: true });

// Compound index to ensure user can only register once per gym session
gymRegistrationSchema.index({ gymSession: 1, user: 1 }, { unique: true });

// Index for querying registrations by status
gymRegistrationSchema.index({ gymSession: 1, status: 1 });

// Method to cancel registration
gymRegistrationSchema.methods.cancel = function() {
  this.status = 'Cancelled';
  this.cancelledAt = new Date();
  return this.save();
};

export default mongoose.model('GymRegistration', gymRegistrationSchema);
