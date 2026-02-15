import React, { useState, useEffect } from 'react';
import { createPaymentIntent, finalizePayment, confirmTestPayment } from '../../services/paymentService';

const PaymentModal = ({ application, isOpen, onClose, onPaymentSuccess }) => {
  const [fee, setFee] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [cardErrors, setCardErrors] = useState({
    cardNumber: '',
    cardholderName: '',
    expiryDate: '',
    cvv: ''
  });
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  });

  // Calculate days remaining for payment deadline
  const getDaysRemaining = () => {
    let deadline;
    
    // Use paymentDeadline if available, otherwise calculate from reviewedAt
    if (application.paymentDeadline) {
      deadline = new Date(application.paymentDeadline);
    } else if (application.reviewedAt) {
      const reviewedDate = new Date(application.reviewedAt);
      deadline = new Date(reviewedDate.getTime() + (3 * 24 * 60 * 60 * 1000)); // 3 days after review
    } else {
      return 0; // No review date available
    }
    
    const now = new Date();
    const diffTime = deadline - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const loadFee = async () => {
    if (!application) return;
    setLoading(true);
    setError('');
    
    // Use fee data directly from application instead of making API call
    if (application.participationFee) {
      setFee({
        amount: application.participationFee,
        baseFee: application.participationFee, // Show total as base fee for simplicity
        currency: 'egp',
        applicationId: application.id,
        boothSize: application.boothSize,
        eventName: application.event?.name || 'Platform Booth',
        status: application.status,
        isPaid: false, // Will be determined by payment status
        paymentDeadline: application.paymentDeadline,
        locationSurcharge: 0,
        sizeSurcharge: 0,
        durationSurcharge: 0
      });
    } else {
      setError('Participation fee not available for this application');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen && application) {
      loadFee();
    }
  }, [isOpen, application]);

  // Card validation functions
  const validateCardNumber = (cardNumber) => {
    const cleaned = cardNumber.replace(/\D/g, '');
    if (!cleaned) return 'Card number is required';
    if (cleaned.length < 13) return 'Card number must be at least 13 digits';
    if (cleaned.length > 19) return 'Card number must be at most 19 digits';
    
    // Basic Luhn algorithm check
    let sum = 0;
    let isEven = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned.charAt(i), 10);
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      isEven = !isEven;
    }
    
    if (sum % 10 !== 0) return 'Invalid card number';
    return '';
  };

  const validateCardholderName = (name) => {
    if (!name.trim()) return 'Cardholder name is required';
    if (name.trim().length < 2) return 'Name must be at least 2 characters';
    if (!/^[a-zA-Z\s]+$/.test(name)) return 'Name can only contain letters and spaces';
    return '';
  };

  const validateExpiryDate = (expiry) => {
    if (!expiry) return 'Expiry date is required';
    if (!/^\d{2}\/\d{2}$/.test(expiry)) return 'Invalid format (MM/YY)';
    
    const [month, year] = expiry.split('/');
    const monthNum = parseInt(month, 10);
    const yearNum = parseInt('20' + year, 10);
    
    if (monthNum < 1 || monthNum > 12) return 'Invalid month';
    
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) {
      return 'Card has expired';
    }
    
    return '';
  };

  const validateCVV = (cvv) => {
    if (!cvv) return 'CVV is required';
    if (!/^\d{3,4}$/.test(cvv)) return 'CVV must be 3 or 4 digits';
    return '';
  };

  const handleCardInputChange = (field, value) => {
    setCardDetails(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error for this field when user starts typing
    setCardErrors(prev => ({
      ...prev,
      [field]: ''
    }));
    
    // Real-time validation
    let error = '';
    switch (field) {
      case 'cardNumber':
        error = validateCardNumber(value);
        break;
      case 'cardholderName':
        error = validateCardholderName(value);
        break;
      case 'expiryDate':
        error = validateExpiryDate(value);
        break;
      case 'cvv':
        error = validateCVV(value);
        break;
    }
    
    if (error) {
      setCardErrors(prev => ({
        ...prev,
        [field]: error
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (paymentMethod === 'credit_card') {
        // Validate all card fields before proceeding
        const newCardErrors = {
          cardNumber: validateCardNumber(cardDetails.cardNumber),
          cardholderName: validateCardholderName(cardDetails.cardholderName),
          expiryDate: validateExpiryDate(cardDetails.expiryDate),
          cvv: validateCVV(cardDetails.cvv)
        };
        
        setCardErrors(newCardErrors);
        
        // Check if there are any errors
        const hasErrors = Object.values(newCardErrors).some(error => error !== '');
        if (hasErrors) {
          setError('Please fix the card details errors before proceeding.');
          setSubmitting(false);
          return;
        }
        // Step 1: Create payment intent
        const intentResp = await createPaymentIntent(application.id);
        if (!intentResp.success) {
          // Handle the case where payment is already made
          if (intentResp.error && intentResp.error.includes('already paid')) {
            setSuccess('Payment has already been completed for this application.');
            setTimeout(() => {
              onPaymentSuccess?.(application.id); // Mark as paid in parent
              onClose();
            }, 2000);
            return;
          }
          setError(intentResp.error || 'Failed to create payment intent');
          return;
        }

        const { clientSecret, paymentIntentId } = intentResp.data.data;
        
        // In development, we can use the test confirmation endpoint
        // In production, this would integrate with Stripe.js client-side
        if (process.env.NODE_ENV === 'development') {
          const confirmResp = await confirmTestPayment(application.id, paymentIntentId);
          if (!confirmResp.success) {
            setError(confirmResp.error || 'Payment confirmation failed');
            return;
          }
        }
        
        // Step 2: Finalize payment
        const finalizeResp = await finalizePayment(application.id, paymentIntentId);
        if (finalizeResp.success) {
          setSuccess('Payment successful! Your booth registration is now complete.');
          setTimeout(() => {
            onPaymentSuccess?.(application.id);
            onClose();
          }, 2000);
        } else {
          setError(finalizeResp.error || 'Payment finalization failed');
        }
      } else {
        // For other payment methods (bank transfer, cash), just show instructions
        setSuccess(`Payment method selected: ${paymentMethod}. Please follow the instructions above to complete payment.`);
        setTimeout(() => {
          onClose();
        }, 3000);
      }
    } catch (err) {
      console.error('Payment processing error:', err);
      setError('Payment processing failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const daysRemaining = getDaysRemaining();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div 
        className="w-full max-w-md rounded-xl p-6 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-brand text-var">Payment Required</h2>
          <button
            onClick={onClose}
            className="muted hover:text-var text-xl"
          >
            ×
          </button>
        </div>

        {/* Payment Deadline Warning */}
        <div className={`mb-4 p-3 rounded-lg border ${daysRemaining <= 1 ? 'bg-red-900/30 border-red-500/30' : 'bg-yellow-900/30 border-yellow-500/30'}`}>
          <div className="text-sm">
            <strong>Payment Deadline:</strong> {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Payment must be completed within 3 days of acceptance
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg text-green-300 text-sm">
            {success}
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <div className="muted">Calculating fee...</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Application Details */}
            <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--panel-bg)' }}>
              <h3 className="font-medium mb-2 font-brand text-var">Application Details</h3>
              <div className="text-sm muted space-y-1">
                <div>Type: <span className="capitalize">{application.type}</span></div>
                {application.event && (
                  <div>Event: {application.event.name}</div>
                )}
                <div>Booth Size: {application.boothSize}</div>
                {application.setupDuration && (
                  <div>Duration: {application.setupDuration} week{application.setupDuration !== 1 ? 's' : ''}</div>
                )}
                <div>Location: {application.event?.location || application.setupLocation}</div>
              </div>
            </div>

            {/* Fee Information */}
            {fee && (
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--panel-bg)' }}>
                <h3 className="font-medium mb-2 font-brand text-var">Payment Information</h3>
                <div className="text-sm muted space-y-1">
                  <div className="flex justify-between">
                    <span>Participation Fee:</span>
                    <span>EGP {fee.amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Currency:</span>
                    <span>Egyptian Pound (EGP)</span>
                  </div>
                  <div className="pt-2 flex justify-between font-semibold font-brand text-var text-lg" style={{ borderTop: '1px solid var(--border)' }}>
                    <span>Total Amount:</span>
                    <span>EGP {fee.amount}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Receipt will be sent automatically to your account email */}

            {/* Payment Method */}
            <div>
              <label className="block text-sm font-medium mb-2 font-brand text-var">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded focus:outline-none focus:border-primary-500"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: '1px solid var(--border)' }}
              >
                <option value="credit_card">Credit Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash Payment</option>
              </select>
            </div>

            {/* Credit Card Details */}
            {paymentMethod === 'credit_card' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm mb-1 font-brand text-var">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardDetails.cardholderName}
                    onChange={(e) => handleCardInputChange('cardholderName', e.target.value)}
                    className={`w-full px-3 py-2 rounded focus:outline-none focus:border-primary-500 ${cardErrors.cardholderName ? 'border-red-500' : ''}`}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: `1px solid ${cardErrors.cardholderName ? '#ef4444' : 'var(--border)'}` }}
                    required
                  />
                  {cardErrors.cardholderName && (
                    <p className="text-red-400 text-xs mt-1">{cardErrors.cardholderName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm mb-1 font-brand text-var">Card Number</label>
                  <input
                    type="text"
                    value={cardDetails.cardNumber}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/\D/g, '').slice(0, 19);
                      // Format with spaces for better readability
                      const formatted = cleaned.replace(/(\d{4})(?=\d)/g, '$1 ');
                      handleCardInputChange('cardNumber', formatted);
                    }}
                    placeholder="1234 5678 9012 3456"
                    className={`w-full px-3 py-2 rounded focus:outline-none focus:border-primary-500 ${cardErrors.cardNumber ? 'border-red-500' : ''}`}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: `1px solid ${cardErrors.cardNumber ? '#ef4444' : 'var(--border)'}` }}
                    required
                  />
                  {cardErrors.cardNumber && (
                    <p className="text-red-400 text-xs mt-1">{cardErrors.cardNumber}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-1 font-brand text-var">Expiry Date</label>
                    <input
                      type="text"
                      value={cardDetails.expiryDate}
                      onChange={(e) => {
                        let value = e.target.value.replace(/\D/g, '');
                        if (value.length >= 2) {
                          value = value.slice(0, 2) + '/' + value.slice(2, 4);
                        }
                        handleCardInputChange('expiryDate', value);
                      }}
                      placeholder="MM/YY"
                      className={`w-full px-3 py-2 rounded focus:outline-none focus:border-primary-500 ${cardErrors.expiryDate ? 'border-red-500' : ''}`}
                      style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: `1px solid ${cardErrors.expiryDate ? '#ef4444' : 'var(--border)'}` }}
                      required
                    />
                    {cardErrors.expiryDate && (
                      <p className="text-red-400 text-xs mt-1">{cardErrors.expiryDate}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm mb-1 font-brand text-var">CVV</label>
                    <input
                      type="text"
                      value={cardDetails.cvv}
                      onChange={(e) => handleCardInputChange('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="123"
                      className={`w-full px-3 py-2 rounded focus:outline-none focus:border-primary-500 ${cardErrors.cvv ? 'border-red-500' : ''}`}
                      style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', border: `1px solid ${cardErrors.cvv ? '#ef4444' : 'var(--border)'}` }}
                      required
                    />
                    {cardErrors.cvv && (
                      <p className="text-red-400 text-xs mt-1">{cardErrors.cvv}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Bank Transfer Instructions */}
            {paymentMethod === 'bank_transfer' && (
              <div className="bg-blue-900/20 p-3 rounded-lg text-sm">
                <h4 className="font-medium mb-2">Bank Transfer Instructions</h4>
                <div className="text-gray-300 space-y-1">
                  <div>Bank: University Events Bank</div>
                  <div>Account: 1234-5678-9012</div>
                  <div>Reference: {application.id}</div>
                  <div className="mt-2 text-yellow-300">
                    Please include the reference number in your transfer
                  </div>
                </div>
              </div>
            )}

            {/* Cash Payment Instructions */}
            {paymentMethod === 'cash' && (
              <div className="bg-green-900/20 p-3 rounded-lg text-sm">
                <h4 className="font-medium mb-2">Cash Payment Instructions</h4>
                <div className="text-gray-300 space-y-1">
                  <div>Visit: Events Office, Room 101</div>
                  <div>Hours: Monday-Friday, 9:00 AM - 5:00 PM</div>
                  <div>Bring: Application ID {application.id}</div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 rounded transition-colors font-brand"
                style={{ backgroundColor: 'var(--panel-bg)', color: 'var(--text)', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !fee || daysRemaining <= 0 || success}
                className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-500 disabled:bg-slate-600 disabled:cursor-not-allowed rounded text-white transition-colors font-brand"
              >
                {success ? '✓ Payment Complete' : submitting ? 'Processing...' : `Pay EGP ${fee?.amount || 0}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;