import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon } from '@heroicons/react/20/solid'
import { getRatings, getComments, deleteCommentAdmin } from '../../services/registrationsService'
import useAuth from '../../hooks/useAuth'

const CommentsModal = ({ open = false, onClose = () => {}, eventId = null }) => {
  const [tab, setTab] = useState('ratings')
  const [ratings, setRatings] = useState([])
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const limit = 20
  const { user } = useAuth()
  const isAdmin = user?.role === 'Admin'

  useEffect(() => {
    if (!open) return
    setTab('ratings')
    setRatings([])
    setComments([])
    setPage(1)
    setError(null)
  }, [open])

  useEffect(() => {
    if (!open) return
    setLoading(true)
    setError(null)
    const fetcher = async () => {
      try {
        if (tab === 'ratings') {
          const res = await getRatings(eventId, { page, limit })
          if (res && res.success) {
            setRatings((prev) => (page === 1 ? res.items : [...prev, ...res.items]))
          } else {
            setError(res?.message || 'Failed to load ratings')
          }
        } else {
          const res = await getComments(eventId, { page, limit })
          if (res && res.success) {
            setComments((prev) => (page === 1 ? res.items : [...prev, ...res.items]))
          } else {
            setError(res?.message || 'Failed to load comments')
          }
        }
      } catch (err) {
        setError(err?.message || 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    fetcher()
  }, [open, tab, page, eventId])

  if (!open) return null

  const modal = (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ zIndex: 200000 }}>
      <div className="absolute inset-0 bg-black/50 dark:bg-black/70" onClick={onClose} />
      <div
        className="relative bg-white dark:bg-slate-900 rounded-lg shadow-xl w-full max-w-3xl mx-4 p-4 z-10 max-h-[85vh] overflow-y-auto"
        style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        data-force-light
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 px-2 py-1 rounded text-slate-700 dark:text-slate-100"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <XMarkIcon className="w-4 h-4" />
        </button>

        <h3 className="text-lg font-semibold mb-2" style={{ color: '#0f172a' }}>Ratings & Comments</h3>
        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => { setTab('ratings'); setPage(1) }}
            className="px-3 py-1 rounded"
            style={tab === 'ratings' ? { backgroundColor: '#4f46e5', color: '#ffffff' } : { backgroundColor: '#f1f5f9', color: '#0f172a' }}
          >
            Ratings
          </button>
          <button
            type="button"
            onClick={() => { setTab('comments'); setPage(1) }}
            className="px-3 py-1 rounded"
            style={tab === 'comments' ? { backgroundColor: '#4f46e5', color: '#ffffff' } : { backgroundColor: '#f1f5f9', color: '#0f172a' }}
          >
            Comments
          </button>
        </div>

        {loading && <div className="text-sm text-slate-500 dark:text-slate-300">Loading...</div>}
        {error && <div className="text-sm text-red-500 dark:text-red-400">{error}</div>}

        {tab === 'ratings' && (
          <div>
            {ratings.length === 0 && !loading && <div className="text-sm text-slate-500 dark:text-slate-300">No ratings yet.</div>}
            <ul className="space-y-3">
              {ratings.map((r) => (
                <li
                  key={r._id || `${r.user?._id || r.user?.id || Math.random()}` }
                  className="border rounded p-3"
                  style={{ backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#e6edf3' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="font-medium">{r.user ? `${r.user.firstName || ''} ${r.user.lastName || ''}`.trim() : (r.authorName || 'Anonymous')}</div>
                      <div className="text-sm text-slate-500">{r.user?.role || r.role || ''}</div>
                    </div>
                    <div className="text-sm text-slate-600">{r.rating} / 5</div>
                  </div>
                  {r.review && <div className="mt-2 text-sm text-slate-700">{r.review}</div>}
                  <div className="text-xs text-slate-400 mt-2">{new Date(r.createdAt || r.ratedAt || r.created_at || Date.now()).toLocaleString()}</div>
                </li>
              ))}
            </ul>
            {ratings.length > 0 && (
              <div className="mt-4 flex justify-center">
                <button type="button" onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded" style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>Load more</button>
              </div>
            )}
          </div>
        )}

        {tab === 'comments' && (
          <div>
            {comments.length === 0 && !loading && <div className="text-sm text-slate-500 dark:text-slate-300">No comments yet.</div>}
            <ul className="space-y-3">
              {comments.map((c) => (
                <li
                  key={c._id || `${c.user?._id || c.user?.id || Math.random()}` }
                  className="border rounded p-3"
                  style={{ backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#e6edf3' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="font-medium">{c.user ? `${c.user.firstName || ''} ${c.user.lastName || ''}`.trim() : (c.authorName || 'Anonymous')}</div>
                      <div className="text-sm text-slate-500">{c.user?.role || c.role || ''}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-slate-400">{new Date(c.createdAt || c.created_at || Date.now()).toLocaleString()}</div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!c._id) return
                            if (!window.confirm('Delete this comment? The author will be notified.')) return
                            const res = await deleteCommentAdmin(c._id)
                            if (res && res.success) {
                              setComments((prev) => prev.filter((x) => (x._id || x.id) !== (c._id || c.id)))
                            } else {
                              alert(res?.message || 'Failed to delete comment')
                            }
                          }}
                          className="px-2 py-1 text-xs rounded"
                          style={{ backgroundColor: '#ef4444', color: '#ffffff' }}
                          title="Delete comment (Admin)"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-slate-700">{c.comment}</div>
                </li>
              ))}
            </ul>
            {comments.length > 0 && (
              <div className="mt-4 flex justify-center">
                <button type="button" onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded" style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>Load more</button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )

  return createPortal(modal, document.body)
}

export default CommentsModal
