import { motion } from 'framer-motion';
import { useState } from 'react';
import FloatingShapes from '../../components/animations/FloatingShapes';
import { HeroSection, UpcomingEvents } from '../../components/landing';
import { SearchFilterBar } from '../../components/ui';
import './Landing.css';

/**
 * Landing Page
 * Main homepage with all sections
 */
const Landing = () => {
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('');
  // Sort state - default to date earliest first
  const [sortValue, setSortValue] = useState('startDate_asc');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('asc');

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value);
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  const handleSearchSubmit = (e) => {
    e?.preventDefault?.();
    // Client-side filtering happens in UpcomingEvents via filterQuery prop
  };

  return (
  <div className="min-h-screen" style={{ backgroundColor: '#0D1024' }}>
      {/* Floating Background Shapes */}
      

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10"
      >
        {/* Hero Section */}
        <HeroSection />

        {/* Centered Search Filter Bar linking hero and upcoming events */}
        <div className="relative">
          <div className="absolute left-1/2 -translate-x-1/2 -mt-10 z-20">
            <SearchFilterBar
              absolute={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              dateValue={date}
              onDateChange={(e) => setDate(e.target.value)}
              typeValue={type}
              onTypeChange={(e) => setType(e.target.value)}
              onSubmit={handleSearchSubmit}
              showSort={true}
              sortValue={sortValue}
              onSortChange={handleSortChange}
              style={{ width: 996, height: 69 }}
            />
          </div>
          {/* spacer to account for bar overlap so UpcomingEvents doesn't jump under it */}
        </div>

  {/* Upcoming Events Section (primary for now) */}
  <UpcomingEvents filterQuery={query} filterDate={date} filterType={type} sortBy={sortBy} sortOrder={sortOrder} />
      </motion.div>
    </div>
  );
};

export default Landing;
