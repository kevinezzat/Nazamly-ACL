import mongoose from 'mongoose';
const { Schema } = mongoose;

const eventWaitlistSchema = new Schema({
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
  addedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Compound index to ensure user can only be on waitlist once per event
eventWaitlistSchema.index({ event: 1, user: 1 }, { unique: true });

// Index for querying waitlist by event
eventWaitlistSchema.index({ event: 1, addedAt: 1 });

export default mongoose.model('EventWaitlist', eventWaitlistSchema);
