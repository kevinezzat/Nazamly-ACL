import React, { useRef, useState } from 'react';
import { FaUpload, FaTimes, FaFileImage, FaFilePdf } from 'react-icons/fa';
import { validateFileType, validateFileSize, formatFileSize } from '../../utils/fileUtils';

/**
 * FileUpload Component
 * 
 * Features:
 * - Drag and drop support
 * - File type validation
 * - File size validation
 * - Preview for images
 * - Theme-aware styling
 */
const FileUpload = ({ 
  label, 
  accept = '*', 
  maxSize = 5 * 1024 * 1024, // 5MB default
  value, 
  onChange, 
  error,
  required = false,
  className = '',
  compact = false
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (file) => {
    // Validate file size
    if (!validateFileSize(file, maxSize)) {
      onChange(null, `File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`);
      return;
    }

    // Validate file type
    if (!validateFileType(file, accept)) {
      onChange(null, `File type not allowed. Accepted: ${accept}`);
      return;
    }

    onChange(file, null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleRemove = () => {
    onChange(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getFileIcon = (file) => {
    if (!file) return <FaUpload />;
    
    if (file.type.startsWith('image/')) {
      return <FaFileImage className="text-purple-400" />;
    } else if (file.type === 'application/pdf') {
      return <FaFilePdf className="text-pink-400" />;
    }
    return <FaUpload />;
  };



  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <label className={`block font-medium text-var ${compact ? 'text-xs' : 'text-sm'}`}>
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      
      <div
        className={`
          relative border-2 border-dashed rounded-2xl transition-all duration-300
          bg-theme-glass backdrop-blur-md border-theme-glass-border
          ${isDragOver ? 'border-purple-400 bg-purple-400/10 backdrop-blur-lg' : 'hover:border-purple-300/50'}
          ${value ? 'border-green-400 bg-green-400/10' : ''}
          ${error ? 'border-red-400 bg-red-400/10' : ''}
          ${compact ? 'p-3' : 'p-4'}
          shadow-lg hover:shadow-xl
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
        />
        
        {value ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`${compact ? 'text-lg' : 'text-xl'} text-purple-400`}>
                {getFileIcon(value)}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-medium text-var truncate ${compact ? 'text-xs' : 'text-sm'}`}>
                  {value.name}
                </p>
                <p className={`muted ${compact ? 'text-xs' : 'text-sm'}`}>
                  {formatFileSize(value.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className={`
                text-red-400 hover:text-red-300 transition-all duration-200
                hover:bg-red-400/10 rounded-lg
                ${compact ? 'text-sm p-1.5' : 'text-lg p-2'}
              `}
            >
              <FaTimes />
            </button>
          </div>
        ) : (
          <div 
            className="text-center cursor-pointer hover:scale-105 transition-transform duration-200"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className={`text-purple-400 ${compact ? 'text-2xl mb-2' : 'text-3xl mb-3'}`}>
              <FaUpload className="mx-auto" />
            </div>
            <p className={`text-var font-medium ${compact ? 'text-xs mb-1' : 'text-sm mb-2'}`}>
              Click to upload or drag and drop
            </p>
            <p className={`muted ${compact ? 'text-xs' : 'text-sm'}`}>
              {accept !== '*' && `Accepted: ${accept.split(',').join(', ')}`}
              {maxSize && (
                <>
                  {accept !== '*' && ' • '}
                  Max size: {Math.round(maxSize / 1024 / 1024)}MB
                </>
              )}
            </p>
          </div>
        )}
        
        {/* Image preview for small images */}
        {value && value.type.startsWith('image/') && (
          <div className="mt-3 flex justify-center">
            <img
              src={URL.createObjectURL(value)}
              alt="Preview"
              className={`rounded-xl border border-theme-glass-border shadow-lg object-cover ${
                compact ? 'max-h-20 max-w-32' : 'max-h-32 max-w-48'
              }`}
              onLoad={(e) => {
                // Clean up object URL to prevent memory leaks
                setTimeout(() => URL.revokeObjectURL(e.target.src), 1000);
              }}
            />
          </div>
        )}
      </div>
      
      {error && (
        <p className={`text-red-400 ${compact ? 'text-xs' : 'text-sm'}`}>
          {error}
        </p>
      )}
    </div>
  );
};

export default FileUpload;