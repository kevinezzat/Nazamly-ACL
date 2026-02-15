import { motion } from 'framer-motion';
import landingBg from '../../assets/landing.png';

/**
 * Hero Section Component
 * Main landing banner with search functionality
 */
const HeroSection = ({ title = 'Exclusive events, priceless moments', compact = false, forceLight = false }) => {
  // We crop the top 30% of the source image and show the lower 70%.
  // Reduce the section min-heights proportionally so the visible area matches the crop.
  const sizeClasses = compact
    ? 'min-h-[294px] pt-12 md:pt-14 pb-12 md:pb-14' // ~70% of 420px
    : 'min-h-[448px] pt-14 md:pt-16 pb-16 md:pb-20'; // ~70% of 640px
  return (
    <section className={`relative ${sizeClasses} flex items-center justify-center overflow-hidden`}>
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${landingBg})`,
          backgroundSize: 'cover',
          // Cut the top 30% and show the lower 70% of the source image.
          // Position the image so the container centers the lower portion: 100 - (70/2) = 65%.
          backgroundPosition: 'center 65%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Use a light-friendly overlay when forcing light variant */}
        <div
          className={
            forceLight
              ? 'absolute inset-0 bg-gradient-to-b from-white/70 to-white/90'
              : 'absolute inset-0 bg-gradient-to-b from-slate-900/80 via-purple-900/70 to-slate-900/90'
          }
        />
      </div>

      {/* Content */}
<div className=" z-10 container mx-auto px-4">
  {title ? (
    <h1 className={`text-center mx-auto max-w-4xl text-4xl md:text-6xl font-extrabold font-brand hero-title ${forceLight ? 'text-slate-900' : 'text-white'}`}>
      {title}
    </h1>
  ) : null}
</div>

    {/* Animated Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {!forceLight && (
          <>
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.5, 0.3],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute -top-20 -left-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"
            />
            <motion.div
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.3, 0.5, 0.3],
              }}
              transition={{
                duration: 10,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 1,
              }}
              className="absolute -bottom-20 -right-20 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl"
            />
          </>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
