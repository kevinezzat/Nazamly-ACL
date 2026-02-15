import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import GlassCard from '../../components/ui/GlassCard';
import SignupForm from '../../components/auth/SignupForm';
import FloatingShapes from '../../components/animations/FloatingShapes';
import { signupStudent, signupVendor, signupStaff } from '../../services/authService';
import logo from '../../assets/logo.png';
import '../Login/Login.css';

const Motion = motion;

/**
 * Signup Page Component
 * 
 * Features:
 * - Role-based signup (Student, Vendor, Staff)
 * - Glassmorphism design
 * - Animated background
 * - Form validation
 * - API integration
 */
const Signup = () => {
  const navigate = useNavigate();

  const handleSignup = async (role, userData) => {
    let result;
    
    // Call appropriate signup function based on role
    switch (role) {
      case 'Student':
        result = await signupStudent(userData);
        break;
      case 'Vendor':
        result = await signupVendor(userData);
        break;
      case 'Staff':
        result = await signupStaff(userData);
        break;
      default:
        toast.error('Invalid role selected');
        return;
    }

    if (result.success) {
      // Different messages based on role
      if (role === 'Staff') {
        toast.success('Signup request submitted! Please check your email for approval status.');
      } else {
        toast.success(`${role} registered successfully! Please log in.`);
      }
      
      // Redirect to login page after successful signup
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } else {
      toast.error(result.error || 'Signup failed. Please try again.');
    }
  };

  const handleSwitchToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <FloatingShapes />

      {/* Background Image Overlay */}
      <div className="absolute inset-0 z-10 flex items-center justify-center">
        {/* Framed background container */}
  <div className="w-[94%] max-w-7xl h-[82vh] rounded-3xl shadow-2xl overflow-hidden relative">
          <div className="absolute inset-0 login-bg-base" />
          <div className="absolute inset-0 login-bg-image" />
          <div className="absolute inset-0 bg-black/10" />
          


          {/* Content inside framed background - left aligned */}
          <div className="relative z-10 h-full w-full flex items-center">
            <div className="w-full md:w-[65%] lg:w-[62%] h-full pl-6 md:pl-8 lg:pl-10 pr-6 py-6 flex flex-col justify-center overflow-hidden">
              <Motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full"
              >
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl transition-all duration-300 p-4 md:p-5 lg:p-6 max-h-full">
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
                      Create your account
                    </p>
                  </div>

                  {/* Signup Form */}
                  <SignupForm
                    onSubmit={handleSignup}
                    onSwitchToLogin={handleSwitchToLogin}
                    compact
                  />
                </div>
              </Motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Gradient Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
    </div>
  );
};

export default Signup;
