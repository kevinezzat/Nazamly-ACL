import React, { useEffect, useState } from 'react'
import HeroSection from '../../components/landing/HeroSection'
import useTheme from '../../hooks/useTheme'
import { getLoyaltyPartners } from '../../services/loyaltyService'
import defaultImg from '../../assets/landing.png'

const PartnerCard = ({ item }) => {
  const vendor = item.vendor || {}
  const company = vendor.CompanyName || `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'Vendor'
  const [hovered, setHovered] = React.useState(false)

  const baseStyle = {
    boxSizing: 'border-box',
    width: 300,
    borderRadius: 6,
    border: '1px solid #8B5CF6'
  }

  return (
    <article
      style={{ boxSizing: 'border-box', width: 300 }}
      className={`group relative flex flex-col overflow-hidden card-surface transition-all duration-200 ease-out ${hovered ? 'cursor-pointer' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{ ...baseStyle, ...(hovered ? { border: '2px solid #4F4CEE', filter: 'drop-shadow(6px 8px 0px rgba(0,34,186,0.12))' } : {}) }} className="flex flex-col">
        <div className="relative w-full h-[160px] overflow-hidden">
          <img src={item.imageUrl || item.image || defaultImg} alt={company} className="w-full h-full object-cover" />
        </div>

        <div className="p-4 flex-1">
          <div className="font-semibold text-lg mb-1 card-text">{company}</div>
          <div className="text-sm muted mb-2">Discount: <span className="font-medium card-text">{item.discountRate}%</span></div>
          {item.promoCode && <div className="text-sm muted mb-2">Promo code: <span className="font-medium card-text">{item.promoCode}</span></div>}
          {item.terms && <div className="text-xs muted line-clamp-3">{item.terms}</div>}
        </div>
      </div>
    </article>
  )
}

const PartnersPage = () => {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 })
  const [error, setError] = useState(null)

  const load = async (p = 1) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getLoyaltyPartners({ page: p, limit: 20 })
      if (res?.success) {
        setItems(res.items || [])
        setPagination(res.pagination || { page: p, limit: 20, total: res.items?.length || 0 })
        setPage(p)
      } else {
        setItems([])
        setError(res?.message || 'Failed to load')
      }
    } catch (err) {
      setError(err?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1) }, [])

  const { theme } = useTheme()

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <HeroSection compact />
      <div className={`${theme === 'light' ? 'bg-white text-slate-900' : 'bg-transparent dark:bg-slate-900 text-white'} w-full pb-24`}>
        <main className={`${theme === 'light' ? 'force-light' : ''} max-w-6xl mx-auto px-4 py-8`}> 
        <h2 className="text-2xl font-bold text-slate-900 mb-6 font-brand">GUC Loyalty Partners</h2>
        {loading && <div className="text-sm text-slate-600 mb-4">Loading partners...</div>}
        {error && <div className="text-sm text-red-400 mb-4">{error}</div>}
        <section>
          {items && items.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {items.map((it) => (
                <div key={it._id || it.vendor?._id} className="flex justify-center">
                  <div style={{ width: 300 }}><PartnerCard item={it} /></div>
                </div>
              ))}
            </div>
          ) : (
            !loading && <div className="text-sm text-slate-600">No partners available.</div>
          )}
        </section>
        </main>
      </div>
    </div>
  )
}

export default PartnersPage
