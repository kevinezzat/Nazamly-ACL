/**
 * File validation utilities
 */

/**
 * Validate file type against accepted types
 * @param {File} file - The file to validate
 * @param {string} accept - Accepted file types (comma-separated)
 * @returns {boolean} - True if file type is valid
 */
export const validateFileType = (file, accept) => {
  if (!file || accept === '*') return true;
  
  const acceptedTypes = accept.split(',').map(type => type.trim());
  const fileType = file.type;
  const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
  
  return acceptedTypes.some(type => 
    type === fileType || 
    type === fileExtension ||
    (type.includes('/*') && fileType.startsWith(type.replace('/*', '')))
  );
};

/**
 * Validate file size
 * @param {File} file - The file to validate
 * @param {number} maxSize - Maximum size in bytes
 * @returns {boolean} - True if file size is valid
 */
export const validateFileSize = (file, maxSize) => {
  if (!file) return true;
  return file.size <= maxSize;
};

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file type icon based on MIME type
 * @param {File} file - The file object
 * @returns {string} - Icon class or component identifier
 */
export const getFileTypeIcon = (file) => {
  if (!file) return 'upload';
  
  if (file.type.startsWith('image/')) {
    return 'image';
  } else if (file.type === 'application/pdf') {
    return 'pdf';
  } else if (file.type.startsWith('video/')) {
    return 'video';
  } else if (file.type.startsWith('audio/')) {
    return 'audio';
  }
  
  return 'document';
};

/**
 * Generate preview URL for file (for images)
 * @param {File} file - The file object
 * @returns {string|null} - Object URL for preview or null
 */
export const generatePreviewUrl = (file) => {
  if (!file || !file.type.startsWith('image/')) {
    return null;
  }
  
  return URL.createObjectURL(file);
};

/**
 * Revoke preview URL to prevent memory leaks
 * @param {string} url - The object URL to revoke
 */
export const revokePreviewUrl = (url) => {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

export default {
  validateFileType,
  validateFileSize,
  formatFileSize,
  getFileTypeIcon,
  generatePreviewUrl,
  revokePreviewUrl,
};