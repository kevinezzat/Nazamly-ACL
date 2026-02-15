/**
 * Authentication service layer
 * Handles all database operations related to authentication
 */

import User from '../models/User.js';
import SignupRequest from '../models/SignupRequest.js';
import { ROLES } from '../constants/roles.js';
import { SIGNUP_REQUEST_STATUS, USER_STATUS } from '../constants/statuses.js';

/**
 * Create a new user with role-specific fields
 * @param {Object} userData - User data
 * @param {string} userData.email - User email
 * @param {string} userData.password - User password (hashed)
 * @param {'Student'|'Staff'|'TA'|'Professor'|'Vendor'|'Admin'|'EventOffice'} userData.role - User role
 * @param {string} [userData.firstName] - First name (Student/Staff/TA/Professor)
 * @param {string} [userData.lastName] - Last name (Student/Staff/TA/Professor)
 * @param {string} [userData.universityId] - University ID (Student/Staff/TA/Professor)
 * @param {string} [userData.companyName] - Company name (Vendor)
 * @param {string} [userData.adminName] - Admin name (Admin/EventOffice)
 * @returns {Promise<Object>} Created user
 */
export const createUser = async ({ 
  email, 
  password, 
  role, 
  firstName, 
  lastName, 
  universityId, 
  companyName,
  adminName 
}) => {
  const userData = {
    email: email.toLowerCase(),
    password,
    role,
    status: USER_STATUS.ACTIVE
  };

  // Add role-specific fields
  switch (role) {
    case ROLES.STUDENT:
    case ROLES.STAFF:
    case ROLES.TA:
    case ROLES.PROFESSOR:
      userData.firstName = firstName;
      userData.lastName = lastName;
      userData.universityId = universityId;
      break;

    case ROLES.VENDOR:
      userData.CompanyName = companyName;
      break;

    case ROLES.ADMIN:
    case ROLES.EVENT_OFFICE:
      userData.adminName = adminName;
      break;
  }

  const newUser = new User(userData);
  return await newUser.save();
};

/**
 * Find a user by ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} User object or null
 */
export const findUserById = async (userId) => {
  return await User.findById(userId);
};

/**
 * Check if a user with the given email exists
 * @param {string} email - User email
 * @returns {Promise<Object|null>} User object or null
 */
export const findUserByEmail = async (email) => {
  return await User.findOne({ email: email.toLowerCase() });
};

/**
 * Check if a user with the given university ID exists
 * @param {string} universityId - University ID
 * @returns {Promise<Object|null>} User object or null
 */
export const findUserByUniversityId = async (universityId) => {
  return await User.findOne({ universityId });
};

/**
 * Soft delete a user
 * @param {Object} user - User object to delete
 * @returns {Promise<Object>} Soft deleted user object
 */
export const deleteUser = async (user) => {
  return await user.softDelete();
};

//--------------------------------------------------------------------------------------------
// SIGNUP REQUESTS
//--------------------------------------------------------------------------------------------

/**
 * Create a signup request
 * @param {Object} requestData - Signup request data
 * @param {string} requestData.email - Email
 * @param {string} requestData.password - Password (hashed)
 * @param {string} requestData.firstName - First name
 * @param {string} requestData.lastName - Last name
 * @param {string} requestData.universityId - University ID
 * @param {string} [requestData.status] - Request status (optional)
 * @param {string} [requestData.verificationToken] - Verification token (optional)
 * @param {Date} [requestData.verificationTokenExpires] - Token expiration (optional)
 * @param {string} [requestData.assignedRole] - Assigned role (optional)
 * @returns {Promise<Object>} Created signup request
 */
export const createSignupRequest = async ({ 
  email, 
  password, 
  firstName, 
  lastName, 
  universityId,
  status,
  verificationToken,
  verificationTokenExpires,
  assignedRole
}) => {
  const signupReq = new SignupRequest({
    email: email.toLowerCase(),
    password,
    firstName,
    lastName,
    universityId,
    ...(status && { status }),
    ...(verificationToken && { verificationToken }),
    ...(verificationTokenExpires && { verificationTokenExpires }),
    ...(assignedRole && { assignedRole })
  });
  await signupReq.save();
  return signupReq;
};

/**
 * @deprecated Use createSignupRequest instead
 * Create a signup request for staff (legacy function)
 */
export const createStaffSignupRequest = createSignupRequest;

/**
 * Find a signup request by ID
 * @param {string} requestId - Signup request ID
 * @returns {Promise<Object|null>} SignupRequest object or null
 */
export const findSignupRequestById = async (requestId) => {
  return await SignupRequest.findById(requestId);
};
/**
 * Check if a pending signup request exists for the email
 * @param {string} email - User email
 * @returns {Promise<Object|null>} SignupRequest object or null
 */
export const findPendingSignupRequest = async (email) => {
  return await SignupRequest.findOne({ 
    email: email.toLowerCase(),
    status: SIGNUP_REQUEST_STATUS.PENDING
  });
};

/**
 * Check if a pending signup request exists with the given university ID
 * @param {string} universityId - University ID
 * @returns {Promise<Object|null>} SignupRequest object or null
 */
export const findSignupRequestByUniversityId = async (universityId) => {
  return await SignupRequest.findOne({ 
    universityId,
    status: SIGNUP_REQUEST_STATUS.PENDING
  });
};

/**
 * Soft delete a signup request
 * @param {Object} signupRequest - SignupRequest object to delete
 * @returns {Promise<Object>} Soft deleted signup request object
 */
export const deleteSignupRequest = async (signupRequest) => {
  return await signupRequest.softDelete();
};
