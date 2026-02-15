import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

/**
 * Reusable Input Component with Tailwind
 * 
 * Features:
 * - Forwarded ref for react-hook-form
 * - Error state styling
 * - Icon support
 * - Glassmorphism design
 * 
 * @example
 * <Input 
 *   type="email" 
 *   placeholder="Enter email"
 *   error={errors.email?.message}
 *   icon={<FaEnvelope />}
 * />
 */
const Input = forwardRef(
  (
    {
      className,
      type = 'text',
      error,
      icon,
      label,
      rightAdornment, // optional trailing adornment (e.g., eye button)
      variant = 'glass', // 'glass' | 'underline' | 'light'
      ...props
    },
    ref
  ) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-base font-medium text-gray-200 mb-2">
            {label}
          </label>
        )}
        
        <div className="relative">
          {/* Icon */}
          {icon && (
            <div className={cn('absolute left-4 top-1/2 -translate-y-1/2',
              variant === 'light' ? 'text-gray-500' : 'text-white/90'
            )}>
              {icon}
            </div>
          )}
          
          {/* Input Field */}
          <input
            type={type}
            className={cn(
              'w-full text-sm transition-all duration-300 focus:outline-none',
              // Variants
              variant === 'glass' && [
                'px-4 py-3 rounded-xl',
                'bg-theme-input backdrop-blur-md',
                'border border-theme-border',
                'text-[var(--input-text)] placeholder:text-gray-500',
                'focus:ring-2 focus:ring-purple-500 focus:border-transparent',
                icon && 'pl-12',
                rightAdornment && 'pr-10',
                error && 'border-red-500 focus:ring-red-500',
              ],
              variant === 'underline' && [
                'px-0 py-2 bg-transparent rounded-none',
                'border-0 border-b border-white/70',
                'focus:border-b-2 focus:border-white',
                'text-white placeholder:text-white/80',
                icon && 'pl-12',
                rightAdornment && 'pr-10',
                error && 'border-b-red-500 focus:border-b-red-500',
              ],
              variant === 'light' && [
                'px-4 py-3 rounded-xl',
                'bg-white text-gray-900 placeholder:text-gray-500',
                'border border-gray-200',
                'focus:ring-2 focus:ring-[var(--btn-from,#8A2BE2)] focus:border-transparent',
                icon && 'pl-12',
                rightAdornment && 'pr-10',
              ],
              className
            )}
            ref={ref}
            {...props}
          />

          {/* Right adornment */}
          {rightAdornment && (
            <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center pr-1">
              {rightAdornment}
            </div>
          )}
        </div>
        
        {/* Reserved error space to avoid layout shift */}
        <div className="mt-1 h-4 text-[11px] flex items-center gap-1">
          {error && (
            <>
              
              <span className="text-red-400">{error}</span>
            </>
          )}
        </div>
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
