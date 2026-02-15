import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import './FloatingShapes.css';

// Create a component alias so ESLint sees usage outside JSX tag names
const MotionDiv = motion.div;

/**
 * Floating Geometric Shapes Background
 * 
 * Creates animated floating shapes similar to the design
 * Uses framer-motion for smooth animations
 */
const FloatingShapes = () => {
  const [shapes, setShapes] = useState([]);

  useEffect(() => {
    // Generate random shapes
    const generateShapes = () => {
      const colors = [
        'from-purple-500/30 to-pink-500/30',
        'from-cyan-500/30 to-blue-500/30',
        'from-pink-500/30 to-purple-500/30',
      ];
      
      const shapeTypes = ['cube', 'sphere', 'diamond'];
      
      return Array.from({ length: 8 }, (_, i) => ({
        id: i,
        type: shapeTypes[Math.floor(Math.random() * shapeTypes.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 100 + 50,
        initialX: Math.random() * window.innerWidth,
        initialY: Math.random() * window.innerHeight,
        duration: Math.random() * 10 + 15,
        delay: Math.random() * 5,
      }));
    };

    setShapes(generateShapes());
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {shapes.map((shape) => (
        <MotionDiv
          key={shape.id}
          className={`absolute bg-gradient-to-br ${shape.color} rounded-lg blur-xl floating-shape`}
          style={{
            '--shape-size': `${shape.size}px`,
            '--shape-left': `${shape.initialX}px`,
            '--shape-top': `${shape.initialY}px`,
          }}
          animate={{
            x: [0, Math.random() * 200 - 100, 0],
            y: [0, Math.random() * 200 - 100, 0],
            rotate: [0, 180, 360],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: shape.duration,
            repeat: Infinity,
            delay: shape.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

export default FloatingShapes;
