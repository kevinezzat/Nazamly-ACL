/**
 * Admin controller
 * Handles admin-specific operations like creating admin and event office users
 */

import bcrypt from 'bcrypt';
import { userCreationSchema } from '../validators/authValidator.js';
import { getSignupRequestsSchema } from '../validators/adminValidator.js';
import { findUserByEmail, createUser, findUserById, deleteUser } from '../services/authService.js';
import * as adminService from '../services/adminService.js';
import { ROLES, ADMIN_ASSIGNABLE_ROLES } from '../constants/roles.js';
import { generateSecureToken, generateTokenHash } from '../utils/tokens.js';
import { sendAccountVerificationEmail } from '../services/emailService.js';
import { validatePaginationQuery, validateApplicationsQuery , validateApplicationStatusChange} from '../validators/ApplicationsValidator.js';

/**
 * Create admin or event office user
 * POST /api/admin/create
 * Only accessible by admin users
 */
export const createAdminUser = async (req, res) => {
  try {
    const { adminName, email, password, role } = req.body;

    // Normalize role
    const normalizedRole = role.toLowerCase();

    // Validate that role is either admin or eventoffice
    if (normalizedRole !== ROLES.ADMIN.toLowerCase() && normalizedRole !== ROLES.EVENT_OFFICE.toLowerCase()) {
      return res.status(400).json({ 
        message: 'Invalid role. Only Admin and EventOffice roles can be created through this endpoint.' 
      });
    }

    // Validate all input with Joi schema
    const { error, value } = userCreationSchema.validate(
      { role: normalizedRole, email, password, adminName },
      { abortEarly: false }
    );

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    // Check if email already exists
    const existingUser = await findUserByEmail(value.email);
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashedPassword = await bcrypt.hash(value.password, saltRounds);

    // Convert role to proper case (Admin or EventOffice)
    const roleValue = normalizedRole === ROLES.ADMIN.toLowerCase() 
      ? ROLES.ADMIN 
      : ROLES.EVENT_OFFICE;

    // Create the user
    const newUser = await createUser({
      email: value.email,
      password: hashedPassword,
      role: roleValue,
      adminName: value.adminName
    });

    // Remove password from response
    const userResponse = newUser.toObject();
    delete userResponse.password;

    return res.status(201).json({
      message: `${roleValue} user created successfully`,
      user: userResponse
    });

  } catch (err) {
    console.error('Create admin user error:', err);
    
    // Handle mongoose validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get signup requests with pagination and filters
 * GET /api/admin/requests
 * Query params: page, limit, status, search
 * Only accessible by admin users
 */
export const getSignupRequests = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = getSignupRequestsSchema.validate(req.query, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    // Call service to get signup requests
    const result = await adminService.getSignupRequests(value);

    return res.status(200).json(result);

  } catch (err) {
    console.error('Get signup requests error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Delete admin or event office user
 * DELETE /api/admin/:userId
 * Only accessible by admin users
 */
export const deleteAdminUser = async (req, res) => {
  try {
    const { userId } = req.params;

    // Prevent admin from deleting themselves
    if (req.user._id.toString() === userId) {
      return res.status(403).json({ 
        message: 'You cannot delete your own account' 
      });
    }

    // Find and validate the user to delete
    const userToDelete = await findUserById(userId);

    if (!userToDelete) {
      return res.status(404).json({ 
        message: 'User not found' 
      });
    }

    // Validate that the user is either Admin or EventOffice
    if (userToDelete.role !== ROLES.ADMIN && userToDelete.role !== ROLES.EVENT_OFFICE) {
      return res.status(400).json({ 
        message: 'Only Admin and EventOffice users can be deleted through this endpoint' 
      });
    }

    // Soft delete the user
    await deleteUser(userToDelete);

    return res.status(200).json({
      message: `${userToDelete.role} user deleted successfully`,
      deletedUser: {
        id: userToDelete._id,
        email: userToDelete.email,
        role: userToDelete.role,
        adminName: userToDelete.adminName
      }
    });

  } catch (err) {
    console.error('Delete admin user error:', err);
    
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Verify a signup request (approve or reject)
 * PATCH /api/admin/signup-requests/:id
 * Body: { status: 'approved'|'rejected', assignedRole: 'Student'|'Professor' (required if approved) }
 * Only accessible by admin users
 */
export const verifySignupRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assignedRole } = req.body;

    // Validate status
    if (!status) {
      return res.status(400).json({ 
        message: 'Status is required'
      });
    }

    // Normalize status to match expected format
    const normalizedStatus = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    
    // Check if status is valid
    if (normalizedStatus !== 'Approved' && normalizedStatus !== 'Rejected') {
      return res.status(400).json({ 
        message: 'Status must be either "approved" or "rejected"'
      });
    }

    // If approving, validate assigned role
    if (normalizedStatus === 'Approved') {
      if (!assignedRole) {
        return res.status(400).json({ 
          message: 'Assigned role is required when approving a signup request'
        });
      }

      // Check if role is one of the allowed roles
      if (!ADMIN_ASSIGNABLE_ROLES.includes(assignedRole)) {
        return res.status(400).json({ 
          message: `Role must be one of: ${ADMIN_ASSIGNABLE_ROLES.join(', ')}`
        });
      }
    }

    // Get the signup request
    const signupRequest = await adminService.findSignupRequestById(id);

    if (!signupRequest) {
      return res.status(404).json({ 
        message: 'Signup request not found'
      });
    }

    // Check if request is still pending
    if (signupRequest.status !== 'Pending') {
      return res.status(400).json({ 
        message: 'Signup request has already been processed'
      });
    }

    // Handle rejection
    if (normalizedStatus === 'Rejected') {
      // Update signup request to rejected
      const updatedRequest = await adminService.updateSignupRequest(signupRequest, {
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
        status: 'Rejected'
      });

      return res.status(200).json({
        message: 'Signup request rejected successfully',
        request: {
          id: updatedRequest._id,
          email: updatedRequest.email,
          status: updatedRequest.status
        }
      });
    }

    // Handle approval
    // Generate secure verification token
    const rawToken = generateSecureToken();
    const hashedToken = generateTokenHash(rawToken);
    const tokenExpires = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

    // Update signup request in database
    const updatedRequest = await adminService.updateSignupRequest(signupRequest, {
      verificationToken: hashedToken,
      verificationTokenExpires: tokenExpires,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
      status: 'Approved',
      assignedRole: assignedRole
    });

    // Try to send verification email, rollback on failure
    try {
      await sendAccountVerificationEmail({
        to: updatedRequest.email, 
        firstName: updatedRequest.firstName, 
        rawToken: rawToken, 
        templateType: 'ADMIN_APPROVAL'
      });

      return res.status(200).json({
        message: 'Verification email sent successfully'
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      
      // Rollback the database changes
      await adminService.updateSignupRequest(updatedRequest, {
        verificationToken: null,
        verificationTokenExpires: null,
        reviewedBy: null,
        reviewedAt: null,
        status: 'Pending',
        assignedRole: null
      });
      
      return res.status(500).json({
        message: 'Failed to send verification email. Please try again.',
        error: 'Email service unavailable'
      });
    }

  } catch (err) {
    console.error('Verify signup request error:', err);
    
    // Handle custom errors from service
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid request ID format' });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Admin: List vendor participation (booth) applications
 * GET /api/admin/vendor-applications
 * Query params: page, limit, vendor, status, type (optional)
 * Only accessible by admin users
 */
export const getVendorParticipationRequests = async (req, res) => {
  try {
    // Validate pagination query first
    const pageValidation = validatePaginationQuery(req.query);
    if (!pageValidation.isValid) {
      return res.status(400).json({ message: pageValidation.errors[0], errors: pageValidation.errors });
    }

    // Validate applications-specific query params (status, type)
    const appsValidation = validateApplicationsQuery(req.query);
    if (!appsValidation.isValid) {
      return res.status(400).json({ message: appsValidation.errors[0], errors: appsValidation.errors });
    }


  const { page, limit } = pageValidation.sanitizedData;
  const { vendor, status, type } = appsValidation.sanitizedData;

  // Call service with optional vendor, status, and type filters
  const result = await adminService.getVendorParticipationRequests({ page, limit, vendor, status, type });

    return res.status(200).json(result);
  } catch (err) {
    console.error('Get vendor participation requests error:', err);
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Admin: Change booth application status (approve/reject)
 * PATCH /api/admin/vendor-applications/:id/status
 * Body: { status: 'approved'|'rejected', participationFee?: number }
 */
export const changeVendorApplicationStatus = async (req, res) => {
  try {
    // Validate params and body
    const validation = validateApplicationStatusChange(req.params, req.body);
    if (!validation.isValid) {
      return res.status(400).json({ message: validation.errors[0], errors: validation.errors });
    }

    const { params, body } = validation.sanitizedData;

    // Validate participationFee if provided
    const participationFee = body.participationFee || 0;
    if (participationFee < 0) {
      return res.status(400).json({ message: 'Participation fee cannot be negative' });
    }

    // Only Admin should change status — middleware should enforce this at route level
    const updated = await adminService.changeBoothApplicationStatus(params.id, body.status, req.user._id, participationFee);

    return res.status(200).json({ message: 'Application status updated', application: updated });
  } catch (err) {
    console.error('Change vendor application status error:', err);
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Block a user (Requirement 19)
 * PATCH /api/admin/users/:userId/block
 * Only accessible by admin users
 */
export const blockUserHandler = async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate userId format
    if (!/^[0-9a-fA-F]{24}$/.test(userId)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }

    const user = await adminService.blockUser(userId);

    return res.status(200).json({
      message: 'User blocked successfully',
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        firstName: user.firstName,
        lastName: user.lastName,
        CompanyName: user.CompanyName,
        adminName: user.adminName
      }
    });
  } catch (err) {
    console.error('Block user error:', err);
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }
    if (err.message === 'User is already blocked') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Unblock a user (Requirement 19)
 * PATCH /api/admin/users/:userId/unblock
 * Only accessible by admin users
 */
export const unblockUserHandler = async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate userId format
    if (!/^[0-9a-fA-F]{24}$/.test(userId)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }

    const user = await adminService.unblockUser(userId);

    return res.status(200).json({
      message: 'User unblocked successfully',
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        firstName: user.firstName,
        lastName: user.lastName,
        CompanyName: user.CompanyName,
        adminName: user.adminName
      }
    });
  } catch (err) {
    console.error('Unblock user error:', err);
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }
    if (err.message === 'User is not blocked') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Get all vendor documents for EventsOffice/Admin to view/download (Req 76)
 * GET /api/admin/documents/vendors
 * Returns all vendors with their uploaded documents
 */
export const getAllVendorDocuments = async (req, res) => {
  try {
    const vendors = await adminService.getAllVendorDocuments();

    return res.status(200).json({
      message: 'Vendor documents retrieved successfully',
      data: vendors,
      total: vendors.length
    });
  } catch (err) {
    console.error('Get vendor documents error:', err);
    return res.status(500).json({ 
      message: 'Server error while fetching vendor documents', 
      error: err.message 
    });
  }
};

/**
 * Get all booth application documents for EventsOffice/Admin to view/download (Req 76)
 * GET /api/admin/documents/booth-applications
 * Returns all booth applications with attendee ID documents
 */
export const getAllBoothApplicationDocuments = async (req, res) => {
  try {
    const applications = await adminService.getAllBoothApplicationDocuments();

    return res.status(200).json({
      message: 'Booth application documents retrieved successfully',
      data: applications,
      total: applications.length
    });
  } catch (err) {
    console.error('Get booth application documents error:', err);
    return res.status(500).json({ 
      message: 'Server error while fetching booth application documents', 
      error: err.message 
    });
  }
};
