import express from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import {
  addFavoriteHandler,
  removeFavoriteHandler,
  getUserFavoritesHandler,
  checkFavoriteHandler
} from '../controllers/favoriteController.js';
import ROLES from '../constants/roles.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// User routes (Students, Staff, TA, Professor)
const allowedRoles = [ROLES.STUDENT, ROLES.STAFF, ROLES.TA, ROLES.PROFESSOR];

// Get user's favorite events
router.get(
  '/',
  authorize(...allowedRoles),
  getUserFavoritesHandler
);

// Check if event is in favorites
router.get(
  '/:eventId/check',
  authorize(...allowedRoles),
  checkFavoriteHandler
);

// Add event to favorites
router.post(
  '/:eventId',
  authorize(...allowedRoles),
  addFavoriteHandler
);

// Remove event from favorites
router.delete(
  '/:eventId',
  authorize(...allowedRoles),
  removeFavoriteHandler
);

export default router;
