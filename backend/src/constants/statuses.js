/**
 * User Status Constants
 */
export const USER_STATUS = {
  ACTIVE: 'Active',
  BLOCKED: 'Blocked',
};

export const USER_STATUS_VALUES = Object.values(USER_STATUS);

/**
 * Signup Request Status Constants
 */
export const SIGNUP_REQUEST_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  VERIFIED: 'Verified',
};

export const SIGNUP_REQUEST_STATUS_VALUES = Object.values(SIGNUP_REQUEST_STATUS);

export default {
  USER_STATUS,
  USER_STATUS_VALUES,
  SIGNUP_REQUEST_STATUS,
  SIGNUP_REQUEST_STATUS_VALUES,
};
