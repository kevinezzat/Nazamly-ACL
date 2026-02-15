import React, { useState, useEffect } from 'react'
import { createRegistration, createStripeIntent, finalizeStripeRegistration } from '../../services/registrationsService'
import { getWalletBalance } from '../../services/walletService'
import { calculatePointsEarned } from '../../utils/rewardPointsUtils'
import useAuth from '../../hooks/useAuth'
import toast from 'react-hot-toast'
import { FaCreditCard, FaWallet } from 'react-icons/fa'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js'

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder')

export default function RegisterEventModal(props) {
  if (!props.open) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={props.onClose}>
      <div className="w-full max-w-md bg-[#0D1024]/95 border border-white/10 rounded-xl p-6 text-white" onClick={e => e.stopPropagation()}>
        <Elements stripe={stripePromise}>
          <RegistrationForm {...props} />
        </Elements>
      </div>
    </div>
  )
}

function RegistrationForm({ event, onClose, onRegistered }) {
  const { user } = useAuth()
  const stripe = useStripe()
  const elements = useElements()
  
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', universityId: '' })
  const [paymentMethod, setPaymentMethod] = useState('Card')
  const [walletBalance, setWalletBalance] = useState(0)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setError(null)
    setSubmitting(false)
    setPaymentMethod('Card')
    setForm(f => ({
      firstName: user?.firstName || f.firstName,
      lastName: user?.lastName || f.lastName,
      email: user?.email || f.email,
      universityId: user?.universityId || f.universityId,
    }))

    if (event?.price > 0) {
      setLoadingBalance(true)
      getWalletBalance()
        .then(res => {
          if (res.success) setWalletBalance(res.balance)
        })
        .catch(() => {
          // Silent fail for balance check, user can still try card
        })
        .finally(() => setLoadingBalance(false))
    }
  }, [user, event])

  const disabled = submitting

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const validate = () => {
    if (!form.firstName?.trim()) return 'First name required'
    if (!form.lastName?.trim()) return 'Last name required'
    if (!form.email?.trim()) return 'Email required'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return 'Invalid email'
    if (!form.universityId?.trim()) return 'University ID required'
    return null
  }

  const submit = async (e) => {
    e?.preventDefault()
    const vErr = validate()
    if (vErr) { setError(vErr); return }
    
    setSubmitting(true)
    setError(null)
    const id = event?._id || event?.id

    try {
      // Handle Card Payment
      if (event?.price > 0 && paymentMethod === 'Card') {
        if (!stripe || !elements) {
          throw new Error('Stripe not initialized')
        }

        // 1. Create Payment Intent
        const intentRes = await createStripeIntent(id)
        if (!intentRes.success) throw new Error(intentRes.message)

        // 2. Confirm Card Payment
        const cardElement = elements.getElement(CardElement)
        const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(intentRes.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: `${form.firstName} ${form.lastName}`,
              email: form.email
            }
          }
        })

        if (stripeError) throw new Error(stripeError.message)

        // 3. Finalize Registration
        const finalizeRes = await finalizeStripeRegistration(paymentIntent.id)
        if (!finalizeRes.success) throw new Error(finalizeRes.message)

        // Different message for trips/workshops vs other events
        if (event?.type === 'Trip' || event?.type === 'Workshop') {
          const points = calculatePointsEarned(event.price)
          const eventType = event?.type === 'Trip' ? 'trip' : 'workshop'
          toast.success(`Registered successfully! You've earned ${points} reward points for this ${eventType}!`, {
            duration: 6000,
          })
        } else {
          toast.success('Registered successfully! Points will be awarded when cancellation deadline passes (14 days before event).', {
            duration: 6000,
          })
        }
        
        onRegistered && onRegistered(finalizeRes.registration)
        onClose && onClose()
        return
      }

      // Handle Wallet or Free Registration
      const payload = { ...form, paymentMethod: event?.price > 0 ? paymentMethod : undefined }
      const res = await createRegistration(id, payload)
      
      if (res.success) {
        if (event?.price > 0) {
          // Different message for trips/workshops vs other events
          if (event?.type === 'Trip' || event?.type === 'Workshop') {
            const points = calculatePointsEarned(event.price)
            const eventType = event?.type === 'Trip' ? 'trip' : 'workshop'
            toast.success(`Registered successfully! You've earned ${points} reward points for this ${eventType}!`, {
              duration: 6000,
            })
          } else {
            toast.success('Registered successfully! Points will be awarded when cancellation deadline passes (14 days before event).', {
              duration: 6000,
            })
          }
        } else {
          toast.success('Registered successfully')
        }
        
        onRegistered && onRegistered(res.registration)
        onClose && onClose()
      } else if (res.notReady) {
        setError('Registration API not ready or auth required')
      } else if (res.conflict) {
        setError('You are already registered for this event')
      } else {
        setError(res.message || 'Registration failed')
      }
    } catch (err) {
      setError(err?.message || 'Registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <h3 className="text-xl font-semibold mb-1">Register for {event?.name || event?.title}</h3>
      <p className="text-white/60 text-sm mb-4">Fill in your details to reserve a spot.</p>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs uppercase tracking-wide text-white/60 mb-1">First Name</label>
            <input value={form.firstName} onChange={e=>update('firstName', e.target.value)} disabled={disabled} className="w-full px-3 py-2 rounded bg-white/10 focus:bg-white/15 outline-none text-sm" placeholder="First name" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wide text-white/60 mb-1">Last Name</label>
            <input value={form.lastName} onChange={e=>update('lastName', e.target.value)} disabled={disabled} className="w-full px-3 py-2 rounded bg-white/10 focus:bg-white/15 outline-none text-sm" placeholder="Last name" />
          </div>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wide text-white/60 mb-1">Email</label>
          <input type="email" value={form.email} onChange={e=>update('email', e.target.value)} disabled={disabled} className="w-full px-3 py-2 rounded bg-white/10 focus:bg-white/15 outline-none text-sm" placeholder="you@example.com" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wide text-white/60 mb-1">University ID</label>
          <input value={form.universityId} onChange={e=>update('universityId', e.target.value)} disabled={disabled} className="w-full px-3 py-2 rounded bg-white/10 focus:bg-white/15 outline-none text-sm" placeholder="e.g. 12345" />
        </div>

        {/* Payment Method Selection - Only if event is paid */}
        {event?.price > 0 && (
          <div className="space-y-3 pt-2 border-t border-white/10">
            <label className="block text-xs uppercase tracking-wide text-white/60">Payment Method</label>
            <div className="grid grid-cols-2 gap-3">
              {/* Card Option */}
              <div 
                onClick={() => !disabled && setPaymentMethod('Card')}
                className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center gap-2 transition-all ${
                  paymentMethod === 'Card' 
                    ? 'bg-indigo-600/20 border-indigo-500 text-white' 
                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <FaCreditCard className="text-xl" />
                <span className="text-sm font-medium">Credit Card</span>
              </div>

              {/* Wallet Option */}
              <div 
                onClick={() => {
                  if (!disabled && walletBalance >= event.price) setPaymentMethod('Wallet')
                }}
                className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center gap-2 transition-all ${
                  paymentMethod === 'Wallet' 
                    ? 'bg-indigo-600/20 border-indigo-500 text-white' 
                    : 'bg-white/5 border-white/10 text-white/60'
                } ${walletBalance < event.price || disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/10'}`}
              >
                <FaWallet className="text-xl" />
                <div className="text-center">
                  <span className="block text-sm font-medium">Wallet</span>
                  <span className="block text-xs text-white/40">
                    Balance: {loadingBalance ? '...' : `${walletBalance} EGP`}
                  </span>
                </div>
              </div>
            </div>
            {paymentMethod === 'Wallet' && walletBalance < event.price && (
              <p className="text-xs text-red-400 text-center">Insufficient wallet balance</p>
            )}

            {/* Stripe Card Element */}
            {paymentMethod === 'Card' && (
              <div className="mt-3 p-3 bg-white rounded-lg">
                <CardElement options={{
                  style: {
                    base: {
                      fontSize: '16px',
                      color: '#424770',
                      '::placeholder': {
                        color: '#aab7c4',
                      },
                    },
                    invalid: {
                      color: '#9e2146',
                    },
                  },
                }} />
              </div>
            )}
          </div>
        )}

        {error && <div className="text-xs text-red-400 -mt-2">{error}</div>}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={disabled} className="px-4 py-2 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40">Cancel</button>
          <button type="submit" disabled={disabled} className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 min-w-[140px] text-sm font-medium">{submitting ? 'Processing...' : 'Submit Registration'}</button>
        </div>
      </form>
    </>
  )
}
