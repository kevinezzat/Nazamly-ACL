import { cn } from '../../utils/cn';

/**
 * Reusable Card Component
 * 
 * A versatile card component that can be used for various content types
 * 
 * @example
 * <Card 
 *   title="Card Title"
 *   subtitle="Card subtitle"
 *   footer={<Button>Action</Button>}
 * >
 *   Card content here
 * </Card>
 */
const Card = ({
  children,
  title,
  subtitle,
  footer,
  header,
  className,
  variant = 'glass',
  ...props
}) => {
  const variants = {
    glass: 'bg-white/10 backdrop-blur-md border border-white/20',
    solid: 'bg-slate-800 border border-slate-700',
    gradient: 'bg-gradient-to-br from-purple-900/50 to-pink-900/50 border border-purple-500/20',
  };

  return (
    <div
      className={cn(
        'rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl',
        variants[variant],
        className
      )}
      {...props}
    >
      {/* Header */}
      {(header || title) && (
        <div className="p-6 border-b border-white/10">
          {header || (
            <div>
              {title && (
                <h3 className="text-xl font-semibold text-white mb-1">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-sm text-gray-400">{subtitle}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-6">{children}</div>

      {/* Footer */}
      {footer && (
        <div className="p-6 border-t border-white/10 bg-white/5">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
