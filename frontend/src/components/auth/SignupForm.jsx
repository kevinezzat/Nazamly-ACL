import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useMemo } from 'react';
import { FaEnvelope, FaLock, FaUser, FaBuilding, FaIdCard, FaEye, FaEyeSlash } from 'react-icons/fa';
import {
  studentSignupSchema,
  vendorSignupSchema,
  staffSignupSchema,
} from '../../utils/validators';
import Input from '../ui/Input';
import Button from '../ui/Button';
import FileUpload from '../ui/FileUpload';

/**
 * Signup Form Component
 *
 * Features:
 * - Role selection (Student, Vendor, Staff)
 * - Dynamic fields based on role
 * - Form validation with Zod
 * - Loading states
 */
const SignupForm = ({ onSubmit, onSwitchToLogin, compact = false }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('Student');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showVendorPassword, setShowVendorPassword] = useState(false);
  const [taxCard, setTaxCard] = useState(null);
  const [companyLogo, setCompanyLogo] = useState(null);
  const [fileErrors, setFileErrors] = useState({});

  const schema = useMemo(() => {
    switch (selectedRole) {
      case 'Vendor':
        return vendorSignupSchema;
      case 'Staff':
        return staffSignupSchema;
      case 'Student':
      default:
        return studentSignupSchema;
    }
  }, [selectedRole]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur',
  });

  const passwordChecks = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasNumber: /\d/.test(password),
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    }),
    [password]
  );

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setPassword('');
    setShowPassword(false);
    setShowVendorPassword(false);
    setTaxCard(null);
    setCompanyLogo(null);
    setFileErrors({});
    reset();
  };

  const handleFormSubmit = async (data) => {
    setIsLoading(true);
    
    // For vendors, include file uploads if provided (files are optional)
    if (selectedRole === 'Vendor') {
      // Include files in data only if they are provided
      if (taxCard) {
        data.taxCard = taxCard;
      }
      
      if (companyLogo) {
        data.companyLogo = companyLogo;
      }
      
      // Clear any previous file errors
      setFileErrors({});
    }
    
    try {
      console.log('Submitting signup form...', { role: selectedRole, email: data.email });
      await onSubmit(selectedRole, data);
    } catch (error) {
      console.error('Signup form error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Role Selection */}
      <div className={compact ? 'mb-2' : 'mb-3'}>
        <label className="block text-xs font-medium text-gray-300 mb-2">I am a</label>
        <div className="grid grid-cols-3 gap-2">
          {['Student', 'Vendor', 'Staff'].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleRoleChange(role)}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                selectedRole === role
                  ? 'bg-[#4F4CEE] text-white shadow-lg'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Two-column grid for inputs */}
      <div className={compact ? 'space-y-2' : 'space-y-3'}>
        {/* Student & Staff Fields laid out alike */}
        {(selectedRole === 'Student' || selectedRole === 'Staff') && (
          <>
            {/* Row 1: First Name + Last Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                {...register('firstName')}
                type="text"
                placeholder="First Name"
                error={errors.firstName?.message}
                icon={<FaUser />}
                autoComplete="given-name"
                variant="underline"
              />
              <Input
                {...register('lastName')}
                type="text"
                placeholder="Last Name"
                error={errors.lastName?.message}
                icon={<FaUser />}
                autoComplete="family-name"
                variant="underline"
              />
            </div>

            {/* Row 2: Email + Password (with strength under password) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                {...register('email')}
                type="email"
                placeholder={
                  selectedRole === 'Student'
                    ? 'Email (e.g., name@student.guc.edu.eg)'
                    : 'Email (e.g., name@guc.edu.eg)'
                }
                error={errors.email?.message}
                icon={<FaEnvelope />}
                autoComplete="email"
                variant="underline"
              />
              <div>
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password (min. 8 characters)"
                  error={errors.password?.message}
                  icon={<FaLock />}
                  autoComplete="new-password"
                  variant="underline"
                  onChange={(e) => {
                    register('password').onChange(e);
                    setPassword(e.target.value);
                  }}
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
                {password && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-1.5">
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className={`${passwordChecks.hasUpper ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                        <span className={`${passwordChecks.hasUpper ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                          Upper case
                        </span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className={`${passwordChecks.hasLower ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                        <span className={`${passwordChecks.hasLower ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                          Lower case
                        </span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className={`${passwordChecks.hasSpecial ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                        <span className={`${passwordChecks.hasSpecial ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                          Symbol
                        </span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className={`${passwordChecks.minLength ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                        <span className={`${passwordChecks.minLength ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                          8 Letters
                        </span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <div className={`${passwordChecks.hasNumber ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                        <span className={`${passwordChecks.hasNumber ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                          Number
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Row 3: University ID */}
            <Input
              {...register('universityId')}
              type="text"
              placeholder="University ID"
              error={errors.universityId?.message}
              icon={<FaIdCard />}
              autoComplete="off"
              variant="underline"
            />
          </>
        )}

        {/* Vendor Fields */}
        {selectedRole === 'Vendor' && (
          <>
            <Input
              {...register('companyName')}
              type="text"
              placeholder="Company Name"
              error={errors.companyName?.message}
              icon={<FaBuilding />}
              autoComplete="organization"
              variant="underline"
              className={compact ? 'text-xs' : 'text-sm'}
            />

            <Input
              {...register('email')}
              type="email"
              placeholder="Email"
              error={errors.email?.message}
              icon={<FaEnvelope />}
              autoComplete="email"
              variant="underline"
            />

            <div>
              <Input
                {...register('password')}
                type={showVendorPassword ? 'text' : 'password'}
                placeholder="Password (min. 8 characters)"
                error={errors.password?.message}
                icon={<FaLock />}
                autoComplete="new-password"
                variant="underline"
                onChange={(e) => {
                  register('password').onChange(e);
                  setPassword(e.target.value);
                }}
                rightAdornment={
                  <button
                    type="button"
                    aria-label={showVendorPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowVendorPassword((v) => !v)}
                    className="p-2 text-white/80 hover:text-white"
                  >
                    {showVendorPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                }
              />
              {password && (
                <div className="mt-2 space-y-1.5 max-w-[85%] mx-auto">
                  <div className="flex gap-1.5">
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <div className={`${passwordChecks.hasUpper ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                      <span className={`${passwordChecks.hasUpper ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                        Upper case
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <div className={`${passwordChecks.hasLower ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                      <span className={`${passwordChecks.hasLower ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                        Lower case
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <div className={`${passwordChecks.hasSpecial ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                      <span className={`${passwordChecks.hasSpecial ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                        Symbol
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <div className={`${passwordChecks.minLength ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                      <span className={`${passwordChecks.minLength ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                        8 Letters
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col items-center gap-1">
                      <div className={`${passwordChecks.hasNumber ? 'bg-green-500' : 'bg-gray-600'} h-1 w-full rounded-full transition-all duration-300`} />
                      <span className={`${passwordChecks.hasNumber ? 'text-green-400' : 'text-gray-500'} text-[9px] font-semibold transition-colors`}>
                        Number
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* File Upload Fields for Vendor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FileUpload
                label="Tax Card (Optional)"
                accept="application/pdf,image/jpeg,image/jpg,image/png"
                maxSize={5 * 1024 * 1024} // 5MB
                value={taxCard}
                onChange={(file, error) => {
                  setTaxCard(file);
                  setFileErrors(prev => ({
                    ...prev,
                    taxCard: error
                  }));
                }}
                error={fileErrors.taxCard}
                required={false}
                compact={compact}
              />
              <FileUpload
                label="Company Logo (Optional)"
                accept="image/jpeg,image/jpg,image/png"
                maxSize={2 * 1024 * 1024} // 2MB
                value={companyLogo}
                onChange={(file, error) => {
                  setCompanyLogo(file);
                  setFileErrors(prev => ({
                    ...prev,
                    companyLogo: error
                  }));
                }}
                error={fileErrors.companyLogo}
                required={false}
                compact={compact}
              />
            </div>
          </>
        )}
      </div>

      {/* Vendor Notice */}
      {selectedRole === 'Vendor' && (
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-2">
          <p className="text-[10px] text-purple-300">
            Please upload your tax card and company logo to verify your business. These documents are required for vendor registration.
          </p>
        </div>
      )}

      {/* Staff Notice */}
      {selectedRole === 'Staff' && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-2">
          <p className="text-[10px] text-blue-300">
            Staff accounts require admin approval. We’ll notify you by email.
          </p>
        </div>
      )}

      {/* Submit Button */}
      <Button type="submit" variant="primary" size="md" fullWidth isLoading={isLoading}>
        {selectedRole === 'Staff' ? 'Submit Request' : 'Sign Up'}
      </Button>

      {/* Switch to Login */}
      <p className="text-center text-gray-400 text-xs pt-1">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-[#4F4CEE] hover:opacity-90 font-semibold transition-colors"
        >
          Log in
        </button>
      </p>
    </form>
  );
};

export default SignupForm;
