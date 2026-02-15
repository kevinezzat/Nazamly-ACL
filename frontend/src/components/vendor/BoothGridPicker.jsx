import React from 'react'
import clsx from 'clsx'

/**
 * BoothGridPicker
 * Cinema-style grid selector for booths.
 * Props:
 * - layout: { rows, cols, blocked: string[] }
 * - occupancy: Record<boothCode, 'pending'|'approved'|'on-hold'>
 * - value: selected boothCode
 * - onChange: (code) => void
 * - disabled: boolean
 */
export default function BoothGridPicker({ layout, occupancy = {}, value, onChange, disabled = false, landmarks }) {
  const rows =  7
  const cols = 7
  const blocked = new Set(layout?.blocked || [])
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

  const isTaken = (code) => Boolean(occupancy[code])
  const statusOf = (code) => occupancy[code] || 'available'

  const handleClick = (code) => {
    if (disabled) return
    if (blocked.has(code) || isTaken(code)) return
    onChange?.(code)
  }

  // --- Landmark & layout transformation logic ---
  // We create a hollow-square layout: only perimeter cells are selectable booths.
  // Middle area becomes seating (no booths). Upper center becomes screen/green area.
  // Default landmarks tuned for a hollow-square cinema layout.
  // We place the big screen at the very top spanning columns 2..6 and rows 1..2.
  // Corner stalls remain in the four corners.
  const DEFAULT_LANDMARKS = React.useMemo(() => [
    // Screen spans A2..A6 (visible top row is internal row 2)
    { id: 'big-screen-area', label: 'Big Screen 🎬', row: 2, col: 2, rowSpan: 1, colSpan: 5, kind: 'area-green' },
    // Stalls at A1 and A7
    { id: 'friends', label: 'Friends', row: 2, col: 1, kind: 'stall' },
    { id: 'pronto', label: 'Pronto', row: 2, col: cols, kind: 'stall' },
    // Bottom row F: Salad at F1, L'Aroma at F7
    { id: 'saladpasta', label: 'Salad', row: rows, col: 1, kind: 'stall' },
    { id: 'laroma', label: "L'Aroma", row: rows, col: cols, kind: 'stall' },
  ], [rows, cols])
  const lm = (landmarks && Array.isArray(landmarks) ? landmarks : DEFAULT_LANDMARKS)

  // Only perimeter cells are booths, but we intentionally exclude the very top row (r1 === 1)
  // to remove the row directly behind the big screen.
  const isPerimeterCell = (r1, c1) => (r1 !== 1) && (r1 === rows || c1 === 1 || c1 === cols)
  const cellInArea = (r1, c1) => {
    for (const l of lm) {
      if ((l.kind || '').startsWith('area')) {
        const rEnd = l.row + (l.rowSpan || 1) - 1
        const cEnd = l.col + (l.colSpan || 1) - 1
        if (r1 >= l.row && r1 <= rEnd && c1 >= l.col && c1 <= cEnd) return l.kind
      }
    }
    return null
  }
  const cellIsStall = (r1, c1) => lm.some(l => (l.kind || 'stall') === 'stall' && l.row === r1 && l.col === c1)

  // Convert landmark row/col to percentage based on grid (excluding header labels column)
  const landmarkStyle = (l) => {
    // Account for the 40px label column + 8px gap spacing
    const labelWidth = 40 + 8
    const containerPadding = 16 // 4 * 4px (p-4)
    const cellGap = 8
    const cellHeight = 40 // px; shortened cells to make the modal shorter
    
    // Calculate cell dimensions
    const gridWidth = `calc(100% - ${labelWidth + containerPadding * 2}px)`
    const cellW = `calc((${gridWidth} - ${(cols - 1) * cellGap}px) / ${cols})`
    const cellH = cellHeight + 8 // h-10 + mb-2 (gap)
    
    const topOffset = 20  + containerPadding // header height + gap + padding
    const leftOffset = labelWidth + containerPadding
    
    // We skip rendering the very first internal row (r===0), so rendered rows start
    // one index lower. Compensate by subtracting 1 from the landmark row when
    // computing top so landmarks line up with the visible rows. Add a small
    // vertical nudge so the overlay aligns visually with cell borders.
    const top = topOffset + (l.row - 2) * cellH + 4
    const left = `calc(${leftOffset}px + (${cellW} + ${cellGap}px) * ${l.col - 1})`
    const height = (l.rowSpan || 1) * cellH - cellGap
    const width = `calc((${cellW} + ${cellGap}px) * ${l.colSpan || 1} - ${cellGap}px)`
    
    return { top: `${top}px`, left, height: `${height}px`, width }
  }

  return (
    <div className="space-y-4 w-full flex flex-col items-center">
      {/* Widened container (modal content area) and kept overflow hidden */}
      <div
        className="relative w-full max-w-4xl rounded-lg p-4 overflow-hidden"
        style={{ border: '1px solid var(--border)', backgroundColor: 'var(--brand-panel-bg)' }}
      >
        {/* Column headers */}
        <div className="grid mb-2" style={{ gridTemplateColumns: `40px repeat(${cols}, minmax(0, 1fr))`, gap: 8 }}>
          <div className="w-10" />
          {Array.from({ length: cols }, (_, c) => (
            <div key={`h${c + 1}`} className="text-center text-xs font-medium font-brand text-var select-none">
              {c + 1}
            </div>
          ))}
        </div>

        {Array.from({ length: rows }, (_, r) => {
          // Skip the very top row (index 0) to remove the row behind the big screen
          if (r === 0) return null
          
          return (
            <div key={`row-${r}`} className="grid mb-2" style={{ gridTemplateColumns: `40px repeat(${cols}, minmax(0, 1fr))`, gap: 8 }}>
              {/** Relabel visible rows so the first rendered becomes 'A' */}
              <div className="w-10 flex items-center justify-center text-xs font-medium font-brand text-var select-none">{letters[r-1]}</div>
              {Array.from({ length: cols }, (_, c) => {
              const code = `${letters[r-1]}${c + 1}`
              const taken = isTaken(code)
              const blockedCell = blocked.has(code)
              const selected = value === code
              const status = statusOf(code)
              const r1 = r + 1
              const c1 = c + 1
              const areaKind = cellInArea(r1, c1)
              const stallHere = cellIsStall(r1, c1)
              const perimeter = isPerimeterCell(r1, c1)

              // Replace cells that are landmarks or inside seating/screen areas.
              // For screen areas we render an empty placeholder (no green box)
              // because the large screen overlay is rendered absolutely and will
              // visually occupy those cells. Rendering a small green box inside
              // each cell caused the duplicated, shifted green boxes the UI showed.
              if (areaKind) {
                return <div key={code} className={clsx('h-10 rounded')} />
              }
              if (stallHere || !perimeter) {
                return <div key={code} className="h-10 rounded" />
              }

              const base = 'text-xs h-10 flex items-center justify-center rounded border-2 transition-colors select-none font-semibold'

              // High-contrast styles for blocked cells using theme tokens
              if (blockedCell) {
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => handleClick(code)}
                    className={clsx(base, 'cursor-not-allowed')}
                    title={code}
                    disabled
                    style={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border)', color: 'var(--muted)' }}
                  >
                    {code}
                  </button>
                )
              }

              if (taken) {
                // Preserve colored states for approvals/pending/on-hold for recognizability
                const takenClass = status === 'approved' ? 'bg-red-600/80 border-red-500 text-white' : status === 'pending' ? 'bg-yellow-600/70 border-yellow-500 text-white' : status === 'on-hold' ? 'bg-orange-600/70 border-orange-500 text-white' : 'bg-gray-700/60 border-gray-600 text-white'
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => handleClick(code)}
                    className={clsx(base, 'cursor-not-allowed', takenClass)}
                    title={`${code} (${status})`}
                    disabled
                  >
                    {code}
                  </button>
                )
              }

              if (selected) {
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => handleClick(code)}
                    className={clsx(base, 'bg-blue-600/80 border-blue-500 text-white cursor-pointer')}
                    title={code}
                  >
                    {code}
                  </button>
                )
              }

              // Available booth default
              return (
                <button
                  type="button"
                  key={code}
                  onClick={() => handleClick(code)}
                  className={clsx(base, 'cursor-pointer')}
                  title={code}
                  style={{ backgroundColor: 'rgba(16,185,129,0.6)', borderColor: 'rgba(4,120,87,0.7)', color: 'white' }}
                >
                  {code}
                </button>
              )
            })}
            </div>
          )
        })}

        {/* Landmarks overlay */}
        <div className="pointer-events-none absolute inset-0">
          {lm.map(l => (
            <div
              key={l.id}
              className={clsx(
                'absolute flex items-center justify-center text-xs md:text-sm font-semibold tracking-wide rounded border-2',
                l.kind === 'area-green' && 'bg-green-600/30 border-green-400/40',
                l.kind === 'area-seating' && 'bg-transparent',
                (l.kind || 'stall') === 'stall' && 'bg-amber-500/20 border-amber-400/30'
              )}
              style={{ ...landmarkStyle(l), padding: '4px 8px' }}
            >
              <span className="text-white">{l.label}</span>
            </div>
          ))}
          {/* Seating hollow visual (dotted walkways) */}
          {(() => {
            const seat = lm.find(l => l.id === 'seating-area')
            if (!seat) return null
            const style = landmarkStyle(seat)
            return (
              <div
                className="absolute"
                style={{
                  ...style,
                  backgroundImage: 'repeating-linear-gradient(0deg, rgba(244,63,94,0.35) 0 2px, transparent 2px 20px), repeating-linear-gradient(90deg, rgba(244,63,94,0.35) 0 2px, transparent 2px 20px)'
                }}
              />
            )
          })()}
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm muted">
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-emerald-600/70 border border-emerald-500"></span> Available</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-blue-600/70 border border-blue-500"></span> Selected</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-yellow-600/70 border border-yellow-500"></span> Pending</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-orange-600/70 border border-orange-500"></span> On-hold</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-red-600/80 border border-red-500"></span> Approved</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-gray-600 border border-gray-500"></span> Blocked</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-green-600/50 border border-green-500"></span> Screen Area</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block w-4 h-4 rounded-md bg-amber-500/40 border border-amber-400"></span> Stalls</span>
      </div>
    </div>
  )
}
