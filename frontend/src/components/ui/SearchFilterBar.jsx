import { useMemo, useState, useRef, useEffect } from 'react';
import { FaSearch, FaCalendar, FaChevronDown, FaSortAmountDown, FaSortAmountUp } from 'react-icons/fa';
import Button from './Button';
import { cn } from '../../utils/cn';

// Sort options for events
const SORT_OPTIONS = [
  { value: 'startDate_asc', label: 'Date (Earliest First)', sortBy: 'startDate', sortOrder: 'asc' },
  { value: 'startDate_desc', label: 'Date (Latest First)', sortBy: 'startDate', sortOrder: 'desc' },
  { value: 'name_asc', label: 'Name (A-Z)', sortBy: 'name', sortOrder: 'asc' },
  { value: 'name_desc', label: 'Name (Z-A)', sortBy: 'name', sortOrder: 'desc' },
  { value: 'createdAt_desc', label: 'Newest Added', sortBy: 'createdAt', sortOrder: 'desc' },
  { value: 'createdAt_asc', label: 'Oldest Added', sortBy: 'createdAt', sortOrder: 'asc' },
];

/**
 * SearchFilterBar
 * Exact spec container: absolute 996x69, bg #FEFEFE, 2px #060609 border, 4px radius.
 * Reusable: pass className/style to override layout; set `absolute` to false to use in normal flow.
 */
