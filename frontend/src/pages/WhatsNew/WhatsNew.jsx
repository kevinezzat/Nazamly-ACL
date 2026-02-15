import React, { useEffect, useState } from 'react'
import HeroSection from '../../components/landing/HeroSection'
import useTheme from '../../hooks/useTheme'
import { getLoyaltyPartners } from '../../services/loyaltyService'
import useAuth from '../../hooks/useAuth'

const updates = [
  // favorites entry removed per request
  {
    id: 'loyalty-partners',
    title: 'Loyalty Partners list',
    desc: 'Added a Loyalty Partners page showing partner vendors, discount rates, promo code, and terms.',
    links: [{ label: 'Loyalty partners', to: '/loyalty/partners' }]
  }
]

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

const WhatsNew = () => {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const loadPartners = async () => {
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

  // Only load partners for non-vendor users
  useEffect(() => {
    if (user?.role !== 'Vendor') loadPartners()
  }, [user])

  const { theme } = useTheme()

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f1724] text-slate-900 dark:text-white">
      <HeroSection compact />
      <div className={`${theme === 'light' ? 'bg-white text-slate-900' : 'bg-transparent dark:bg-[#0f1724] text-white'} w-full pb-24`}>
        <main className={`${theme === 'light' ? 'force-light' : ''} max-w-6xl mx-auto px-4 py-8`}>
        <h1 className="text-3xl font-bold mb-4">Loyalty Vendors</h1>
        <p className="text-sm text-slate-700 dark:text-white/70 mb-6">Recent loyalty vendor features and partner updates.</p>

        <div className="space-y-4">
          {updates.map(u => (
            <div
              key={u.id}
              className={`${theme === 'light' ? 'bg-white/95 text-slate-900 border border-gray-100 shadow-sm' : 'bg-white/5 text-white'} p-4 rounded`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{u.title}</h2>
                <span className={`${theme === 'light' ? 'text-xs text-slate-500' : 'text-xs text-white/60'}`}>Recently</span>
              </div>
              <p className={`${theme === 'light' ? 'mt-2 text-sm text-slate-700' : 'mt-2 text-sm text-white/80'}`}>{u.desc}</p>
            </div>
          ))}
        </div>

        {/* Loyalty partners visible only to non-vendor users */}
        {user?.role !== 'Vendor' && (
          <section className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Loyalty Partners</h2>
            <span className="text-sm text-white/60">{loading ? 'Loading...' : `${items.length} partners`}</span>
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
            !loading && <div className="text-sm text-white/60">No partners available.</div>
          )}
          </section>
        )}
        </main>
      </div>
    </div>
  )
}

export default WhatsNew
