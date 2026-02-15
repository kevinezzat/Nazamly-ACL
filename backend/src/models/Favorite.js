import mongoose from 'mongoose';
const { Schema } = mongoose;

const favoriteSchema = new Schema({
  user: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  event: { 
    type: Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true,
    index: true
  },
  addedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true });

// Compound index to ensure user can only favorite an event once
favoriteSchema.index({ user: 1, event: 1 }, { unique: true });

// Index for querying favorites by user
favoriteSchema.index({ user: 1, addedAt: -1 });

export default mongoose.model('Favorite', favoriteSchema);
