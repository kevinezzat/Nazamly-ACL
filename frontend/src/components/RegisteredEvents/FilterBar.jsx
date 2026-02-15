import React from 'react'

const FilterBar = ({ when, setWhen }) => {
  return (
    <div className="flex items-center justify-end gap-3">
      <button
        onClick={() => setWhen('all')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition ${
          when === 'all' ? 'bg-primary text-white' : 'bg-input-surface text-muted'
        }`}
      >
        All
      </button>

      <button
        onClick={() => setWhen('upcoming')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition ${
          when === 'upcoming' ? 'bg-primary text-white' : 'bg-input-surface text-muted'
        }`}
      >
        Upcoming
      </button>

      <button
        onClick={() => setWhen('past')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition ${
          when === 'past' ? 'bg-primary text-white' : 'bg-input-surface text-muted'
        }`}
      >
        Past
      </button>
    </div>
  )
}

export default FilterBar