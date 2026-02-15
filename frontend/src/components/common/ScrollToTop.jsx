import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Scroll to window top whenever the route changes
export default function ScrollToTop({ behavior = 'auto' }) {
  const { pathname, search } = useLocation()
  const navType = useNavigationType() // 'POP' | 'PUSH' | 'REPLACE'

  useLayoutEffect(() => {
    // Always reset scroll on navigation; if you want to preserve scroll on back/forward, gate on navType !== 'POP'
    const b = behavior === 'smooth' ? 'smooth' : 'auto'
    try {
      window.scrollTo({ top: 0, left: 0, behavior: b })
    } catch {
      // Fallbacks for older browsers / environments
  try { document.documentElement.scrollTop = 0 } catch { /* noop */ }
  try { document.body.scrollTop = 0 } catch { /* noop */ }
    }

    // In case the app uses a scrollable main container, reset it too
    try {
      const mainEl = document.querySelector('main')
      if (mainEl && typeof mainEl.scrollTop === 'number') {
        mainEl.scrollTop = 0
      }
    } catch { /* noop */ }
  }, [pathname, search, navType, behavior])

  return null
}
