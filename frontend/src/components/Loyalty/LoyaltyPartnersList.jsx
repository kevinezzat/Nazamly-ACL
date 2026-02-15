import React, { useEffect, useState } from 'react'
import { getLoyaltyPartners } from '../../services/loyaltyService'

const PartnerCard = ({ item }) => {
  const vendor = item.vendor || {}
  const company = vendor.CompanyName || `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'Vendor'
  return (
    <div className="bg-white rounded p-4 text-slate-900 shadow">
      <div className="font-semibold text-lg mb-1">{company}</div>
      <div className="text-sm text-slate-700 mb-2">Discount: <span className="font-medium">{item.discountRate}%</span></div>
      {item.promoCode && <div className="text-sm text-slate-700 mb-2">Promo code: <span className="font-medium">{item.promoCode}</span></div>}
      {item.terms && <div className="text-xs text-slate-600">{item.terms}</div>}
    </div>
  )
}

const LoyaltyPartnersList = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getLoyaltyPartners({ page: 1, limit: 20 })
      if (res?.success) {
        setItems(res.items || [])
      } else {
        setItems([])
        setError(res?.message || 'Failed to load partners')
      }
    } catch (err) {
      setError(err?.message || 'Failed to load partners')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold" style={{ color: 'var(--text-main)' }}>Loyalty Partners</h2>
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{loading ? 'Loading...' : `${items.length} partners`}</span>
      </div>
      {error && <div className="text-sm text-red-400 mb-4">{error}</div>}
      {items && items.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {items.map((it) => (
            <div key={it._id || it.vendor?._id} className="flex justify-center">
              <div style={{ width: 300 }}><PartnerCard item={it} /></div>
            </div>
          ))}
        </div>
      ) : (
        !loading && <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No partners available.</div>
      )}
    </section>
  )
}

export default LoyaltyPartnersList
