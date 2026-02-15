import React from 'react'

const Pagination = ({ pagination, page, goPage }) => {
  if (!pagination) return null
  const pages = pagination.pages || 1
  const dots = Array.from({ length: pages }, (_, i) => i + 1)

  return (
    <div className="pagination-dots mt-6">
      <div className="dots">
        {dots.map((p) => (
          <button
            key={p}
            aria-label={`Go to page ${p}`}
            onClick={() => goPage(p)}
            className={`dot ${p === page ? 'active' : ''}`}
          />
        ))}
      </div>
    </div>
  )
}

export default Pagination
