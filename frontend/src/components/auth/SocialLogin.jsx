import { FaGoogle, FaApple } from 'react-icons/fa';
import Button from '../ui/Button';

/**
 * Social Login Buttons
 * 
 * Handles OAuth login flows
 */
const SocialLogin = ({ compact = false }) => {
  const handleGoogleLogin = () => {
    // TODO: Implement Google OAuth
    console.log('Google login clicked');
    window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`;
  };

  const handleAppleLogin = () => {
    // TODO: Implement Apple OAuth
    console.log('Apple login clicked');
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {/* Divider */}
      <div className={compact ? 'relative my-4' : 'relative my-6'}>
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/20"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className={compact ? 'px-3 bg-transparent text-gray-400 text-xs' : 'px-4 bg-transparent text-gray-400'}>Or continue with</span>
        </div>
      </div>

      {/* Social Buttons */}
      <div className={compact ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-2 gap-3'}>
        <Button
          variant="social"
          onClick={handleGoogleLogin}
          className={compact ? 'justify-center py-2 text-sm' : 'justify-center'}
        >
          <FaGoogle className={compact ? 'text-lg' : 'text-xl'} />
          <span className={compact ? 'text-sm' : undefined}>Google</span>
        </Button>

        <Button
          variant="social"
          onClick={handleAppleLogin}
          className={compact ? 'justify-center py-2 text-sm' : 'justify-center'}
        >
          <FaApple className={compact ? 'text-lg' : 'text-xl'} />
          <span className={compact ? 'text-sm' : undefined}>Apple</span>
        </Button>
      </div>
    </div>
  );
};

export default SocialLogin;
