import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaStar, FaTimes } from 'react-icons/fa';

/**
 * PointsEarnedNotification Component
 * Shows a celebration notification when users earn reward points
 */
const PointsEarnedNotification = ({ points, show, onClose, duration = 5000 }) => {
  const [isVisible, setIsVisible] = useState(show);

  useEffect(() => {
    setIsVisible(show);
    if (show && duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [show, duration, onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="fixed top-24 right-4 z-[100] max-w-sm"
        >
          <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg shadow-2xl p-4 flex items-center gap-3">
            {/* Animated Stars */}
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="text-3xl"
              >
                <FaStar />
              </motion.div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute inset-0 text-3xl text-yellow-200 opacity-50"
              >
                <FaStar />
              </motion.div>
            </div>

            {/* Content */}
            <div className="flex-1">
              <div className="font-bold text-lg">Points Earned! 🎉</div>
              <div className="text-sm">
                You earned <span className="font-bold text-xl">+{points}</span> reward points!
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={() => {
                setIsVisible(false);
                if (onClose) onClose();
              }}
              className="text-white/80 hover:text-white transition-colors"
              aria-label="Close notification"
            >
              <FaTimes />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PointsEarnedNotification;
