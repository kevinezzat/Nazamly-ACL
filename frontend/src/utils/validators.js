import { z } from 'zod';

// Login form validation schema
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(50, 'Password is too long'),
  rememberMe: z.boolean().optional().default(false),
});

// Register form validation schema (legacy)
export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username is too long')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(50, 'Password is too long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

// Student signup schema
export const studentSignupSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .refine((email) => email.endsWith('@student.guc.edu.eg'), {
      message: 'Students must use an email ending with @student.guc.edu.eg',
    }),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password is too long'),
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name is too long'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name is too long'),
  universityId: z
    .string()
    .min(1, 'University ID is required')
    .max(20, 'University ID is too long'),
});

// File validation helper
const fileValidation = (required = true) => {
  const base = z.instanceof(File, 'Please select a file');
  return required ? base : base.optional();
};

// Vendor signup schema
export const vendorSignupSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password is too long'),
  companyName: z
    .string()
    .min(1, 'Company name is required')
    .max(100, 'Company name is too long'),
  taxCard: fileValidation(false).refine((file) => {
    // Allow undefined/null (file is optional)
    if (!file) return true;
    const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    return validTypes.includes(file.type);
  }, 'Tax card must be a PDF or image file (JPG, PNG)').optional(),
  companyLogo: fileValidation(false).refine((file) => {
    // Allow undefined/null (file is optional)
    if (!file) return true;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    return validTypes.includes(file.type);
  }, 'Company logo must be an image file (JPG, PNG)').optional(),
});

// Staff signup schema
export const staffSignupSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .refine((email) => email.endsWith('@guc.edu.eg'), {
      message: 'Staff must use an email ending with @guc.edu.eg',
    }),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password is too long'),
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name is too long'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name is too long'),
  universityId: z
    .string()
    .min(1, 'University ID is required')
    .max(20, 'University ID is too long'),
});
