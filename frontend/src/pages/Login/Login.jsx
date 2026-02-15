import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import GlassCard from '../../components/ui/GlassCard';
import LoginForm from '../../components/auth/LoginForm';
import FloatingShapes from '../../components/animations/FloatingShapes';
import useAuth from '../../hooks/useAuth';
import logo from '../../assets/logo.png';
import man from '../../assets/man.png'
import './Login.css';
// Alias motion to an UpperCase identifier to satisfy ESLint's unused vars rule
const Motion = motion;

/**
 * Login Page Component
 * 
 * Features:
 * - Glassmorphism design
 * - Animated background
 * - Form validation
 * - Authentication handling
 * - Responsive layout
 */
const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (credentials) => {
    const result = await login(credentials);
    
    if (result.success) {
      toast.success('Welcome back! Login successful.');
      
      // Check if this is the first login (user created recently)
      const isFirstLogin = result.user?.createdAt && 
        new Date(result.user.createdAt) > new Date(Date.now() - 60 * 1000); // Created within last minute
      
      // Decide destination based on role
      const role = (result.user?.role || '').toString().toLowerCase();
      let dest = '/';
      if (role === 'eventoffice') dest = '/eventsoffice';
      else if (role === 'admin') dest = '/admin';
      else if (role === 'vendor') dest = '/bazaars';
      else if (['student', 'staff', 'professor', 'ta'].includes(role)) {
        dest = isFirstLogin ? '/events?newRegistration=true' : '/events';
      }
      // Fallback to home for any other roles
      navigate(dest, { replace: true });
    } else {
      toast.error(result.error || 'Login failed'); 
    }
  };

  const handleSwitchToRegister = () => {
    navigate('/signup');
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <FloatingShapes />

      {/* Background Image Overlay (Cyberpunk cityscape) */}
  <div className="absolute inset-0 z-10 flex items-center justify-center">
        {/* Framed background container */}
  <div className="w-[94%] max-w-7xl h-[82vh] rounded-3xl shadow-2xl overflow-hidden relative">
          <div className="absolute inset-0 login-bg-base" />
          <div className="absolute inset-0 login-bg-image" />
          {/* Optional inner vignette for depth */}
          <div className="absolute inset-0 bg-black/10" />
          {/* Character figure layered above glass for 3D effect */}
          <Motion.img
            src={man}
            alt="Student character"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute z-20 bottom-[-26px] left-[520px] h-[380px] w-auto pointer-events-none select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
          />
          {/* Content inside framed background - left aligned */}
          <div className="relative z-10 h-full w-full flex items-center">
              <div className="w-full md:w-1/2 h-full pl-6 md:pl-8 lg:pl-10 pr-6 py-6 flex flex-col justify-center overflow-hidden">
              <Motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full"
              >
                  <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl transition-all duration-300 p-5 md:p-6 lg:p-8 max-h-full">
                  {/* Logo / Brand */}
                    <div className="text-center mb-6">
                    <Motion.h1
                      initial={{ scale: 0.9 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5 }}
                        className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2"
                    >
                      <img src={logo} alt="Nazamly Logo" className="inline-block w-100 h-50 mr-2" />
                    </Motion.h1>
                    <p className="text-gray-400 text-sm">
                      Welcome back! Please sign in
                    </p>
                  </div>

                  {/* Login Form */}
                  <LoginForm
                    onSubmit={handleLogin}
                    onSwitchToRegister={handleSwitchToRegister}
                  />
                  </div>

              
              </Motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Gradient Orbs for Extra Visual Appeal */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
    </div>
  );
};

export default Login;
