import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { HeroSection } from '../../components/landing';
import { SearchFilterBar } from '../../components/ui';
import BazaarList from '../../components/bazaars/BazaarList';

const Bazaars = () => {
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  // Sort state - default to date earliest first
  const [sortValue, setSortValue] = useState('startDate_asc');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('asc');

  const handleSortChange = (value, newSortBy, newSortOrder) => {
    setSortValue(value);
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  const handleSubmit = (e) => e?.preventDefault?.();

  // Fixed params for bazaars only, upcoming and published
  const params = useMemo(() => ({
    type: 'Bazaar',
    status: 'Published',
    sortBy: sortBy,
    sortOrder: sortOrder,
    startDateFrom: new Date().toISOString(),
    strictStartDate: true,
  }), [sortBy, sortOrder]);

  return (
    <div className="min-h-screen bazaar-page" style={{ backgroundColor: 'var(--bg)' }}>
      <style>{`
        /* Page-wide font for Bazaars page (except event card details) */
        .bazaar-page { font-family: var(--brand-font); }
        /* Keep EventCard content on the detail font, but allow the title to use Cabinet Grotesk */
        .bazaar-page .event-card { font-family: var(--detail-font); }
        .bazaar-page .event-card .card-title { 
          font-family: var(--brand-font) !important; 
          color: var(--card-text) !important;
        }
      `}</style>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        {/* Hero reused for visual consistency */}
        <HeroSection title="Upcoming Bazaars" subtitle="Discover upcoming bazaars and marketplace events" />

        {/* Centered filter bar */}
        <div className="relative">
          <div className="absolute left-1/2 -translate-x-1/2 -mt-10 z-20">
            <SearchFilterBar
              absolute={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              dateValue={date}
              onDateChange={(e) => setDate(e.target.value)}
              showType={false}
              showDate={false}
              showSort={true}
              sortValue={sortValue}
              onSortChange={handleSortChange}
              onSubmit={handleSubmit}
              style={{ width: 996, height: 69 }}
            />
          </div>
        </div>

        <BazaarList query={query} date={date} params={params} />
      </motion.div>
    </div>
  );
};

export default Bazaars;
