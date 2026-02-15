import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaBars, FaTimes } from 'react-icons/fa';
import { io } from 'socket.io-client';
import Button from '../ui/Button';
import NotificationBanner from '../common/NotificationBanner';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';
import useAuth from '../../hooks/useAuth';
import useTheme from '../../hooks/useTheme'
import { getWalletBalance } from '../../services/walletService'
import { getRewardPointsBalance } from '../../services/rewardPointsService'
import ProfilePictureModal from '../common/ProfilePictureModal';
// BoothGridPicker is used on the dedicated /vendor/apply page

const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * Navbar Component
 * Main navigation bar with responsive design
 */
const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { theme } = useTheme()
  const [walletBalance, setWalletBalance] = useState(null)
  const [rewardPoints, setRewardPoints] = useState(null)
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.profilePicture?.url]);

  useEffect(() => {
    if (isProfileOpen && user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role)) {
      getWalletBalance().then(res => {
        if (res.success) setWalletBalance(res.balance)
      }).catch(() => setWalletBalance(null))
      
      getRewardPointsBalance().then(res => {
        if (res.success) setRewardPoints(res.points)
      }).catch(() => setRewardPoints(null))
    }
  }, [isProfileOpen, user])

  // Socket listener for real-time reward points updates
  useEffect(() => {
    if (!user || !['Student', 'Staff', 'TA', 'Professor'].includes(user.role)) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('💎 Socket connected for reward points in Navbar');
    });

    socket.on('rewardPointsUpdate', (data) => {
      console.log('💎 Reward points updated via socket:', data);
      setRewardPoints(data.points);
    });

    socket.on('connect_error', (error) => {
      console.error('💎 Socket connection error:', error);
    });

    return () => {
      socket.off('rewardPointsUpdate');
      socket.off('connect');
      socket.off('connect_error');
      socket.disconnect();
    };
  }, [user]);

  // Platform modal removed — flow lives on /vendor/apply

  const navLinks = useMemo(() => {
    // Default links (use Bazaar for Vendors)
    const base = user && user.role === 'Vendor'
      ? [{ name: 'Bazaars', path: '/bazaars' }]
      : [{ name: 'Events', path: '/events' }]
    // For non-vendor, include courts and gym
    if (!user || user.role !== 'Vendor') {
      base.push({ name: 'Courts', path: '/courts' })
      base.push({ name: 'Gym Schedule', path: '/gym' })
    }
    // Add Polls for eligible voters
    if (user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role)) {
      base.push({ name: 'Polls', path: '/polls' })
    }
    return base;
  }, [user]);

  const isActive = (path) => location.pathname === path;
  const isHome = location.pathname === '/events' || location.pathname === '/bazaars'; 

  // Track scroll to apply subtle background/border when not at top
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navBgClass = useMemo(() => {
    if (isHome) {
      // Transparent at top of hero; add subtle bg on scroll for readability
      return isScrolled
        ? 'navVarBg backdrop-blur-md border-b border-white/10 shadow-[0_2px_10px_rgba(0,0,0,0.2)]'
        : 'bg-transparent border-b border-transparent';
    }
    // Default navbar background uses CSS variable so it can switch per theme
    return 'navVarBg backdrop-blur-lg border-b border-white/10';
  }, [isHome, isScrolled]);

  // Close profile on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!profileRef.current) return;
      if (!profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <nav className={`w-full fixed top-0 left-0 right-0 z-50 font-brand ${navBgClass}`}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <motion.div
            initial={{ scale: 1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full mb-2"
          >
            <Logo className="inline-block h-12 w-auto mr-2" />
          </motion.div>
        </Link>

        {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8 font-brand" style={{ marginRight: '65px' }}>
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`group text-sm font-medium transition-colors relative text-var ${
                  isActive(link.path) ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {link.name}
                <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-[2px] w-0 bg-[var(--text)] transition-all ${isActive(link.path) ? 'w-6' : 'group-hover:w-6'}`} />
              </Link>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                {/* Notification Banner */}
                <NotificationBanner />
                
                {/* User Profile */}
                <div className="relative" ref={profileRef}>
                {/* Avatar */}
                <button
                  className="w-10 h-10 rounded-full avatar-bg border overflow-hidden flex items-center justify-center"
                  aria-label="Open profile menu"
                  aria-expanded={isProfileOpen}
                  onClick={() => setIsProfileOpen((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsProfileOpen((v) => !v);
                    }
                  }}
                >
                  {/* If user has profilePicture.url, otherwise initials */}
                  {user.profilePicture?.url && !imgError ? (
                    <img 
                      src={user.profilePicture.url} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <span className="text-var font-semibold text-sm">
                      {(user.firstName || user.companyName || user.email || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </button>

                {/* Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 top-full -mt-px w-56 rounded-xl bg-[var(--bg)] border border-white/10 shadow-lg p-2">
                    {/* Wallet Balance & Reward Points Section */}
                    {user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role) && (
                      <div className="px-3 py-2 border-b border-white/10 mb-2">
                        <div className="space-y-3">
                          {/* Wallet Balance */}
                          <div>
                            <div className="text-xs text-var opacity-60 uppercase tracking-wider mb-1">Wallet Balance</div>
                            <div className="text-lg font-semibold text-var mb-1">
                              {walletBalance !== null ? `${walletBalance} EGP` : '...'}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setIsProfileOpen(false);
                                navigate('/transactions');
                              }}
                              className="text-xs text-var hover:opacity-80 transition-colors"
                            >
                              Transactions →
                            </button>
                          </div>
                          
                          {/* Reward Points */}
                          <div>
                            <div className="text-xs text-var opacity-60 uppercase tracking-wider mb-1">Reward Points</div>
                            <div className="text-lg font-semibold text-primary-400 mb-1">
                              {rewardPoints !== null ? `${rewardPoints} pts` : '...'}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setIsProfileOpen(false);
                                navigate('/reward-points');
                              }}
                              className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
                            >
                              My Points →
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                    >
                      Edit Profile Picture
                    </button>

                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                    >
                      Profile & Settings
                    </button>

                    {user?.role === 'Vendor' ? (
                      <button
                        onClick={() => navigate('/vendor/applications')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        My Applications
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate('/re')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        My registered events
                      </button>
                    )}
                    {/* My waitlisted events - visible for non-vendor users */}
                    {user?.role !== 'Vendor' && (
                      <button
                        onClick={() => navigate('/waitlisted-events')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        My waitlisted events
                      </button>
                    )}
                    {/* My favorites - visible for non-vendor users */}
                    {user?.role !== 'Vendor' && (
                      <button
                        onClick={() => navigate('/favorites')}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm ${theme === 'light' ? 'text-slate-900' : 'text-gray-200'} hover:bg-white/10`}
                      >
                        My favorites
                      </button>
                    )}
                    {user?.role === 'Professor' && (
                      <button
                        onClick={() => navigate('/professor/workshops')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        My Workshops
                      </button>
                    )}
                    {user?.role === 'Vendor' && (
                      <button
                        onClick={() => navigate('/vendor/apply')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        Apply for Platform Booth
                      </button>
                    )}
                    {user?.role === 'Vendor' && (
                      <button
                        onClick={() => navigate('/vendor/loyalty-program')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-var hover:opacity-80"
                      >
                        GUC Loyalty Program
                      </button>
                    )}
                    {user?.role !== 'Vendor' && (
                      <button
                        onClick={() => { setIsProfileOpen(false); navigate('/whats-new') }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm ${theme === 'light' ? 'text-slate-900' : 'text-gray-200'} hover:bg-white/10`}
                      >
                        Loyalty Vendors
                      </button>
                    )}
                    {user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role) && (
                      <button
                        onClick={() => { setIsProfileOpen(false); navigate('/account/ushering') }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm ${theme === 'light' ? 'text-slate-900' : 'text-gray-200'} hover:bg-white/10`}
                      >
                        Ushering
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        await logout();
                        navigate('/login');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-red-400 hover:opacity-80"
                    >
                      Logout
                    </button>
                  </div>
                )}
                </div>
              </>
            ) : (
              <>
                <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
                  Log In
                </Button>
                <Button variant="primary" size="sm" onClick={() => navigate('/signup')}>
                  Sign Up
                </Button>
              </>
            )}
            {/* Theme toggle */}
            <ThemeToggle />
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden text-white p-2"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden pb-6 space-y-4"
          >
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMenuOpen(false)}
                className={`block py-2 text-sm font-medium transition-colors text-var ${
                  isActive(link.path) ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {link.name}
              </Link>
            ))}
            <div className="pt-4 space-y-3 border-t border-white/10">
              {user ? (
                <>
                  {user?.role === 'Vendor' ? (
                    <Button
                      variant="outline"
                      fullWidth
                      onClick={() => { setIsMenuOpen(false); navigate('/vendor/applications'); }}
                    >
                      My Applications
                    </Button>
                    ) : (
                      <Button
                        variant="outline"
                            fullWidth
                            onClick={() => { setIsMenuOpen(false); navigate('/re'); }}
                      >
                        My registered events
                      </Button>
                  )}
                  {/* Mobile: My favorites for non-vendor users */}
                  {user?.role !== 'Vendor' && (
                    <Button
                      variant="outline"
                      fullWidth
                      onClick={() => { setIsMenuOpen(false); navigate('/favorites'); }}
                    >
                      My favorites
                    </Button>
                  )}
                  {user?.role === 'Professor' && (
                    <Button
                      variant="outline"
                      fullWidth
                      onClick={() => { setIsMenuOpen(false); navigate('/professor/workshops'); }}
                    >
                      My Workshops
                    </Button>
                  )}
                  {user?.role === 'Vendor' && (
                    <Button
                      variant="primary"
                      fullWidth
                      onClick={() => { setIsMenuOpen(false); navigate('/vendor/apply'); }}
                    >
                      Apply for Platform Booth
                    </Button>
                  )}
                  {user?.role === 'Vendor' && (
                    <Button
                      variant="outline"
                      fullWidth
                      onClick={() => { setIsMenuOpen(false); navigate('/vendor/loyalty-program'); }}
                    >
                      GUC Loyalty Program
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={async () => { setIsMenuOpen(false); await logout(); navigate('/login'); }}
                  >
                    Logout
                  </Button>
                    {user?.role !== 'Vendor' && (
                      <Button variant="outline" fullWidth onClick={() => { setIsMenuOpen(false); navigate('/whats-new'); }}>Loyalty Vendors</Button>
                    )}
                    {user && ['Student', 'Staff', 'TA', 'Professor'].includes(user.role) && (
                      <Button variant="outline" fullWidth onClick={() => { setIsMenuOpen(false); navigate('/account/ushering'); }}>Ushering</Button>
                    )}
                </>
              ) : (
                <>
                  <Button variant="outline" fullWidth onClick={() => { setIsMenuOpen(false); navigate('/login'); }}>Sign In</Button>
                  <Button variant="primary" fullWidth onClick={() => { setIsMenuOpen(false); navigate('/signup'); }}>Sign Up</Button>
                </>
              )}
              {/* Mobile theme toggle */}
              <div className="pt-2">
                <ThemeToggle className="w-full justify-center py-2" />
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Platform booth flow moved to dedicated page */}
      
      <ProfilePictureModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        user={user}
        onUpdateUser={updateUser}
      />
    </nav>
  );
};

export default Navbar;
