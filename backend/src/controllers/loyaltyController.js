import LoyaltyPartner from '../models/LoyaltyPartner.js'
import User from '../models/User.js'

// GET /api/loyalty/partners
// Returns a paginated list of active loyalty partners with vendor info
export const getLoyaltyPartnersHandler = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10))
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || '20', 10)))
    const skip = (page - 1) * limit

    const filter = { active: true }
    if (req.query.q) {
      // optional search by vendor company name or promo code
      const q = String(req.query.q).trim()
      // We'll do a two-stage approach: find vendor ids by company name match
      const matchedVendors = await User.find({ CompanyName: { $regex: q, $options: 'i' } }).select('_id').lean()
      if (matchedVendors && matchedVendors.length) {
        filter.vendor = { $in: matchedVendors.map(v => v._id) }
      }
      if (!filter.vendor) {
        // if no vendor matches, fall through and match by promoCode
        filter.promoCode = { $regex: q, $options: 'i' }
      }
    }

    const [items, total] = await Promise.all([
      LoyaltyPartner.find(filter)
        .populate('vendor', 'CompanyName firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      LoyaltyPartner.countDocuments(filter)
    ])

    return res.status(200).json({
      message: 'Loyalty partners retrieved',
      data: items,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    })
  } catch (err) {
    console.error('Error fetching loyalty partners', err)
    return res.status(500).json({ message: 'Internal server error' })
  }
}

// Admin endpoints (optional): create/update/remove partners could be added later
