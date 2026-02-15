import express from 'express';
import {
  createUsheringFormHandler,
  getAllUsheringFormsHandler,
  getUsheringFormDetailsHandler,
  toggleSignupHandler,
  studentSignupHandler,
  cancelApplicationHandler,
  getFormApplicationsHandler,
  deleteUsheringFormHandler
} from '../controllers/usheringController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

/**
 * POST /api/ushering
 * Create a new ushering form
 * Role: Event Office only
 */
router.post(
  '/',
  authenticate,
  authorize(ROLES.EVENT_OFFICE),
  createUsheringFormHandler
);

/**
 * GET /api/ushering
 * Get all ushering forms
 * Role: Event Office (all forms), Student (forms with signedUp flag)
 */
router.get(
  '/',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.STUDENT, ROLES.ADMIN),
  getAllUsheringFormsHandler
);

/**
 * GET /api/ushering/:formId
 * Get ushering form details
 * Role: Event Office (returns form + statistics), Student (returns form + hasSignedUp flag)
 */
router.get(
  '/:formId',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.STUDENT, ROLES.ADMIN),
  getUsheringFormDetailsHandler
);

/**
 * PATCH /api/ushering/:formId/toggle-signup
 * Toggle signup status for a form (open/close)
 * Role: Event Office only
 */
router.patch(
  '/:formId/toggle-signup',
  authenticate,
  authorize(ROLES.EVENT_OFFICE),
  toggleSignupHandler
);

/**
 * POST /api/ushering/:formId/apply
 * Student applies for ushering position
 * Role: Student only
 */
router.post(
  '/:formId/apply',
  authenticate,
  authorize(ROLES.STUDENT),
  studentSignupHandler
);

/**
 * DELETE /api/ushering/:formId/application
 * Cancel student's ushering application
 * Role: Student only
 */
router.delete(
  '/:formId/application',
  authenticate,
  authorize(ROLES.STUDENT),
  cancelApplicationHandler
);

/**
 * GET /api/ushering/:formId/applications
 * Get paginated applications for an ushering form
 * Role: Event Office only
 */
router.get(
  '/:formId/applications',
  authenticate,
  authorize(ROLES.EVENT_OFFICE, ROLES.ADMIN),
  getFormApplicationsHandler
);

/**
 * DELETE /api/ushering/:formId
 * Delete an ushering form (soft delete)
 * Role: Event Office only
 */
router.delete(
  '/:formId',
  authenticate,
  authorize(ROLES.EVENT_OFFICE),
  deleteUsheringFormHandler
);

export default router;
