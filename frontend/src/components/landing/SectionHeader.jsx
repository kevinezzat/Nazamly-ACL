import { motion } from 'framer-motion';
import { FaArrowRight } from 'react-icons/fa';

/**
 * SectionHeader Component
 * Reusable section header with title and optional "View All" link
 * 
 * @param {string} title - Section title
 * @param {string} viewAllLink - Optional link for "View All" button
 */
const SectionHeader = ({ title, viewAllLink }) => {
  return (
    <div className="flex items-center justify-between mb-8">
      <motion.h2
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        className="text-3xl md:text-4xl font-bold card-text font-brand"
      >
        {title}
      </motion.h2>

      {viewAllLink && (
        <motion.a
          href={viewAllLink}
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="flex items-center gap-2 transition-colors group"
          style={{ color: 'var(--brand-border)' }}
        >
          <span className="text-sm font-medium">View All</span>
          <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
        </motion.a>
      )}
    </div>
  );
};

export default SectionHeader;
