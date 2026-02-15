import React from 'react'

const DotsPagination = ({ pagination, page, goPage }) => {
  if (!pagination) return null
  const pages = pagination.pages || 1

  return (
    <div className="flex items-center justify-center gap-4 mt-6">
      <button
        onClick={() => goPage(Math.max(1, page - 1))}
        disabled={!pagination.hasPrevPage}
        className="p-2 rounded bg-white/5 disabled:opacity-40"
        aria-label="Previous page"
      >
        ◀
      </button>

      <div className="flex items-center gap-2">
        {Array.from({ length: pages }).map((_, i) => {
          const idx = i + 1
          const active = idx === page
          return (
            <button
              key={idx}
              onClick={() => goPage(idx)}
              aria-label={`Go to page ${idx}`}
              className={`h-1.5 ${active ? 'w-8 bg-white rounded-full' : 'w-2 bg-white/30 rounded-full'} transition-all`}
            />
          )
        })}
      </div>

      <button
        onClick={() => goPage(Math.min(pages, page + 1))}
        disabled={!pagination.hasNextPage}
        className="p-2 rounded bg-white/5 disabled:opacity-40"
        aria-label="Next page"
      >
        ▶
      </button>
    </div>
  )
}

export default DotsPagination
