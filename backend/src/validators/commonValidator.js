/**
 * Common/shared validation utilities
 * These are generic validators that can be reused across different parts of the application
 */

/**
 * Validates if a string is a valid email format
 * @param {string} email - The email to validate
 * @returns {boolean} True if valid email format, false otherwise
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Checks if a value is a non-empty string
 * @param {any} value - The value to check
 * @returns {boolean} True if value is a non-empty string, false otherwise
 */
export const isNonEmptyString = (value) => {
  return typeof value === 'string' && value.trim().length > 0;
};

/**
 * Validates if a string meets minimum length requirement
 * @param {string} value - The string to validate
 * @param {number} minLength - The minimum required length
 * @returns {boolean} True if string meets minimum length, false otherwise
 */
export const hasMinLength = (value, minLength) => {
  return value && value.length >= minLength;
};

/**
 * Validates if a string meets maximum length requirement
 * @param {string} value - The string to validate
 * @param {number} maxLength - The maximum allowed length
 * @returns {boolean} True if string is within max length, false otherwise
 */
export const hasMaxLength = (value, maxLength) => {
  return value && value.length <= maxLength;
};

/**
 * Validates if a string is within a specific length range
 * @param {string} value - The string to validate
 * @param {number} minLength - The minimum required length
 * @param {number} maxLength - The maximum allowed length
 * @returns {boolean} True if string is within range, false otherwise
 */
export const isWithinLength = (value, minLength, maxLength) => {
  return hasMinLength(value, minLength) && hasMaxLength(value, maxLength);
};

/**
 * Validates if a value is a valid MongoDB ObjectId format
 * @param {string} id - The ID to validate
 * @returns {boolean} True if valid ObjectId format, false otherwise
 */
export const isValidObjectId = (id) => {
  const objectIdRegex = /^[0-9a-fA-F]{24}$/;
  return objectIdRegex.test(id);
};

/**
 * Sanitizes a string by removing leading/trailing whitespace
 * @param {string} value - The string to sanitize
 * @returns {string} Sanitized string
 */
export const sanitizeString = (value) => {
  return typeof value === 'string' ? value.trim() : '';
};

/**
 * Validates if a string contains only alphanumeric characters
 * @param {string} value - The string to validate
 * @returns {boolean} True if only alphanumeric, false otherwise
 */
export const isAlphanumeric = (value) => {
  const alphanumericRegex = /^[a-zA-Z0-9]+$/;
  return alphanumericRegex.test(value);
};

/**
 * Validates if a value is a valid URL
 * @param {string} url - The URL to validate
 * @returns {boolean} True if valid URL, false otherwise
 */
export const isValidURL = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Validates if a value exists in an array of allowed values
 * @param {any} value - The value to check
 * @param {Array} allowedValues - Array of allowed values
 * @returns {boolean} True if value is in allowed array, false otherwise
 */
export const isInEnum = (value, allowedValues) => {
  return allowedValues.includes(value);
};
