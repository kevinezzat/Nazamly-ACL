// Utility for merging Tailwind classes
import clsx from 'clsx';

/**
 * Merge multiple class names conditionally
 * Usage: cn('base-class', condition && 'conditional-class', 'another-class')
 */
export function cn(...classes) {
  return clsx(classes);
}