const SearchFilterBar = ({
  value,
  onChange,


  dateValue,
  onDateChange,
  typeValue,
  onTypeChange,
  typeOptions = ['All', 'Workshop', 'Trip', 'Bazaar', 'Booth', 'Conference'],
  onSubmit,
  placeholder = 'Search by events, name, location, and more',
  className,
  style,
  absolute = true,
  buttonLabel = 'Search',
  showType = true,
  showDate = true,
  // Sort props
  sortValue = 'startDate_asc',
  onSortChange,
  showSort = true,
  // Control CTA visibility: default to auto-search (no button)
  showButton = false,

}) => {
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const sortDropdownRef = useRef(null);
  const typeDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target)) {
        setSortDropdownOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(event.target)) {
        setTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentSort = SORT_OPTIONS.find(opt => opt.value === sortValue) || SORT_OPTIONS[0];
  const isDescending = currentSort.sortOrder === 'desc';

  const handleSortSelect = (option) => {
    if (onSortChange) {
      onSortChange(option.value, option.sortBy, option.sortOrder);
    }
    setSortDropdownOpen(false);
  };

  const defaultStyle = useMemo(() => ({
    boxSizing: 'border-box',
    position: absolute ? 'absolute' : 'relative',
    width: absolute ? 996 : '100%',
    minHeight: 64,
    left: absolute ? 212 : undefined,
    top: absolute ? 425 : undefined,
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
  }), [absolute]);

  return (
    <form
      onSubmit={onSubmit}
      style={{ ...defaultStyle, ...style, zIndex: 10 }}
      className={cn(
        'relative flex items-center gap-3 px-4 py-3 transition-all duration-200',
        'bg-white shadow-sm',
        'border border-slate-200',
        // Restored hover effect
        'hover:border-2 hover:border-[#4F4CEE] hover:drop-shadow-[6px_8px_0_#0022BA]',
        'focus-within:border-[#4F4CEE] focus-within:ring-2 focus-within:ring-[#4F4CEE]/20',
        className
      )}
    >
      {/* Main query */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <FaSearch className="shrink-0 text-[#4F4CEE]" />
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full bg-transparent outline-none text-[18px] leading-tight placeholder:text-slate-400 text-slate-900"
        />
      </div>

      {/* Divider */}
      <div className="hidden md:block w-px h-10 bg-slate-200" />

      {/* Date picker (single day) */}
      {showDate && (
        <div className="hidden md:flex items-center min-w-[220px]">
          <div className="flex items-center gap-2 w-full">
            <FaCalendar className="text-[#4F4CEE] shrink-0" />
            <input
              type="date"
              value={dateValue || ''}
              onChange={onDateChange}
              className="w-full h-[40px] bg-white border-2 border-slate-300 hover:border-[#4F4CEE] focus:border-[#4F4CEE] focus:ring-2 focus:ring-[#4F4CEE]/30 rounded-lg px-3 text-[14px] text-slate-700 outline-none transition cursor-pointer shadow-sm hover:shadow"
              aria-label="Filter by start date"
            />
          </div>
        </div>
      )}

      {/* Note: Location filter merged into the main query input; separate location panel removed */}




      {/* Type filter */}
      {showType && (
        <div className="hidden md:flex items-center min-w-[180px]" ref={typeDropdownRef}>
          <div className="relative w-full">
            <button
              type="button"
              onClick={() => setTypeDropdownOpen(!typeDropdownOpen)}
              className="flex items-center justify-between w-full h-[40px] border-2 border-slate-300 hover:border-[#4F4CEE] focus:border-[#4F4CEE] focus:ring-2 focus:ring-[#4F4CEE]/30 rounded-lg px-3 text-[14px] outline-none transition cursor-pointer bg-white text-slate-700 shadow-sm hover:shadow"
              aria-label="Filter by event type"
            >
              <span>{typeValue ? typeValue.charAt(0).toUpperCase() + typeValue.slice(1) : 'All'}</span>
              <FaChevronDown className={cn("text-[#4F4CEE] transition-transform", typeDropdownOpen && "rotate-180")} />
            </button>
            
            {/* Type dropdown menu */}
            {typeDropdownOpen && (
              <div 
                className="absolute left-0 top-full mt-2 w-full py-2 rounded-xl shadow-lg border border-slate-200 bg-white z-[10000]"
                style={{ zIndex: 10000 }}
              >
                {typeOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onTypeChange({ target: { value: opt === 'All' ? '' : opt } });
                      setTypeDropdownOpen(false);
                    }}
                    className={cn(
                      'w-full px-4 py-2 text-left text-sm hover:bg-[#4F4CEE]/10 transition-colors text-slate-700',
                      (typeValue === opt || (!typeValue && opt === 'All')) && 'bg-[#4F4CEE]/20 font-medium text-[#4F4CEE]'
                    )}
                  >
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sort dropdown */}
      {showSort && (
        <div className="hidden md:flex items-center" ref={sortDropdownRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
              className="flex items-center justify-center w-[40px] h-[40px] border border-slate-200 hover:border-[#4F4CEE] focus:border-[#4F4CEE] focus:ring-2 focus:ring-[#4F4CEE]/30 rounded-lg transition cursor-pointer bg-white"
              aria-label="Sort events"
              title={`Sort: ${currentSort.label}`}
            >
              {isDescending ? (
                <FaSortAmountDown className="text-[18px] text-[#4F4CEE]" />
              ) : (
                <FaSortAmountUp className="text-[18px] text-[#4F4CEE]" />
              )}
            </button>
            
            {/* Dropdown menu */}
            {sortDropdownOpen && (
              <div 
                className="absolute right-0 top-full mt-2 w-48 py-2 rounded-xl shadow-lg border border-slate-200 bg-white z-[10000]"
                style={{ 
                  zIndex: 10000,
                }}
              >
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSortSelect(option)}
                    className={cn(
                      'w-full px-4 py-2 text-left text-sm hover:bg-[#4F4CEE]/10 transition-colors flex items-center gap-2 text-slate-700',
                      sortValue === option.value && 'bg-[#4F4CEE]/20 font-medium text-[#4F4CEE]'
                    )}
                  >
                    {option.sortOrder === 'desc' ? (
                      <FaSortAmountDown className="text-xs text-[#4F4CEE]" />
                    ) : (
                      <FaSortAmountUp className="text-xs text-[#4F4CEE]" />
                    )}
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CTA (optional) */}
      {showButton && (
        <Button type="submit" variant="primary" size="md" className="ml-auto h-[40px] rounded-lg px-5">
          {buttonLabel}
        </Button>
      )}
    </form>
  );
};

export default SearchFilterBar;