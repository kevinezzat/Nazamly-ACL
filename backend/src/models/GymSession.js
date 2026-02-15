import mongoose from 'mongoose';
const { Schema } = mongoose;

const gymSessionSchema = new Schema({
  date: { type: Date, required: true }, // date and time combined
  durationMinutes: { type: Number, required: true },
  type: { 
    type: String, 
    enum: ['yoga', 'pilates', 'aerobics', 'zumba', 'cross circuit', 'kick-boxing'],
    required: true
  },
  maxParticipants: { type: Number, default: 0 },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

// Soft delete helpers
gymSessionSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

gymSessionSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

gymSessionSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

gymSessionSchema.query.notDeleted = function() {
  return this.where({ deletedAt: null });
};

// Query helper to find only deleted documents
gymSessionSchema.query.onlyDeleted = function() {
  return this.where({ deletedAt: { $ne: null } });
};

gymSessionSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Indexes
gymSessionSchema.index({ date: 1 });
gymSessionSchema.index({ type: 1 });
gymSessionSchema.index({ deletedAt: 1 });

export default mongoose.model('GymSession', gymSessionSchema);
