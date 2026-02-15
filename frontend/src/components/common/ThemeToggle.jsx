import { useMemo } from 'react';
import { FaMoon, FaSun } from 'react-icons/fa';
import useTheme, { toggleTheme } from '../../hooks/useTheme';

export default function ThemeToggle({ className = '', size = 18 }) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const Icon = useMemo(() => (isLight ? FaMoon : FaSun), [isLight]);
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className={`inline-flex items-center justify-center rounded-md border border-white/20 px-2.5 py-2 text-var hover:opacity-80 transition-colors ${className}`}
    >
      <Icon size={size} />
    </button>
  );
}
