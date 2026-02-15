import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import ms from 'ms';
import crypto from 'crypto';
import { userCreationSchema, loginSchema } from '../validators/authValidator.js';
import {
  findUserByEmail,
  findUserByUniversityId,
  findPendingSignupRequest,
  findSignupRequestByUniversityId,
  createUser,
  createSignupRequest,
  createStaffSignupRequest,
  deleteSignupRequest
} from '../services/authService.js';
import { findSignupRequest, updateSignupRequest } from '../services/adminService.js';
import { updateVendorDocuments } from '../services/userService.js';
import { USER_STATUS, SIGNUP_REQUEST_STATUS } from '../constants/statuses.js';
import { ROLES, PUBLIC_SIGNUP_ROLES } from '../constants/roles.js';
import { generateSecureToken, generateTokenHash } from '../utils/tokens.js';
import { sendAccountVerificationEmail } from '../services/emailService.js';
import { uploadVendorDocument } from '../config/cloudinary.js';

// Pre-compute lowercase versions for comparison
const ALLOWED_SIGNUP_ROLES = PUBLIC_SIGNUP_ROLES.map(role => role.toLowerCase());

export const signup = async (req, res) => {
  try {
    const { role } = req.body;

    // Check if role is provided
    if (!role) {
      return res.status(400).json({ 
        message: 'Role is required' 
      });
    }

    // Normalize role to lowercase for comparison
    const normalizedRole = role.toLowerCase();
    req.body.role = normalizedRole;

    // Check if role is allowed for public signup
    if (!ALLOWED_SIGNUP_ROLES.includes(normalizedRole)) {
      return res.status(403).json({ 
        message: 'This role cannot be registered through public signup' 
      });
    }

    // Validate all input with Joi schema
    const { error, value } = userCreationSchema.validate(
      req.body,
      { abortEarly: false }
    );

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const { email, password, firstName, lastName, universityId, companyName } = value;

    // Check if email already exists
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Check if email has a pending signup request
    const existingRequest = await findPendingSignupRequest(email);
    if (existingRequest) {
      return res.status(409).json({ 
        message: 'A signup request with this email is already pending' 
      });
    }

    // Check if universityId already exists (for roles that require it)
    if (universityId) {
      const existingUserWithId = await findUserByUniversityId(universityId);
      if (existingUserWithId) {
        return res.status(409).json({ message: 'University ID already registered' });
      }

      const existingRequestWithId = await findSignupRequestByUniversityId(universityId);
      if (existingRequestWithId) {
        return res.status(409).json({ 
          message: 'A signup request with this University ID is already pending' 
        });
      }
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Handle role-specific signup flows
    
    // STAFF: Requires admin approval
    if (normalizedRole === ROLES.STAFF.toLowerCase()) {
      await createSignupRequest({ 
        email, 
        password: hashedPassword, 
        firstName, 
        lastName, 
        universityId,
        status: SIGNUP_REQUEST_STATUS.PENDING
      });
      
      return res.status(202).json({ 
        message: 'Signup request submitted, awaiting admin approval.' 
      });
    }
    
    // STUDENT: Requires email verification before account creation
    if (normalizedRole === ROLES.STUDENT.toLowerCase()) {
      // Generate verification token
      const rawToken = generateSecureToken();
      const hashedToken = generateTokenHash(rawToken);
      const tokenExpires = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours
      
      // Create signup request with approved status (pending email verification)
      const signupRequest = await createSignupRequest({ 
        email, 
        password: hashedPassword, 
        firstName, 
        lastName, 
        universityId,
        status: SIGNUP_REQUEST_STATUS.APPROVED,
        verificationToken: hashedToken,
        verificationTokenExpires: tokenExpires,
        assignedRole: ROLES.STUDENT
      });

      try {
        // Send verification email
        await sendAccountVerificationEmail({
          to: email,
          firstName: firstName,
          rawToken: rawToken,
          templateType: 'NEW_REGISTRATION'
        });
        
        return res.status(201).json({ 
          message: 'Registration successful! Please check your email to verify your account.' 
        });
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
        
        // Rollback: Delete the signup request that was just created
        await deleteSignupRequest(signupRequest);
        
        return res.status(500).json({ 
          message: 'Failed to send verification email. Please try again later.' 
        });
      }
    }

    // VENDOR: Direct registration with optional document uploads
    if (normalizedRole === ROLES.VENDOR.toLowerCase()) {
      // For vendors, if files are provided, handle the upload
      let taxCardUpload, companyLogoUpload, profilePictureUpload;
      
      const roleValue = normalizedRole.charAt(0).toUpperCase() + normalizedRole.slice(1);
      
      // Create user first
      const newUser = await createUser({ 
        email, 
        password: hashedPassword, 
        role: roleValue,
        firstName, 
        lastName, 
        universityId, 
        companyName 
      });

      // If files were uploaded, process them
      if (req.files && (req.files.taxCard || req.files.companyLogo || req.files.profilePicture)) {
        try {
          const vendorId = newUser._id.toString();
          const documentsToUpdate = {};

          // Upload tax card if provided
          if (req.files.taxCard) {
            taxCardUpload = await uploadVendorDocument(
              req.files.taxCard[0].buffer, 
              'taxCard', 
              vendorId
            );
            documentsToUpdate.taxCard = {
              url: taxCardUpload.secure_url,
              publicId: taxCardUpload.public_id
            };
          }

          // Upload company logo if provided
          if (req.files.companyLogo) {
            companyLogoUpload = await uploadVendorDocument(
              req.files.companyLogo[0].buffer, 
              'companyLogo', 
              vendorId
            );
            documentsToUpdate.companyLogo = {
              url: companyLogoUpload.secure_url,
              publicId: companyLogoUpload.public_id
            };
          }

          // Upload profile picture if provided
          if (req.files.profilePicture) {
            profilePictureUpload = await uploadVendorDocument(
              req.files.profilePicture[0].buffer, 
              'profilePicture', 
              vendorId
            );
            documentsToUpdate.profilePicture = {
              url: profilePictureUpload.secure_url,
              publicId: profilePictureUpload.public_id
            };
          }

          // Update user with uploaded documents
          if (Object.keys(documentsToUpdate).length > 0) {
            await updateVendorDocuments(vendorId, documentsToUpdate);
          }

        } catch (uploadError) {
          console.error('Error uploading vendor documents:', uploadError);
          // Don't fail the registration if file upload fails - user is already created
          console.log('Vendor registered successfully but document upload failed');
        }
      }

      return res.status(201).json({ 
        message: `${roleValue} registered successfully, please login.` 
      });
    }

    // For non-vendor roles, continue with existing logic
    const roleValue = normalizedRole.charAt(0).toUpperCase() + normalizedRole.slice(1);
    
    await createUser({ 
      email, 
      password: hashedPassword, 
      role: roleValue,
      firstName, 
      lastName, 
      universityId, 
      companyName 
    });

    return res.status(201).json({ 
      message: `${roleValue} registered successfully, please login.` 
    });

  } catch (err) {
    console.error('Signup error:', err);
    
    // Handle mongoose validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    // Handle duplicate key errors (unique constraint violations)
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      let message = 'This information is already registered';
      
      if (field === 'email') {
        message = 'Email already registered';
      } else if (field === 'universityId') {
        message = 'University ID already registered';
      }
      
      return res.status(409).json({ message });
    }
    
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

export const login = async (req, res) => {
  try {
    // Validate input
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ 
        message: errors[0],
        errors: errors
      });
    }

    const { email, password, rememberMe } = value;

    // Find user by email
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if user account is active
    if (user.status !== USER_STATUS.ACTIVE) {
      return res.status(403).json({ 
        message: 'Account is not active. Please contact support.' 
      });
    }

    // Generate JWT token
    const expiresIn = rememberMe 
      ? process.env.JWT_REMEMBER_ME_EXPIRES_IN 
      : process.env.JWT_EXPIRES_IN;
    
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn }
    );

    // Set httpOnly cookie with matching expiration
    const cookieExpiration = ms(expiresIn);

    // Set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      // In development, relax SameSite to 'lax' to improve cookie delivery across localhost/127.0.0.1
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: cookieExpiration
    });

    // Remove password from user object before sending
    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(200).json({
      message: 'Login successful',
      user: userResponse,
      // Expose JWT in response for clients that prefer Authorization header.
      // Note: Token is also set as httpOnly cookie for enhanced security.
      token
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

export const logout = async (req, res) => {
  try {
    // Clear the authentication cookie
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
    });

    return res.status(200).json({
      message: 'Logout successful'
    });

  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/**
 * Verify email using token from verification link
 * GET /api/auth/verify-email?token=<raw_token>
 */
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.redirect(`${process.env.CLIENT_URL}/login?verified=failed`);
    }

    // Hash the incoming token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find matching signup request
    const signupRequest = await findSignupRequest({
      verificationToken: hashedToken,
      verificationTokenExpires: { $gt: Date.now() },
      status: SIGNUP_REQUEST_STATUS.APPROVED
    });

    // Invalid or expired token
    if (!signupRequest) {
      return res.redirect(`${process.env.CLIENT_URL}/login?verified=failed`);
    }

    // Check if user already exists
    const existingUser = await findUserByEmail(signupRequest.email);
    if (existingUser) {
      // Mark request as verified and clear token
      await updateSignupRequest(signupRequest, {
        status: SIGNUP_REQUEST_STATUS.VERIFIED,
        verificationToken: null,
        verificationTokenExpires: null,
        verifiedAt: new Date()
      });

      return res.redirect(`${process.env.CLIENT_URL}/login?verified=exists`);
    }

    // Create the official User
    try {
      await createUser({
        email: signupRequest.email,
        password: signupRequest.password, // Already hashed
        firstName: signupRequest.firstName,
        lastName: signupRequest.lastName,
        universityId: signupRequest.universityId,
        role: signupRequest.assignedRole
      });

      // Update the signup request only after successful user creation
      await updateSignupRequest(signupRequest, {
        status: SIGNUP_REQUEST_STATUS.VERIFIED,
        verificationToken: null,
        verificationTokenExpires: null,
        verifiedAt: new Date()
      });

      // Redirect to login with success
      return res.redirect(`${process.env.CLIENT_URL}/login?verified=true`);

    } catch (createError) {
      // Handle duplicate key error (race condition where user was created between check and creation)
      if (createError.code === 11000) {
        console.log('User already exists (race condition), marking signup request as verified');
        
        // Mark request as verified since user exists
        await updateSignupRequest(signupRequest, {
          status: SIGNUP_REQUEST_STATUS.VERIFIED,
          verificationToken: null,
          verificationTokenExpires: null,
          verifiedAt: new Date()
        });

        return res.redirect(`${process.env.CLIENT_URL}/login?verified=exists`);
      }

      // Re-throw other errors
      throw createError;
    }

  } catch (err) {
    console.error('Verify email error:', err);
    return res.redirect(`${process.env.CLIENT_URL}/login?verified=failed`);
  }
};
