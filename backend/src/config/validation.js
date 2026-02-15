/**
 * Validation configuration
 * Loads validation rules from environment variables with sensible defaults
 */

/**
 * Password validation configuration
 */
export const passwordConfig = {
  minLength: parseInt(process.env.PASSWORD_MIN_LENGTH) || 8,
  maxLength: parseInt(process.env.PASSWORD_MAX_LENGTH) || 128,
};

/**
 * Email domain validation configuration
 */
export const emailConfig = {
  studentDomain: process.env.STUDENT_EMAIL_DOMAIN || '@student.guc.edu.eg',
  staffDomain: process.env.STAFF_EMAIL_DOMAIN || '@guc.edu.eg',
};

/**
 * University ID validation configuration
 */
export const universityIdConfig = {
  minLength: parseInt(process.env.UNIVERSITY_ID_MIN_LENGTH) || 1,
  maxLength: parseInt(process.env.UNIVERSITY_ID_MAX_LENGTH) || 50,
};

/**
 * Company name validation configuration
 */
export const companyNameConfig = {
  minLength: parseInt(process.env.COMPANY_NAME_MIN_LENGTH) || 2,
  maxLength: parseInt(process.env.COMPANY_NAME_MAX_LENGTH) || 100,
};

/**
 * Combined validation configuration
 */
export const validationConfig = {
  password: passwordConfig,
  email: emailConfig,
  universityId: universityIdConfig,
  companyName: companyNameConfig,
};

export default validationConfig;
