import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import ConnectCalendarButton from '../common/ConnectCalendarButton';
import Button from '../ui/Button';

/**
 * PostRegistrationModal Component
 * Displays a welcome modal after user registration, prompting them to connect Google Calendar
 * 
 * @param {boolean} isOpen - Whether the modal is visible
 * @param {function} onClose - Function to close the modal
 * @param {string} userId - Current user's ID
 */
const PostRegistrationModal = ({ isOpen, onClose, userId }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.3 }}
            className="relative bg-[var(--bg)] border border-white/10 rounded-xl shadow-2xl max-w-md w-full p-6 md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Calendar className="w-8 h-8 text-white" />
              </div>
            </div>

            {/* Header */}
            <h2 className="text-2xl md:text-3xl font-bold text-center text-[var(--text)] mb-3">
              Welcome to Nazamly! 🎉
            </h2>

            {/* Body */}
            <p className="text-center text-gray-400 mb-6 leading-relaxed">
              To ensure you never miss a workshop, trip, or event, connect your Google Calendar now. 
              We'll automatically add your registered events so you're always in the loop!
            </p>

            {/* Actions */}
            <div className="space-y-3">
              <ConnectCalendarButton 
                userId={userId} 
                variant="primary" 
                size="lg" 
                fullWidth
              >
                Connect Google Calendar
              </ConnectCalendarButton>

              <Button
                variant="ghost"
                size="lg"
                onClick={onClose}
                fullWidth
              >
                Skip for now
              </Button>
            </div>

            {/* Footer Note */}
            <p className="text-xs text-gray-500 text-center mt-4">
              You can always connect your calendar later from your profile settings.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PostRegistrationModal;
