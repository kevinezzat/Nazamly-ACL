import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import { loginSchema } from '../../utils/validators';
import Input from '../ui/Input';
import Button from '../ui/Button';
import SocialLogin from './SocialLogin';

/**
 * Login Form Component
 * 
 * Features:
 * - React Hook Form for form management
 * - Zod for validation
 * - Loading states
 * - Error handling
 */
const LoginForm = ({ onSubmit, onSwitchToRegister, compact = false }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur', // Validate on blur for better UX
  });

  const handleFormSubmit = async (data) => {
    setIsLoading(true);
    try {
      await onSubmit({
        email: data.email,
        password: data.password,
        rememberMe: !!data.rememberMe,
      });
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className={compact ? 'space-y-4' : 'space-y-6'}>
      {/* Email Input */}
      <Input
        {...register('email')}
        type="email"
        placeholder="Email"
        error={errors.email?.message}
        icon={<FaEnvelope />}
        autoComplete="email"
        variant="underline"
        
      />

      {/* Password Input with toggle */}
      <Input
        {...register('password')}
        type={showPassword ? 'text' : 'password'}
        placeholder="Password"
        error={errors.password?.message}
        icon={<FaLock />}
        autoComplete="current-password"
        variant="underline"
        rightAdornment={
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((v) => !v)}
            className="p-2 text-white/80 hover:text-white"
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        }
      />

      {/* Remember Me */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-gray-300 text-sm select-none">
          <input type="checkbox" {...register('rememberMe')} className="accent-purple-500" />
          Remember me
        </label>
      </div>

      
      {/* Submit Button */}
      <Button
        type="submit"
        variant="primary"
        size={compact ? 'md' : 'lg'}
        fullWidth
        isLoading={isLoading}
      >
        Log In
      </Button>

    

      {/* Switch to Register */}
      <p className={compact ? 'text-center text-gray-400 text-xs' : 'text-center text-gray-400 text-sm'}>
        Don't have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToRegister}
          className={compact ? 'text-[#4F4CEE] hover:opacity-100 font-semibold transition-colors text-xs' : 'text-[#4F4CEE] hover:opacity-100 font-semibold transition-colors'}
        >
          Sign up
        </button>
      </p>
    </form>
  );
};

export default LoginForm;
