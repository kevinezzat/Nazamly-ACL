import express from 'express'
import { getLoyaltyPartnersHandler } from '../controllers/loyaltyController.js'
import { authenticate, authorize } from '../middleware/authMiddleware.js'
import { ROLES } from '../constants/roles.js'

const router = express.Router()

// GET /api/loyalty/partners
// Accessible to Student/Staff/TA/Professor/EventOffice/Admin
router.get('/partners', authenticate, authorize(
  ROLES.STUDENT,
  ROLES.STAFF,
  ROLES.TA,
  ROLES.PROFESSOR,
  ROLES.EVENT_OFFICE,
  ROLES.ADMIN
), getLoyaltyPartnersHandler)

export default router
