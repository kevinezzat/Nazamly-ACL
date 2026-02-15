import React, { useEffect, useMemo, useRef, useState } from 'react'

// A themed month picker popover to replace native <input type="month">
// Props:
// - value: string in YYYY-MM
// - onChange: (newValue: string | null) => void
// - className?: string
// - allowClear?: boolean (default true)
export default function MonthPicker({ value, onChange, className = '', allowClear = true }) {
  const [open, setOpen] = useState(false)
  const initial = useMemo(() => parseMonth(value), [value])
  const [year, setYear] = useState(initial.year)
  const popRef = useRef(null)
  const btnRef = useRef(null)

  useEffect(() => {
    function onDocClick(e) {
      if (!open) return
      const pop = popRef.current
      const btn = btnRef.current
      if (pop && !pop.contains(e.target) && btn && !btn.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  useEffect(() => {
    // keep displayed year in sync if external value changes year
    const { year: y } = parseMonth(value)
    setYear(y)
  }, [value])

  const monthLabel = useMemo(() => {
    if (!value) return 'Select month'
    const { year: y, month: m } = parseMonth(value)
    return `${MONTHS_LONG[m]} ${y}`
  }, [value])

  return (
    <div className={`monthpicker ${className}`.trim()}>
      <button
        ref={btnRef}
        type="button"
        className="monthpicker-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {monthLabel}
      </button>

      {open && (
        <div ref={popRef} className="mp-popover" role="dialog" aria-label="Choose month">
          <div className="mp-header">
            <button className="mp-nav" onClick={() => setYear((y) => y - 1)} aria-label="Previous year">❮</button>
            <div className="mp-year">{year}</div>
            <button className="mp-nav" onClick={() => setYear((y) => y + 1)} aria-label="Next year">❯</button>
          </div>
          <div className="mp-grid">
            {MONTHS_SHORT.map((label, idx) => (
              <button
                key={label}
                type="button"
                className={`mp-month ${isSameMonth(value, year, idx) ? 'selected' : ''}`}
                onClick={() => {
                  const newVal = `${year}-${String(idx + 1).padStart(2, '0')}`
                  onChange?.(newVal)
                  setOpen(false)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mp-footer">
            {allowClear && (
              <button
                className="mp-link"
                onClick={() => {
                  onChange?.(null)
                  setOpen(false)
                }}
              >
                Clear
              </button>
            )}
            <button
              className="mp-link"
              onClick={() => {
                const now = new Date()
                const val = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
                onChange?.(val)
                setOpen(false)
              }}
            >
              This month
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const MONTHS_LONG  = ['January','February','March','April','May','June','July','August','September','October','November','December']

function parseMonth(v) {
  const now = new Date()
  if (!v || typeof v !== 'string') {
    return { year: now.getFullYear(), month: now.getMonth() }
  }
  const [y, m] = v.split('-').map((x) => parseInt(x, 10))
  if (!y || !m) return { year: now.getFullYear(), month: now.getMonth() }
  return { year: y, month: Math.min(11, Math.max(0, m - 1)) }
}

function isSameMonth(v, y, mIdx) {
  if (!v) return false
  const [vy, vm] = v.split('-').map((x) => parseInt(x, 10))
  return vy === y && vm === mIdx + 1
}
