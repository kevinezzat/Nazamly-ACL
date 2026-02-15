import mongoose from 'mongoose'
const { Schema } = mongoose

const loyaltyPartnerSchema = new Schema({
  vendor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  discountRate: { type: Number, default: 0 }, // percentage or fixed value depending on interpretation
  promoCode: { type: String, default: '' },
  terms: { type: String, default: '' },
  active: { type: Boolean, default: true }
}, { timestamps: true })

export default mongoose.model('LoyaltyPartner', loyaltyPartnerSchema)
