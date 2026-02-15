import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'theme'; // 'dark' | 'light'

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  // Fallback to prefers-color-scheme
  const prefersDark = typeof window !== 'undefined' &&
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const root = document.documentElement;
  const next = theme === 'light' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
}

export function setTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  applyTheme(next);
  // Broadcast so listeners (e.g., Logo) can update immediately
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  return next;
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || getInitialTheme();
  const next = current === 'light' ? 'dark' : 'light';
  return setTheme(next);
}

export default function useTheme() {
  const [theme, setThemeState] = useState(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.getAttribute('data-theme') || getInitialTheme();
  });

  useEffect(() => {
    const onChange = (e) => setThemeState(e.detail?.theme || (document.documentElement.getAttribute('data-theme') || 'dark'));
    window.addEventListener('themechange', onChange);
    return () => window.removeEventListener('themechange', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next = toggleTheme();
    setThemeState(next);
  }, []);

  return { theme, toggle };
}
