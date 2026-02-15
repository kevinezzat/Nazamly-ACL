export const ROLES = {
  STUDENT: 'Student',
  STAFF: 'Staff',
  TA: 'TA',
  PROFESSOR: 'Professor',
  VENDOR: 'Vendor',
  ADMIN: 'Admin',
  EVENT_OFFICE: 'EventOffice',
};

export const ROLE_VALUES = Object.values(ROLES);

// Roles allowed for public signup
export const PUBLIC_SIGNUP_ROLES = [
  ROLES.STUDENT,
  ROLES.VENDOR,
  ROLES.STAFF
];

// Roles that can be assigned by admin to signup requests
export const ADMIN_ASSIGNABLE_ROLES = [
  ROLES.TA,
  ROLES.PROFESSOR,
  ROLES.STAFF
];

export default ROLES;
