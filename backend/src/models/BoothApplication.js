import mongoose from "mongoose";

const { Schema, model, Types } = mongoose;

const BoothApplicationSchema = new Schema({
  vendor: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  event: {
    type: Schema.Types.ObjectId,
    ref: "Event",
    required: false // Platform booth applications may not have an event
  },
  boothSize: {
    type: String // e.g., "3x3m"
  },
  attendees: {
    type: [
      {
        name: {
          type: String,
          required: true
        },
        email: {
          type: String,
          required: true
        },
        idDocument: {
          url: { type: String },
          publicId: { type: String }
        }
      }
    ],
    validate: [arrayLimit, "{PATH} exceeds the limit of 5 attendees"]
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected", "on-hold"],
    default: "pending"
  },
  // Application type: 'bazaar' for event-specific booths, 'platform' for platform booths
  applicationType: {
    type: String,
    enum: ["bazaar", "platform"],
    required: true
  },
  reviewedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  reviewedAt: {
    type: Date,
    required: false
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  // Platform-specific extra fields
  setupDuration: {
    type: Number // in weeks
  },
  // Selected booth in cinema-style grid (e.g., A5)
  // Optional - can be assigned by admin during approval
  boothCode: {
    type: String,
    required: false,
    trim: true
  },
  // Payment field
  participationFee: {
    type: Number,
    default: 0,
    min: 0
  },
  // Payment deadline (set to 3 days after approval)
  paymentDeadline: {
    type: Date,
    required: false
  }
});

function arrayLimit(val) {
  return val.length <= 5;
}

// One active (pending/approved/on-hold) application per boothCode per event (or platform event=null)
BoothApplicationSchema.index(
  { event: 1, boothCode: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["pending", "approved", "on-hold"] } } }
);

const BoothApplication = model("BoothApplication", BoothApplicationSchema);

export default BoothApplication;
