import mongoose from 'mongoose';
const { Schema } = mongoose;

const loyaltyProgramApplicationSchema = new Schema({
  vendor: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  discountRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    validate: {
      validator: function(value) {
        return value > 0 && value <= 100;
      },
      message: 'Discount rate must be between 0 and 100'
    }
  },
  promoCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  termsAndConditions: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 2000
  },
  // Soft delete
  deletedAt: {
    type: Date,
    default: null
  }
}, { 
  timestamps: true 
});

// Ensure one active participation per vendor
loyaltyProgramApplicationSchema.index({ vendor: 1, deletedAt: 1 });

// Soft delete method
loyaltyProgramApplicationSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

// Restore soft deleted application
loyaltyProgramApplicationSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};

// Check if application is deleted
loyaltyProgramApplicationSchema.methods.isDeleted = function() {
  return this.deletedAt !== null;
};

// Pre-find middleware to exclude soft deleted by default
loyaltyProgramApplicationSchema.pre(/^find/, function(next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

export default mongoose.model('LoyaltyProgramApplication', loyaltyProgramApplicationSchema);
