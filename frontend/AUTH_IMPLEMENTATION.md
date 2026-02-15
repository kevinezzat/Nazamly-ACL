# Authentication Implementation

This document describes the authentication system implementation for the Nazamly frontend application.

## Overview

The authentication system supports user signup and login with role-based access control. Three user roles are supported: **Student**, **Vendor**, and **Staff**.

## Features

- ✅ **Axios API Integration** - Centralized API client with interceptors
- ✅ **Role-Based Signup** - Dynamic forms based on user role
- ✅ **Form Validation** - Zod schemas matching backend requirements
- ✅ **Email Domain Validation** - Enforces university email domains
- ✅ **Error Handling** - Comprehensive error messages and toast notifications
- ✅ **Loading States** - Visual feedback during API calls
- ✅ **Responsive Design** - Glassmorphism UI matching login page

## File Structure

```
frontend/src/
├── services/
│   └── authService.js         # Authentication API calls
├── utils/
│   ├── api.js                 # Axios instance & interceptors
│   └── validators.js          # Zod validation schemas
├── components/
│   └── auth/
│       ├── LoginForm.jsx      # Login form component
│       └── SignupForm.jsx     # Signup form component
└── pages/
    ├── Login/
    │   ├── Login.jsx          # Login page
    │   └── Login.css          # Login styles
    └── Signup/
        └── Signup.jsx         # Signup page
```

## API Integration

### Axios Configuration (`utils/api.js`)

- **Base URL**: Configured via `VITE_API_URL` environment variable
- **Timeout**: 10 seconds
- **Request Interceptor**: Automatically adds JWT token from localStorage
- **Response Interceptor**: Handles common HTTP errors (401, 403, 404, 409, 500)

### Authentication Service (`services/authService.js`)

#### Methods

```javascript
// Signup methods
signupStudent(data)    // Student registration
signupVendor(data)     // Vendor registration  
signupStaff(data)      // Staff signup request (requires admin approval)

// Login/Logout
login(credentials)     // User login
logout()               // Clear session

// Utilities
getCurrentUser()       // Get user from localStorage
isAuthenticated()      // Check if user has valid token
```

## Validation Schemas

### Student Signup (`studentSignupSchema`)
```javascript
{
  email: string (must end with @student.guc.edu.eg),
  password: string (min 8 characters),
  firstName: string,
  lastName: string,
  universityId: string
}
```

### Vendor Signup (`vendorSignupSchema`)
```javascript
{
  email: string (valid email format),
  password: string (min 8 characters),
  companyName: string
}
```

### Staff Signup (`staffSignupSchema`)
```javascript
{
  email: string (must end with @guc.edu.eg),
  password: string (min 8 characters),
  firstName: string,
  lastName: string,
  universityId: string
}
```

## Components

### SignupForm Component

**Features:**
- Role selector (Student/Vendor/Staff)
- Dynamic fields based on selected role
- Real-time validation with Zod
- Loading states during submission
- Staff approval notice

**Props:**
- `onSubmit(role, userData)` - Callback when form is submitted
- `onSwitchToLogin()` - Callback to navigate to login page
- `compact` - Boolean for compact spacing

### Usage Flow

1. **User selects role** → Form fields update dynamically
2. **User fills form** → Client-side validation on blur
3. **User submits** → API call to appropriate endpoint
4. **Success** → Toast notification + redirect to login
5. **Error** → Display error message in toast

## API Responses

### Success

**Student/Vendor (201)**
```json
{
  "message": "Student registered successfully, please login."
}
```

**Staff (202)**
```json
{
  "message": "Signup request submitted, awaiting admin approval."
}
```

### Error Examples

**Invalid Email Domain (400)**
```json
{
  "message": "Students must use an email ending with @student.guc.edu.eg"
}
```

**Duplicate Email (409)**
```json
{
  "message": "Email already registered"
}
```

## Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:3000/api
```

## Testing

### Manual Testing Steps

1. **Student Signup**
   - Navigate to `/signup`
   - Select "Student" role
   - Enter email ending with `@student.guc.edu.eg`
   - Fill all required fields
   - Submit and verify success message
   - Check redirect to login page

2. **Vendor Signup**
   - Select "Vendor" role
   - Enter any valid email
   - Enter company name and password
   - Submit and verify success

3. **Staff Signup**
   - Select "Staff" role
   - Enter email ending with `@guc.edu.eg`
   - Fill all required fields
   - Submit and verify "awaiting approval" message

4. **Validation Testing**
   - Test invalid email formats
   - Test wrong email domains
   - Test short passwords (< 8 chars)
   - Test missing required fields

### Error Scenarios to Test

- Network error (stop backend)
- Duplicate email
- Invalid credentials
- Server error (500)

## Next Steps

- [ ] Implement login functionality
- [ ] Add "Forgot Password" flow
- [ ] Create protected route wrapper
- [ ] Add email verification for staff
- [ ] Implement JWT refresh token logic
- [ ] Add social login (Google/Apple)

## Notes

- **Staff accounts** require admin approval before login access
- **Passwords** are validated on client (min 8 chars) and hashed on backend
- **Email domains** are enforced for Student and Staff roles only
- **JWT tokens** are stored in localStorage (consider httpOnly cookies for production)
- All API errors show user-friendly toast notifications
