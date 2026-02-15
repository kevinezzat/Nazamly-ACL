import { motion } from 'framer-motion'
import { GlassCard } from '../ui'

const FilterCards = ({ 
  users, 
  activeFilter, 
  onFilterClick, 
  labels = {},
  visibleCards = ['all', 'new', 'staff', 'ta', 'professor'], // Allow customization of which cards to show
  counts // optional override: { total, new, staff, ta, professor }
}) => {
  // Calculate counts
  const totalUsers = counts?.total ?? users.length
  
  // Calculate new users (created in last 30 days)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const newUsers = counts?.new ?? users.filter(user => {
    const createdAt = new Date(user.createdAt)
    return createdAt >= thirtyDaysAgo
  }).length

  // Calculate role-specific counts
  const staffCount = counts?.staff ?? users.filter(user => user.role === 'staff').length
  const taCount = counts?.ta ?? users.filter(user => user.role === 'ta').length
  const professorCount = counts?.professor ?? users.filter(user => user.role === 'professor').length

  // Define all possible cards
  const allCards = [
    {
      id: 'all',
      title: labels.first || 'Total Users',
      count: totalUsers,
      color: 'from-blue-400 to-purple-600',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20'
    },
    {
      id: 'new',
      title: labels.second || 'New Users',
      count: newUsers,
      color: 'from-green-400 to-emerald-600',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20'
    },
    {
      id: 'staff',
      title: labels.third || 'Staff',
      count: staffCount,
      color: 'from-orange-400 to-red-600',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20'
    },
    {
      id: 'ta',
      title: labels.fourth || 'TAs',
      count: taCount,
      color: 'from-purple-400 to-pink-600',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/20'
    },
    {
      id: 'professor',
      title: labels.fifth || 'Professors',
      count: professorCount,
      color: 'from-indigo-400 to-blue-600',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20'
    }
  ]

  // Filter cards based on visibleCards prop and exclude cards with empty labels
  const cards = allCards.filter(card => 
    visibleCards.includes(card.id) && 
    card.title && 
    card.title.trim() !== '' && 
    card.title !== 'Hidden'
  )

  // Dynamic grid classes based on number of cards
  const getGridClass = (cardCount) => {
    if (cardCount <= 2) return 'grid-cols-1 md:grid-cols-2'
    if (cardCount === 3) return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
    if (cardCount === 4) return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-5'
  }

  return (
    <div className={`grid ${getGridClass(cards.length)} gap-4 mb-6`}>
      {cards.map((card, index) => (
        <motion.div
          key={card.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <GlassCard 
            className={`p-4 cursor-pointer transition-all duration-200 hover:scale-105 ${
              activeFilter === card.id 
                ? `${card.bgColor} ${card.borderColor} border-2` 
                : 'hover:brightness-110'
            }`}
            onClick={() => onFilterClick(card.id)}
          >
            <div className="text-center">
              <div className={`text-2xl font-bold bg-gradient-to-r ${card.color} bg-clip-text text-transparent`}>
                {card.count}
              </div>
              <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                {card.title}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  )
}

export default FilterCards
