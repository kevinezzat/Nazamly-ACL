/**
 * Example: Integration of Reward Points Notification in Payment Flow
 * 
 * This file demonstrates how to integrate the PointsEarnedNotification
 * component into your payment success flow.
 */

import React, { useState } from 'react';
import PointsEarnedNotification from '../../components/RewardPoints/PointsEarnedNotification';
import { calculatePointsEarned } from '../../utils/rewardPointsUtils';

/**
 * Example 1: Event Registration Payment
 */
export const EventRegistrationExample = () => {
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const handlePaymentSuccess = async (paymentAmount) => {
    // Your existing payment success logic here...
    
    // Calculate points earned (10 pts per 100 EGP)
    const points = calculatePointsEarned(paymentAmount);
    
    if (points > 0) {
      setPointsEarned(points);
      setShowPointsNotification(true);
    }
    
    // Continue with your existing flow...
  };

  return (
    <div>
      {/* Your payment component UI */}
      
      {/* Add the notification component */}
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
        duration={5000}
      />
    </div>
  );
};

/**
 * Example 2: Court Booking Payment
 */
export const CourtBookingExample = () => {
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const handleBookingComplete = (bookingData) => {
    // After successful booking and payment
    const totalAmount = bookingData.totalPrice;
    
    // Calculate points
    const points = calculatePointsEarned(totalAmount);
    
    if (points > 0) {
      setPointsEarned(points);
      setShowPointsNotification(true);
      
      // Optional: Refresh points balance in navbar
      // This will happen automatically when user opens the dropdown
    }
  };

  return (
    <div>
      {/* Your court booking UI */}
      
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
      />
    </div>
  );
};

/**
 * Example 3: Gym Session Payment
 */
export const GymSessionExample = () => {
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const finalizeGymRegistration = async (sessionFee) => {
    try {
      // Your gym registration logic
      
      // After successful payment
      const points = calculatePointsEarned(sessionFee);
      
      if (points > 0) {
        setPointsEarned(points);
        setShowPointsNotification(true);
      }
      
      // Success message, redirect, etc.
    } catch (error) {
      // Error handling
    }
  };

  return (
    <div>
      {/* Your gym session UI */}
      
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
      />
    </div>
  );
};

/**
 * Example 4: Using with existing RegisterEventModal
 * 
 * In your RegisterEventModal component:
 */
export const RegisterEventModalEnhancement = () => {
  // Add these state variables to your existing modal
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  // In your handleRegister or payment success callback:
  const onPaymentSuccess = (amount) => {
    // Your existing success logic...
    
    // Add points notification
    const points = calculatePointsEarned(amount);
    if (points > 0) {
      setPointsEarned(points);
      setShowPointsNotification(true);
    }
  };

  // Add to your JSX return:
  return (
    <>
      {/* Your existing modal JSX */}
      
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
      />
    </>
  );
};

/**
 * Example 5: Multiple Purchases in One Transaction
 */
export const MultipleItemsExample = () => {
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const handleBulkPurchase = (items) => {
    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => sum + item.price, 0);
    
    // Calculate total points
    const totalPoints = calculatePointsEarned(totalAmount);
    
    if (totalPoints > 0) {
      setPointsEarned(totalPoints);
      setShowPointsNotification(true);
    }
  };

  return (
    <div>
      {/* Your bulk purchase UI */}
      
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
      />
    </div>
  );
};

/**
 * Best Practices:
 * 
 * 1. Only show notification for successful payments
 * 2. Calculate points immediately after payment confirmation
 * 3. Use the calculatePointsEarned utility for consistency
 * 4. Set duration to 5000ms (5 seconds) for good user experience
 * 5. Allow users to close notification manually
 * 6. Don't stack multiple notifications - clear previous before showing new
 * 7. Consider adding a brief delay before showing notification for better UX
 */

/**
 * Advanced Example: With delay and animation coordination
 */
export const AdvancedExample = () => {
  const [showPointsNotification, setShowPointsNotification] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const handlePaymentSuccess = async (amount) => {
    // Your payment success logic
    
    const points = calculatePointsEarned(amount);
    
    if (points > 0) {
      // Small delay for better UX - let payment success message show first
      setTimeout(() => {
        setPointsEarned(points);
        setShowPointsNotification(true);
      }, 1000); // 1 second delay
    }
  };

  return (
    <div>
      {/* Your component UI */}
      
      <PointsEarnedNotification
        points={pointsEarned}
        show={showPointsNotification}
        onClose={() => setShowPointsNotification(false)}
        duration={5000}
      />
    </div>
  );
};

/**
 * Integration Notes:
 * 
 * - The backend should handle actual points crediting
 * - Frontend notification is just for user feedback
 * - Points balance will update when user next views their profile
 * - Can optionally fetch updated balance after showing notification
 * - Backend should return points earned in payment success response
 */

export default {
  EventRegistrationExample,
  CourtBookingExample,
  GymSessionExample,
  RegisterEventModalEnhancement,
  MultipleItemsExample,
  AdvancedExample
};
