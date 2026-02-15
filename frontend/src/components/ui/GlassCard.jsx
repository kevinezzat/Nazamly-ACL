import { cn } from '../../utils/cn';

/**
 * Glassmorphism Card Component
 * 
 * Creates the frosted glass effect with backdrop blur
 * 
 * @example
 * <GlassCard className="p-8">
 *   <h1>Content here</h1>
 * </GlassCard>
 */
const GlassCard = ({ 
  children, 
  className,
  blur = 'md',
  ...props 
}) => {
  const blurLevels = {
    sm: 'backdrop-blur-sm',
    md: 'backdrop-blur-md',
    lg: 'backdrop-blur-lg',
    xl: 'backdrop-blur-xl',
  };
  
  return (
    <div
      className={cn(
        // Glassmorphism effect
        'bg-theme-glass',
        blurLevels[blur],
        'border border-theme-glass-border',
        'rounded-2xl',
        'shadow-2xl',
        
        // Animation
        'transition-all duration-300',
        
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export default GlassCard;
