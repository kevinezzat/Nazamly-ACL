import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCamera, FaTrash, FaTimes, FaSpinner } from 'react-icons/fa';
import Button from '../ui/Button';
import { uploadProfilePicture, deleteProfilePicture } from '../../services/userService';

const ProfilePictureModal = ({ isOpen, onClose, user, onUpdateUser }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file type
      if (!selectedFile.type.startsWith('image/')) {
        setError('Please select an image file.');
        return;
      }
      // Validate file size (e.g., 5MB)
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('Image size should be less than 5MB.');
        return;
      }

      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await uploadProfilePicture(file);
      if (result.success) {
        onUpdateUser({ profilePicture: result.profilePicture });
        handleClose();
      } else {
        setError(result.error);
      }
    } catch {
      setError('Failed to upload image.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to remove your profile picture?')) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await deleteProfilePicture();
      if (result.success) {
        // Backend returns success, we need to update local state to remove profilePicture
        // Assuming backend unsets the field.
        // We pass an object that will be merged. To remove it, we might need to set it to null or undefined.
        // In useAuth updateUser: { ...user, ...userData }
        // So passing { profilePicture: undefined } might not remove the key if spread doesn't ignore undefined, 
        // but it will set the value to undefined.
        // Ideally we set it to null.
        onUpdateUser({ profilePicture: null }); 
        setPreview(null);
        setFile(null);
        handleClose();
      } else {
        setError(result.error);
      }
    } catch {
      setError('Failed to delete image.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreview(null);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleClose}
        >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0D1024] border border-white/10 rounded-xl p-6 max-w-md w-full mx-4 shadow-xl relative"
            >
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors"
            >
              <FaTimes />
            </button>

            <h3 className="text-xl font-semibold text-white mb-6">Edit Profile Picture</h3>

            <div className="flex flex-col items-center gap-6">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white/10 bg-white/5">
                  {preview ? (
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  ) : user?.profilePicture?.url ? (
                    <img src={user.profilePicture.url} alt="Current" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-white/20">
                      {(user?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}
                    </div>
                  )}
                </div>
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                >
                  <FaCamera className="text-white text-2xl" />
                </button>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />

              {error && (
                <div className="text-red-400 text-sm text-center bg-red-400/10 px-3 py-2 rounded-lg w-full">
                  {error}
                </div>
              )}

              <div className="flex gap-3 w-full">
                {user?.profilePicture?.url && !preview && (
                  <Button
                    variant="outline"
                    className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
                    onClick={handleDelete}
                    disabled={isLoading}
                  >
                    {isLoading ? <FaSpinner className="animate-spin mx-auto" /> : <><FaTrash className="mr-2" /> Remove</>}
                  </Button>
                )}
                
                {preview && (
                   <Button
                    variant="primary"
                    className="flex-1"
                    onClick={handleUpload}
                    disabled={isLoading}
                  >
                    {isLoading ? <FaSpinner className="animate-spin mx-auto" /> : 'Save Changes'}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ProfilePictureModal;
