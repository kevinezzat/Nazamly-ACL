import { useEffect, useMemo, useState } from 'react';
import { getEvents } from '../services/eventsService';

/**
 * useEvents hook - fetches events with params and exposes loading/error/meta.
 */
export default function useEvents(rawParams = {}) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState(null);

  // Create a stable string key from params so re-renders with the same content don't re-fetch
  const key = useMemo(() => JSON.stringify(rawParams || {}), [rawParams]);
  // Parse back to an object only when the key changes
  const params = useMemo(() => JSON.parse(key), [key]);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    setLoading(true);
    setError(null);

    getEvents(params, { useCache: true, ttl: 30000, signal: controller.signal })
      .then(({ items, meta }) => {
        if (!mounted) return;
        setEvents(Array.isArray(items) ? items : []);
        setMeta(meta || null);
      })
      .catch((err) => {
        if (!mounted) return;
        // Ignore abort errors
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || err?.message === 'canceled') {
          return;
        }
        setError(err?.message || 'Failed to load events');
        setEvents([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [key, params]);

  const reload = () => getEvents(params, { useCache: false }).then(({ items, meta }) => {
    setEvents(Array.isArray(items) ? items : []);
    setMeta(meta || null);
  });

  return { events, loading, error, meta, reload };
}
