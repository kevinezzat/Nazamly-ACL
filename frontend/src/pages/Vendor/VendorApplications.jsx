import React, { useEffect, useState } from 'react'
import GlassCard from '../../components/ui/GlassCard'
import Button from '../../components/ui/Button'
import PaymentModal from '../../components/vendor/PaymentModal'
import { getVendorApplications, cancelVendorApplication } from '../../services/vendorService'
// Receipt functionality handled automatically by backend

const statusFilters = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
]

const VendorApplications = () => {
  const [applications, setApplications] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [selectedApplication, setSelectedApplication] = useState(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paidApplications, setPaidApplications] = useState(new Set())
  const [cancelling, setCancelling] = useState(new Set())
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [applicationToCancel, setApplicationToCancel] = useState(null)

  const load = async (opts = {}) => {
    setLoading(true)
    setError('')
    try {
      const resp = await getVendorApplications({
        status,
        page: opts.page || pagination.page,
        limit: pagination.limit,
      })
      if (resp.success) {
        // API returns { data: [...], pagination: {...}, message: "..." }
        const applicationsData = resp.data.data || resp.data || []
        const mappedApplications = applicationsData.map(a => ({
          id: a._id,
          status: a.status,
          submittedAt: a.submittedAt,
          reviewedAt: a.reviewedAt,
          type: a.event ? 'bazaar' : 'platform',
          event: a.event ? {
            name: a.event.name,
            startDate: a.event.startDate,
            endDate: a.event.endDate,
            location: a.event.location,
          } : null,
          attendees: a.attendees || [],
          boothSize: a.boothSize || null,
          setupDuration: a.setupDuration,
          boothCode: a.boothCode || null,
          participationFee: a.participationFee,
          paymentDeadline: a.paymentDeadline,
          isPaid: a.isPaid || false,
        }))
        setApplications(mappedApplications)
        
        // Payment status will be determined when user tries to pay
        // Pagination is at resp.data.pagination
        setPagination(prev => ({ ...prev, ...(resp.data.pagination || {}) }))
      } else {
        setApplications([])
        setError(resp.error || 'No applications found')
      }
    } catch {
      setError('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  // Helper function to determine if payment is required and status
  const getPaymentInfo = (app) => {
    // If no participation fee set, no payment required
    if (!app.participationFee || app.participationFee <= 0) {
      return { isPaid: true, canPay: false, paymentRequired: false }
    }
    
    // Check backend payment status or session tracking
    const isPaid = app.isPaid || paidApplications.has(app.id)
    
    if (isPaid) {
      return { isPaid: true, canPay: false, paymentRequired: true }
    }
    
    // For approved applications with fee > 0, payment is required
    if (app.status === 'approved' || app.status === 'accepted') {
      return { isPaid: false, canPay: true, paymentRequired: true }
    }
    
    return { isPaid: false, canPay: false, paymentRequired: false }
  }

  const handlePaymentClick = (application) => {
    // Check if already paid (from backend or session)
    if (application.isPaid || paidApplications.has(application.id)) {
      setError('This application has already been paid.')
      return
    }
    
    setSelectedApplication(application)
    setShowPaymentModal(true)
  }

  const handlePaymentSuccess = (applicationId) => {
    // Mark the application as paid
    setPaidApplications(prev => new Set([...prev, applicationId]))
    
    // Close the payment modal
    setShowPaymentModal(false)
    setSelectedApplication(null)
    
    // Optionally refresh the list to get updated data
    load()
  }

  const handleCancelClick = (application) => {
    setApplicationToCancel(application)
    setShowCancelConfirm(true)
  }

  const handleCancelConfirm = async () => {
    if (!applicationToCancel) return
    
    setCancelling(prev => new Set([...prev, applicationToCancel.id]))
    setError('')
    
    try {
      const response = await cancelVendorApplication(applicationToCancel.id)
      if (response.success) {
        // Remove from applications list or refresh
        load()
      } else {
        setError(response.error || 'Failed to cancel application')
      }
    } catch (err) {
      setError('Failed to cancel application')
    } finally {
      setCancelling(prev => {
        const newSet = new Set(prev)
        newSet.delete(applicationToCancel.id)
        return newSet
      })
      setShowCancelConfirm(false)
      setApplicationToCancel(null)
    }
  }



  const getPaymentDeadline = (application) => {
    if (application.paymentDeadline) {
      return new Date(application.paymentDeadline)
    }
    if (!application.reviewedAt) return null
    const deadline = new Date(new Date(application.reviewedAt).getTime() + (3 * 24 * 60 * 60 * 1000))
    return deadline
  }

  const isPaymentOverdue = (application) => {
    const deadline = getPaymentDeadline(application)
    return deadline && new Date() > deadline
  }

  // Receipt functionality is handled automatically by the backend
  // Receipts are sent via email when payments are processed

  useEffect(() => {
    load({ page: 1 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <div className="container mx-auto px-4 py-24" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold font-brand text-var">My Booth Applications</h1>
        <div className="flex gap-2">
          {statusFilters.map(f => (
            <Button key={f.label} variant={status === f.value ? 'primary' : 'outline'} onClick={() => setStatus(f.value)}>
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      <GlassCard className="p-6 card-surface">
        {loading ? (
          <div className="muted">Loading...</div>
        ) : error ? (
          <div className="text-primary-400">{error}</div>
        ) : applications.length === 0 ? (
          <div className="muted">No applications found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="muted">
                  <th className="py-2 px-3 font-brand">Type</th>
                  <th className="py-2 px-3 font-brand">Event</th>
                  <th className="py-2 px-3 font-brand">Dates</th>
                  <th className="py-2 px-3 font-brand">Location</th>
                  <th className="py-2 px-3 font-brand">Booth Size</th>
                  <th className="py-2 px-3 font-brand">Submitted</th>
                  <th className="py-2 px-3 font-brand">Status</th>
                  <th className="py-2 px-3 font-brand">Payment</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((a) => (
                  <tr key={a.id} className="border-t text-var" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-2 px-3 capitalize">{a.type}</td>
                    <td className="py-2 px-3">{a.event ? a.event.name : '-'}</td>
                    <td className="py-2 px-3">
                      {a.event ? (
                        <>
                          {new Date(a.event.startDate).toLocaleString()} - {new Date(a.event.endDate).toLocaleString()}
                        </>
                      ) : '-'}
                    </td>
                    <td className="py-2 px-3">{a.event ? a.event.location : (a.boothCode ? `Booth ${a.boothCode}` : '-')}</td>
                    <td className="py-2 px-3">{a.boothSize || '-'}</td>
                    <td className="py-2 px-3">{a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '-'}</td>
                    <td className="py-2 px-3 capitalize">{a.status}</td>
                    <td className="py-2 px-3">
                      {(a.status === 'approved' || a.status === 'accepted') ? (
                        <div className="space-y-1">
                          {(() => {
                            const paymentInfo = getPaymentInfo(a)
                            return paymentInfo.isPaid ? (
                            <div className="space-y-1">
                              <div className="text-green-400 text-sm flex items-center gap-2 font-semibold">
                                ✓ Payment Complete
                              </div>
                            </div>
                          ) : paymentInfo.paymentRequired ? (
                            <div className="space-y-1">
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handlePaymentClick(a)}
                                  className="text-xs px-2 py-1"
                                >
                                  Pay
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCancelClick(a)}
                                  disabled={cancelling.has(a.id)}
                                  className="text-xs px-2 py-1 text-red-400 border-red-400 hover:bg-red-400 hover:text-white"
                                >
                                  {cancelling.has(a.id) ? 'Cancelling...' : 'Cancel'}
                                </Button>
                              </div>
                              {isPaymentOverdue(a) && (
                                <div className="text-primary-400 text-xs">
                                  Overdue
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="muted text-sm">No payment required</span>
                          )
                          })()}
                        </div>
                      ) : a.status === 'pending' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancelClick(a)}
                          disabled={cancelling.has(a.id)}
                          className="text-xs px-2 py-1 text-red-400 border-red-400 hover:bg-red-400 hover:text-white"
                        >
                          {cancelling.has(a.id) ? 'Cancelling...' : 'Cancel'}
                        </Button>
                      ) : (
                        <span className="muted text-sm">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between mt-4 muted">
          <span>
            Page {pagination.page || 1} of {pagination.pages || pagination.totalPages || 1}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={(pagination.page || 1) <= 1}
              onClick={() => load({ page: (pagination.page || 1) - 1 })}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={(pagination.page || 1) >= (pagination.pages || pagination.totalPages || 1)}
              onClick={() => load({ page: (pagination.page || 1) + 1 })}
            >
              Next
            </Button>
          </div>
        </div>
      </GlassCard>
      
      {/* Payment Modal */}
      {selectedApplication && (
        <PaymentModal
          application={selectedApplication}
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false)
            setSelectedApplication(null)
          }}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {/* Cancel Confirmation Dialog */}
      {showCancelConfirm && applicationToCancel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <GlassCard className="p-6 max-w-md mx-4 card-surface">
            <h3 className="text-lg font-bold font-brand text-var mb-4">Cancel Application</h3>
            <p className="text-var mb-6">
              Are you sure you want to cancel your {applicationToCancel.type} application?
              {applicationToCancel.event && (
                <span className="block mt-2 muted">Event: {applicationToCancel.event.name}</span>
              )}
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCancelConfirm(false)
                  setApplicationToCancel(null)
                }}
              >
                Keep Application
              </Button>
              <Button
                variant="primary"
                onClick={handleCancelConfirm}
                className="bg-red-500 hover:bg-red-600 border-red-500"
              >
                Cancel Application
              </Button>
            </div>
          </GlassCard>
        </div>
      )}

    </div>
  )
}

export default VendorApplications
