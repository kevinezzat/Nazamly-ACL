import mongoose from 'mongoose';
const { Schema } = mongoose;

const transactionSchema = new Schema({
  user: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  amount: { 
    type: Number, 
    required: true 
    // Negative for payments/deductions, positive for refunds/deposits
  },
  type: { 
    type: String, 
    enum: ['PAYMENT', 'REFUND', 'DEPOSIT'],
    required: true,
    index: true
  },
  description: { 
    type: String, 
    required: true,
    maxlength: 500
  },
  metadata: {
    event: { type: Schema.Types.ObjectId, ref: 'Event' },
    registration: { type: Schema.Types.ObjectId, ref: 'EventRegistration' },
    application: { type: Schema.Types.ObjectId, ref: 'BoothApplication' },
    eventName: { type: String },
    paymentMethod: { type: String, enum: ['Card', 'Wallet', null] },
    stripePaymentIntentId: { type: String }
  },
  balanceBefore: { 
    type: Number, 
    required: false 
  },
  balanceAfter: { 
    type: Number, 
    required: false 
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    index: true
  }
}, { timestamps: false }); // Using custom createdAt instead

// Compound index for efficient transaction history queries (user's transactions sorted by date)
transactionSchema.index({ user: 1, createdAt: -1 });

// Index for filtering by transaction type and date
transactionSchema.index({ type: 1, createdAt: -1 });

export default mongoose.model('Transaction', transactionSchema);
