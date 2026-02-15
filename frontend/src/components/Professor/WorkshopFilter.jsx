import React from 'react'

export default function WorkshopFilter({ value, onChange }) {
  return (
    <div className="flex items-center">
      <input
        type="search"
        aria-label="Search workshops"
        placeholder="Search by title..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-4 py-2 rounded-md text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 w-64"
      />
    </div>
  )
}
