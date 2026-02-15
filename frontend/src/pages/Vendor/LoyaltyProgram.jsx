import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FaGift, FaPercentage, FaFileContract, FaQrcode, FaInfoCircle, FaSave, FaCheck, FaExclamationTriangle, FaTimes } from 'react-icons/fa'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import { applyToLoyaltyProgram, getLoyaltyProgramStatus, getLoyaltyProgramGuidelines, cancelLoyaltyProgram } from '../../services/loyaltyProgramService'
import { toast } from 'react-hot-toast'

const LoyaltyProgram = () => {
  const [applicationData, setApplicationData] = useState({
    discountRate: '',
    promoCode: '',
    businessType: '',
    expectedVolume: '',
    termsAccepted: false,
    businessDescription: '',
    marketingConsent: false
  })
  const [currentStatus, setCurrentStatus] = useState(null)
  const [guidelines, setGuidelines] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [showGuidelines, setShowGuidelines] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})

  useEffect(() => {
    fetchLoyaltyProgramData()
  }, [])

  const fetchLoyaltyProgramData = async () => {
    // Fetch current status
    const statusResult = await getLoyaltyProgramStatus()
    if (statusResult.success) {
      setCurrentStatus(statusResult.data)
      if (statusResult.data.application) {
        setApplicationData({
          ...applicationData,
          ...statusResult.data.application
        })
      }
    }

    // Fetch guidelines
    const guidelinesResult = await getLoyaltyProgramGuidelines()
    if (guidelinesResult.success) {
      setGuidelines(guidelinesResult.data)
    }
  }

  const validateForm = () => {
    const errors = {}

    if (!applicationData.discountRate || applicationData.discountRate < 1 || applicationData.discountRate > 100) {
      errors.discountRate = 'Discount rate must be between 1% and 100%'
    }

    if (!applicationData.promoCode || applicationData.promoCode.length < 3) {
      errors.promoCode = 'Promo code must be at least 3 characters long'
    } else if (applicationData.promoCode.length > 20) {
      errors.promoCode = 'Promo code cannot exceed 20 characters'
    } else if (!/^[A-Z0-9]+$/.test(applicationData.promoCode.toUpperCase())) {
      errors.promoCode = 'Promo code can only contain letters and numbers (no spaces or special characters)'
    }

    if (!applicationData.businessType) {
      errors.businessType = 'Please select your business type'
    }

    if (!applicationData.expectedVolume) {
      errors.expectedVolume = 'Please select expected transaction volume'
    }

    if (!applicationData.businessDescription || applicationData.businessDescription.length < 50) {
      errors.businessDescription = 'Business description must be at least 50 characters'
    }

    if (!applicationData.termsAccepted) {
      errors.termsAccepted = 'You must accept the terms and conditions'
    }

    // Validate that we have enough information for terms and conditions text
    if (applicationData.termsAccepted && (!applicationData.businessType || !applicationData.expectedVolume)) {
      if (!applicationData.businessType) {
        errors.businessType = 'Business type is required'
      }
      if (!applicationData.expectedVolume) {
        errors.expectedVolume = 'Expected volume is required'
      }
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    let processedValue = type === 'checkbox' ? checked : value
    
    // Auto-convert promo code to uppercase
    if (name === 'promoCode') {
      processedValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    }
    
    setApplicationData(prev => ({
      ...prev,
      [name]: processedValue
    }))
    
    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    console.log('Form submitted with data:', applicationData)
    
    if (!validateForm()) {
      console.log('Validation failed with errors:', validationErrors)
      toast.error('Please fix the form validation errors before submitting')
      return
    }

    setIsSubmitting(true)
    console.log('Validation passed, submitting application...')

    try {
      const result = await applyToLoyaltyProgram(applicationData)
      console.log('Submit result:', result)
      
      if (result.success) {
        toast.success('Congratulations! You have successfully joined the GUC Loyalty Program!')
        // Refresh the data to get the updated status
        await fetchLoyaltyProgramData()
      } else {
        console.error('Application submission failed:', result)
        
        // Handle specific error messages
        if (result.error) {
          toast.error(result.error)
        } else {
          toast.error('Failed to submit application')
        }
        
        // Handle validation errors if they exist
        if (result.errors && result.errors.length > 0) {
          const errorMessages = result.errors.map(err => err.message || err).join('\n• ')
          toast.error(`Validation errors:\n• ${errorMessages}`, { duration: 6000 })
        }
      }
    } catch (error) {
      console.error('Submit error:', error)
      toast.error('Failed to submit application. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = async () => {
    const actionText = currentStatus?.status === 'approved' ? 'participation' : 'application'
    const confirmMessage = `Are you sure you want to cancel your loyalty program ${actionText}? This action cannot be undone.`
    
    if (!window.confirm(confirmMessage)) {
      return
    }

    setIsCancelling(true)
    console.log('Cancelling loyalty program...')

    try {
      const result = await cancelLoyaltyProgram()
      console.log('Cancel result:', result)
      
      if (result.success) {
        toast.success(`Loyalty program ${actionText} cancelled successfully!`)
        setCurrentStatus(null)
        setApplicationData({
          discountRate: '',
          promoCode: '',
          businessType: '',
          expectedVolume: '',
          termsAccepted: false,
          businessDescription: '',
          marketingConsent: false
        })
      } else {
        toast.error(result.error || 'Failed to cancel loyalty program')
      }
    } catch (error) {
      console.error('Cancel error:', error)
      toast.error('Failed to cancel loyalty program. Please try again.')
    } finally {
      setIsCancelling(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-100'
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'rejected': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const businessTypes = [
    'Food & Beverage',
    'Retail & Fashion',
    'Electronics',
    'Books & Stationery',
    'Health & Beauty',
    'Sports & Recreation',
    'Arts & Crafts',
    'Other Services'
  ]

  const volumeOptions = [
    '1-50 transactions/month',
    '51-200 transactions/month',
    '201-500 transactions/month',
    '500+ transactions/month'
  ]

  return (
    <div className="container mx-auto px-4 py-24" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold font-brand text-var">GUC Loyalty Program</h1>
          <p className="muted">Join our exclusive loyalty program to offer special discounts to GUC community members.</p>
        </div>
        <Link to="/bazaars" className="text-sm text-muted hover:text-var underline underline-offset-4">Back to Bazaars</Link>
      </div>

      {/* Current Status */}
      {currentStatus && (
        <GlassCard className="p-6 bg-primary-500/10 border border-primary-500/20 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold font-brand text-var">Application Status</h2>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isCancelling}
              className="text-primary-400 border-primary-500/30 hover:bg-primary-900/20"
            >
              {isCancelling ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-400 mr-2"></div>
                  Cancelling...
                </>
              ) : (
                <>
                  <FaTimes className="mr-2" />
                  Cancel {currentStatus.status === 'approved' ? 'Participation' : 'Application'}
                </>
              )}
            </Button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(currentStatus.status)}`}>
                {currentStatus.status?.charAt(0).toUpperCase() + currentStatus.status?.slice(1) || 'Not Applied'}
              </span>
              {currentStatus.submittedAt && (
                <p className="muted mt-2">
                  Submitted on {new Date(currentStatus.submittedAt).toLocaleDateString()}
                </p>
              )}
            </div>
            {currentStatus.status === 'approved' && (
              <div className="flex items-center text-primary-400">
                <FaCheck className="mr-2" />
                <span>Active Member</span>
              </div>
            )}
          </div>
        </GlassCard>
      )}

      {/* Guidelines Button */}
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => setShowGuidelines(!showGuidelines)}
        >
          <FaInfoCircle className="mr-2" />
          {showGuidelines ? 'Hide' : 'Show'} Program Guidelines & Requirements
        </Button>
      </div>

      {/* Guidelines */}
      {showGuidelines && (
        <GlassCard className="p-6 bg-primary-500/20 border border-primary-500/30 mb-6">
          <h3 className="text-lg font-semibold font-brand text-var mb-4">Program Guidelines</h3>
          <div className="space-y-3 muted">
            <div>
              <strong className="text-primary-400">Eligibility:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Active vendor with GUC for at least 3 months</li>
                <li>Positive feedback rating above 4.0</li>
                <li>Compliance with all vendor policies</li>
              </ul>
            </div>
            <div>
              <strong className="text-primary-400">Benefits:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Featured placement in loyalty program directory</li>
                <li>Special promotion opportunities</li>
                <li>Access to customer analytics</li>
                <li>Priority support</li>
              </ul>
            </div>
            <div>
              <strong className="text-primary-400">Requirements:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Maintain discount rate between 5-50%</li>
                <li>Honor promotional offers for duration specified</li>
                <li>Provide excellent customer service</li>
                <li>Report monthly transaction summaries</li>
              </ul>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Application Form */}
      <GlassCard className="p-8 card-surface">
        <h2 className="text-2xl font-semibold mb-6 font-brand text-var">Loyalty Program Application</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Discount Rate */}
          <div>
            <label className="flex items-center text-sm font-medium font-brand text-var mb-2">
              <FaPercentage className="mr-2 text-primary-400" />
              Discount Rate (%)
            </label>
            <input
              type="number"
              name="discountRate"
              value={applicationData.discountRate}
              onChange={handleInputChange}
              min="1"
              max="100"
              className={`w-full px-4 py-3 border rounded-lg text-var focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                validationErrors.discountRate ? 'border-red-500' : ''
              }`}
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: validationErrors.discountRate ? '#ef4444' : 'var(--border)' }}
              placeholder="e.g., 15"
              disabled={currentStatus?.status === 'approved'}
            />
            {validationErrors.discountRate && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.discountRate}</p>
            )}
            <p className="muted text-sm mt-1">
              Percentage discount you'll offer to GUC loyalty program members
            </p>
          </div>

          {/* Promo Code */}
          <div>
            <label className="flex items-center text-sm font-medium font-brand text-var mb-2">
              <FaQrcode className="mr-2 text-primary-400" />
              Promotional Code
            </label>
            <input
              type="text"
              name="promoCode"
              value={applicationData.promoCode}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg text-var focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                validationErrors.promoCode ? 'border-red-500' : ''
              }`}
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: validationErrors.promoCode ? '#ef4444' : 'var(--border)' }}
              placeholder="e.g., GUC2024 (letters and numbers only)"
              disabled={currentStatus?.status === 'approved'}
            />
            {validationErrors.promoCode && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.promoCode}</p>
            )}
            <p className="muted text-sm mt-1">
              Unique code that customers will use to claim the discount
            </p>
          </div>

          {/* Business Type */}
          <div>
            <label className="block text-sm font-medium font-brand text-var mb-2">
              Business Type
            </label>
            <select
              name="businessType"
              value={applicationData.businessType}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg text-var focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                validationErrors.businessType ? 'border-red-500' : ''
              }`}
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: validationErrors.businessType ? '#ef4444' : 'var(--border)' }}
              disabled={currentStatus?.status === 'approved'}
            >
              <option value="" className="muted">Select your business type</option>
              {businessTypes.map(type => (
                <option key={type} value={type} style={{ color: 'var(--text)', backgroundColor: 'var(--bg)' }}>{type}</option>
              ))}
            </select>
            {validationErrors.businessType && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.businessType}</p>
            )}
          </div>

          {/* Expected Volume */}
          <div>
            <label className="block text-sm font-medium font-brand text-var mb-2">
              Expected Transaction Volume
            </label>
            <select
              name="expectedVolume"
              value={applicationData.expectedVolume}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg text-var focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                validationErrors.expectedVolume ? 'border-red-500' : ''
              }`}
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: validationErrors.expectedVolume ? '#ef4444' : 'var(--border)' }}
              disabled={currentStatus?.status === 'approved'}
            >
              <option value="" className="muted">Select expected volume</option>
              {volumeOptions.map(option => (
                <option key={option} value={option} style={{ color: 'var(--text)', backgroundColor: 'var(--bg)' }}>{option}</option>
              ))}
            </select>
            {validationErrors.expectedVolume && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.expectedVolume}</p>
            )}
          </div>

          {/* Business Description */}
          <div>
            <label className="block text-sm font-medium font-brand text-var mb-2">
              Business Description
            </label>
            <textarea
              name="businessDescription"
              value={applicationData.businessDescription}
              onChange={handleInputChange}
              rows={4}
              className={`w-full px-4 py-3 border rounded-lg text-var focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                validationErrors.businessDescription ? 'border-red-500' : ''
              }`}
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: validationErrors.businessDescription ? '#ef4444' : 'var(--border)' }}
              placeholder="Describe your business, products/services, and target audience..."
              disabled={currentStatus?.status === 'approved'}
            />
            {validationErrors.businessDescription && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.businessDescription}</p>
            )}
            <p className="muted text-sm mt-1">
              Minimum 50 characters. This helps us understand your business better.
            </p>
          </div>

          {/* Marketing Consent */}
          <div>
            <label className="flex items-start">
              <input
                type="checkbox"
                name="marketingConsent"
                checked={applicationData.marketingConsent}
                onChange={handleInputChange}
                className="mt-1 mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 rounded"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--input-bg)' }}
                disabled={currentStatus?.status === 'approved'}
              />
              <span className="text-sm muted">
                I consent to receive marketing communications and promotional materials from GUC regarding the loyalty program.
              </span>
            </label>
          </div>

          {/* Terms and Conditions */}
          <div>
            <label className="flex items-start">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={applicationData.termsAccepted}
                onChange={handleInputChange}
                className="mt-1 mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 rounded"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--input-bg)' }}
                disabled={currentStatus?.status === 'approved'}
              />
              <span className="text-sm muted">
                <FaFileContract className="inline mr-1 text-primary-400" />
                I agree to the <span className="text-primary-400 underline cursor-pointer">Terms and Conditions</span> of the GUC Loyalty Program, including maintaining the specified discount rate, honoring promotional offers, and providing excellent customer service.
              </span>
            </label>
            {validationErrors.termsAccepted && (
              <p className="text-red-400 text-sm mt-1">{validationErrors.termsAccepted}</p>
            )}
          </div>

          {/* Submit Button */}
          {currentStatus?.status !== 'approved' && (
            <div className="flex justify-center mt-2">
              <Button
                type="submit"
                variant={isSubmitting || currentStatus?.status === 'pending' ? 'outline' : 'primary'}
                disabled={isSubmitting || currentStatus?.status === 'pending'}
                onClick={(e) => {
                  console.log('Button clicked')
                  // Let the form handle the submit
                }}
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Submitting Application...
                  </>
                ) : currentStatus?.status === 'pending' ? (
                  <>
                    <FaExclamationTriangle className="mr-2" />
                    Application Under Review
                  </>
                ) : (
                  <>
                    <FaSave className="mr-2" />
                    Submit Application
                  </>
                )}
              </Button>
            </div>
          )}

          {currentStatus?.status === 'approved' && (
            <div className="pt-4">
              <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-4">
                <div className="flex items-center" style={{ color: 'var(--slot-available-bg)' }}>
                  <FaCheck className="mr-2" />
                  <span className="font-medium">Congratulations! You're now a GUC Loyalty Program member.</span>
                </div>
                <p className="mt-2" style={{ color: 'var(--slot-available-bg)' }}>
                  Your promotional code <strong>{applicationData.promoCode}</strong> is active and customers can use it to get <strong>{applicationData.discountRate}%</strong> discount.
                </p>
              </div>
            </div>
          )}
        </form>
      </GlassCard>

      {/* Program Benefits */}
      <GlassCard className="mt-8 p-8 bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-600/30">
        <h3 className="text-2xl font-semibold mb-4 font-brand text-var">Why Join the Loyalty Program?</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold mb-2 font-brand text-primary-400">Increased Visibility</h4>
            <p className="muted">Get featured placement and reach more GUC community members.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-2 font-brand text-primary-400">Customer Analytics</h4>
            <p className="muted">Access detailed insights about your customer base and preferences.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-2 font-brand text-primary-400">Marketing Support</h4>
            <p className="muted">Benefit from coordinated marketing campaigns and promotions.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-2 font-brand text-primary-400">Community Trust</h4>
            <p className="muted">Build stronger relationships with the GUC community through exclusive offers.</p>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}

export default LoyaltyProgram