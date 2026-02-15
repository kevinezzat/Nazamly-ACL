# API Documentation

This document describes the REST API endpoints for the Nazamly backend application.

## Base URL
```
http://localhost:5000/api
```

## Authentication
Currently, the signup endpoint does not require authentication. Future authenticated endpoints will require a valid JWT token in the Authorization header.

---

## System Endpoints

### GET /health

Health check endpoint to verify the server is running.

**Endpoint:** `GET /health`

#### Authentication

**Required:** No  
**Access:** Public

#### Responses

##### Success Response (200 OK)

```json
{
  "status": "OK",
  "message": "Server is running",
  "timestamp": "2025-10-06T12:00:00.000Z"
}
```

#### Example Requests

##### Using curl
```bash
curl -X GET http://localhost:5000/health
```

##### Using browser
Simply visit `http://localhost:5000/health` in your web browser.

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Server is running normally |

#### Notes

- **Public Endpoint**: No authentication required
- **Monitoring**: Useful for uptime monitoring and health checks
- **Load Balancers**: Can be used by load balancers to check server health

---

## Authentication Endpoints

### POST /auth/signup

Creates a new user account or signup request based on the specified role. Different roles have different signup flows:
- **Student**: Email verification required before account creation
- **Staff**: Admin approval required, then email verification
- **Vendor**: Immediate account creation with optional document uploads (tax card and company logo)

**Endpoint:** `POST /api/auth/signup`

#### Content Type
- For Student and Staff: `application/json`
- For Vendor (with documents): `multipart/form-data`
- For Vendor (without documents): `application/json`

#### Request Body

The request body varies based on the role:

##### For Student Role
```json
{
  "role": "Student",
  "email": "student@student.guc.edu.eg",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe",
  "universityId": "12345"
}
```

##### For Vendor Role (with documents - multipart/form-data)
```javascript
// Form data fields:
role: "Vendor"
email: "contact@company.com"
password: "securePassword123"
companyName: "Tech Solutions Inc."

// Optional file uploads:
taxCard: [File] // PDF or image file (JPEG, PNG, GIF, WebP)
companyLogo: [File] // Image file (JPEG, PNG, GIF, WebP)
profilePicture: [File] // Image file (JPEG, PNG, GIF, WebP)
```

##### For Vendor Role (without documents - application/json)
```json
{
  "role": "Vendor",
  "email": "contact@company.com", 
  "password": "securePassword123",
  "companyName": "Tech Solutions Inc."
}
```

##### For Staff Role
```json
{
  "role": "Staff",
  "email": "staff@guc.edu.eg",
  "password": "securePassword123",
  "firstName": "Jane",
  "lastName": "Smith",
  "universityId": "67890"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `role` | string | ✅ | User role type | `Student`, `Vendor`, `Staff` (case-insensitive) |
| `email` | string | ✅ | User's email address | Must be valid email format. Students: @student.guc.edu.eg, Staff: @guc.edu.eg |
| `password` | string | ✅ | User's password | Required for all roles. Minimum 8 characters |
| `firstName` | string | ✅* | User's first name | Required for Student and Staff |
| `lastName` | string | ✅* | User's last name | Required for Student and Staff |
| `universityId` | string | ✅* | University ID | Required for Student and Staff |
| `companyName` | string | ✅* | Company name | Required for Vendor only |
| `taxCard` | file | ⭕ | Tax card document | Optional for Vendor. PDF or image format. Max 5MB |
| `companyLogo` | file | ⭕ | Company logo | Optional for Vendor. Image format only. Max 5MB |
| `profilePicture` | file | ⭕ | Profile picture | Optional for Vendor. Image format only. Max 5MB |

*Required fields vary by role (see role-specific examples above)

#### File Upload Requirements for Vendors (Optional)

- **Tax Card**: PDF or image file (JPEG, PNG, GIF, WebP), maximum 5MB
- **Company Logo**: Image file (JPEG, PNG, GIF, WebP), maximum 5MB  
- **Profile Picture**: Image file (JPEG, PNG, GIF, WebP), maximum 5MB

#### Responses

##### Success Responses

**Student Registration - Email Sent (201 Created)**
```json
{
  "message": "Registration successful! Please check your email to verify your account."
}
```

**Vendor Registration - Account Created (201 Created)**
```json
{
  "message": "Vendor registered successfully, please login."
}
```

**Staff Signup Request - Pending Approval (202 Accepted)**
```json
{
  "message": "Signup request submitted, awaiting admin approval."
}
```

##### Error Responses

**Missing Required Fields (400 Bad Request)**
```json
{
  "message": "Email is required"
}
```
```json
{
  "message": "Password is required"
}
```
```json
{
  "message": "First name is required"
}
```

**Invalid Email Format (400 Bad Request)**
```json
{
  "message": "Invalid email format"
}
```

**Invalid Email Domain (400 Bad Request)**
```json
{
  "message": "Students must use an email ending with @student.guc.edu.eg"
}
```
```json
{
  "message": "Staff must use an email ending with @guc.edu.eg"
}
```

**Invalid Password (400 Bad Request)**
```json
{
  "message": "Password must be at least 8 characters long"
}
```

**Missing Role (400 Bad Request)**
```json
{
  "message": "Role is required"
}
```

**Invalid Role (403 Forbidden)**
```json
{
  "message": "This role cannot be registered through public signup"
}
```

**Duplicate Email (409 Conflict)**
```json
{
  "message": "Email already registered"
}
```
```json
{
  "message": "A signup request with this email is already pending"
}
```

**Duplicate University ID (409 Conflict)**
```json
{
  "message": "University ID already registered"
}
```
```json
{
  "message": "A signup request with this University ID is already pending"
}
```

**Email Sending Failed (500 Internal Server Error)**
```json
{
  "message": "Failed to send verification email. Please try again later."
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation error message from database"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```
#### Behavior by Role

##### Student
- **Email Verification Required**: Account is NOT created immediately
- **Signup Request Created**: Creates an approved signup request with a verification token
- **Verification Email Sent**: User receives email with verification link (valid for 48 hours)
- **User Account Created**: Only after clicking verification link is the User account created
- **Database**: Creates entry in `signuprequests` collection with status `Approved`
- **Rollback on Email Failure**: If email fails to send, signup request is deleted
- **Login**: Can only login after email verification is complete

##### Vendor
- **Direct Registration**: Account is created immediately
- **No Verification Required**: Can login right after successful registration
- **Immediate Access**: Full access to vendor features immediately
- **Database**: Creates entry in `users` collection

##### Staff
- **Signup Request**: Creates a pending request for admin approval
- **Admin Approval Required**: Cannot proceed until approved by admin
- **Email Verification Required**: After admin approval, receives verification email
- **Two-Step Process**: Admin approval → Email verification → User created
- **Database**: Creates entry in `signuprequests` collection with status `Pending`
- **Login**: Can only login after both admin approval AND email verification

#### Example Requests

##### Student Registration
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "role": "Student",
    "email": "john.doe@university.edu",
    "password": "securePassword123",
    "firstName": "John",
    "lastName": "Doe",
    "universityId": "12345"
  }'
```

##### Vendor Registration
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "role": "Vendor",
    "email": "contact@techsolutions.com",
    "password": "securePassword123",
    "companyName": "Tech Solutions Inc."
  }'
```

##### Staff Signup Request
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "role": "Staff",
    "email": "jane.smith@university.edu",
    "password": "securePassword123",
    "firstName": "Jane",
    "lastName": "Smith",
    "universityId": "67890"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Student signup request created, verification email sent / Vendor registered successfully |
| 202 | Accepted - Staff signup request submitted, awaiting approval |
| 400 | Bad Request - Validation error (missing fields, invalid format, etc.) |
| 403 | Forbidden - Role cannot be registered through public signup |
| 409 | Conflict - Email/University ID already exists or pending signup request exists |
| 500 | Internal Server Error - Server-side error (e.g., email sending failed) |

#### Notes

- **Role Field**:
  - Role must be included in the request body
  - Valid values: `Student`, `Vendor`, `Staff`
  - Role is case-insensitive (automatically normalized to lowercase)
  - Only these three roles can signup through this endpoint
  - Other roles (Admin, EventOffice, TA, Professor) require admin creation
- **Email Validation**:
  - Must be a valid email format
  - Students must use emails ending with `@student.guc.edu.eg`
  - Staff must use emails ending with `@guc.edu.eg`
  - Vendors have no email domain restrictions
  - All email addresses are automatically converted to lowercase
  - Duplicate emails return 409 Conflict status
- **Password Requirements**:
  - Minimum 8 characters long
  - Required for all roles (Student, Vendor, Staff)
  - Hashed using bcrypt (10 salt rounds) before storage
- **University ID**:
  - Required for Student and Staff roles
  - Must be unique across users and pending signup requests
  - Duplicate university IDs return 409 Conflict status
- **Required Fields Validation**:
  - Each role has specific required fields
  - Missing fields return descriptive error messages
- **Email Verification (Student)**:
  - Verification link is valid for 48 hours
  - Token is cryptographically secure (64 hex characters)
  - Token is hashed (SHA-256) before storage
  - If email fails to send, the signup request is automatically deleted (rollback)
  - User must click verification link before they can login
- **Staff Signup Flow**:
  - Creates a pending request that requires admin approval
  - After admin approval, user receives verification email
  - Must verify email before account is created
  - Future roles (TA, Professor) are assigned by admin during approval process
- **Race Condition Handling**:
  - System handles multiple verification attempts gracefully
  - If user already exists during verification, marks request as verified
  - Prevents duplicate user creation errors

---

### POST /auth/login

Authenticates a user and establishes a session by setting an httpOnly cookie with a JWT token.

**Endpoint:** `POST /api/auth/login`

#### Request Body

```json
{
  "email": "user@student.guc.edu.eg",
  "password": "securePassword123",
  "rememberMe": false
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `email` | string | ✅ | User's email address | Must be a valid email format |
| `password` | string | ✅ | User's password | Plain text password |
| `rememberMe` | boolean | ❌ | Keep user logged in longer | Default: `false`. If `true`, session lasts 30 days; if `false`, 1 hour |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Login successful",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john.doe@student.guc.edu.eg",
    "role": "Student",
    "status": "Active",
    "firstName": "John",
    "lastName": "Doe",
    "universityId": "12345",
    "createdAt": "2025-10-04T10:30:00.000Z",
    "updatedAt": "2025-10-04T10:30:00.000Z"
  }
}
```

**Note:** The JWT token is set as an httpOnly cookie named `token`. The password field is excluded from the user object.

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Please provide a valid email address",
  "errors": ["Please provide a valid email address"]
}
```
```json
{
  "message": "Email is required",
  "errors": ["Email is required"]
}
```
```json
{
  "message": "Password is required",
  "errors": ["Password is required"]
}
```

**Invalid Credentials (401 Unauthorized)**
```json
{
  "message": "Invalid email or password"
}
```

**Inactive Account (403 Forbidden)**
```json
{
  "message": "Account is not active. Please contact support."
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Cookie Details

The endpoint sets an httpOnly cookie with the following properties:

| Property | Value | Description |
|----------|-------|-------------|
| `name` | `token` | Cookie name |
| `httpOnly` | `true` | Not accessible via JavaScript |
| `secure` | `true` (production only) | Only sent over HTTPS in production |
| `sameSite` | `strict` | CSRF protection |
| `maxAge` | `3600000` (1 hour) or `2592000000` (30 days) | Based on `rememberMe` flag |

#### JWT Token Payload

```json
{
  "userId": "507f1f77bcf86cd799439011",
  "role": "Student",
  "iat": 1696416600,
  "exp": 1696420200
}
```

#### Example Requests

##### Standard Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@student.guc.edu.eg",
    "password": "securePassword123"
  }'
```

##### Login with Remember Me
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "contact@techsolutions.com",
    "password": "securePassword123",
    "rememberMe": true
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Login successful, cookie set |
| 400 | Bad Request - Invalid input or validation error |
| 401 | Unauthorized - Invalid email or password |
| 403 | Forbidden - Account is not active |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Email Validation**:
  - Must be a valid email format
  - Email is automatically converted to lowercase for lookup
- **Password Verification**:
  - Password is compared with the hashed password stored in the database using bcrypt
- **Account Status**:
  - User account must have status `Active` to login
  - Staff users can only login if their signup request was approved and a user account was created
- **Session Management**:
  - JWT token is stored in an httpOnly cookie for security
  - Token contains only `userId` and `role` in the payload
  - Token expiration matches cookie expiration
- **Remember Me Feature**:
  - `false` or omitted: Token/cookie expires in 1 hour
  - `true`: Token/cookie expires in 30 days
- **Security**:
  - Cookies are httpOnly to prevent XSS attacks
  - Cookies use sameSite=strict to prevent CSRF attacks
  - Cookies are secure in production (HTTPS only)
  - Password is never returned in the response

---

### POST /auth/logout

Logs out the current user by clearing the authentication cookie.

**Endpoint:** `POST /api/auth/logout`

#### Request Body

No request body required.

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Logout successful"
}
```

##### Error Response

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Using curl
```bash
curl -X POST http://localhost:5000/api/auth/logout \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Postman
1. Create a new POST request
2. URL: `http://localhost:5000/api/auth/logout`
3. The cookie will be automatically included if you logged in previously in the same Postman session

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Logout successful, cookie cleared |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Cookie Clearing**:
  - Clears the `token` cookie from the client
  - Uses the same cookie options as login (httpOnly, secure, sameSite)
- **No Authentication Required**:
  - The endpoint doesn't verify if the user is logged in
  - It simply clears the cookie regardless of its validity
- **Client-Side**:
  - After logout, the client should redirect to the login page
  - Any subsequent requests requiring authentication will fail

---

### GET /auth/verify-email

Verifies a user's email using a secure token from the verification link. This is a public endpoint (no authentication required).

**Endpoint:** `GET /api/auth/verify-email`

#### Authentication

**Required:** No  
**Access:** Public (accessed via link in email)

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `token` | string | ✅ | Raw verification token (64 hex characters) |

#### Behavior

This endpoint does not return JSON. Instead, it redirects the user to the frontend with a query parameter indicating the result.

#### Redirect Scenarios

##### Success - User Created

**Condition:** Token valid, user doesn't exist yet  
**Redirect:** `{CLIENT_URL}/login?verified=true`

**Backend Actions:**
1. Validates and hashes the incoming token
2. Finds matching signup request (approved, not expired)
3. Creates new User with assigned role
4. Updates signup request status to `Verified`
5. Clears verification token fields
6. Records verification timestamp

##### User Already Exists

**Condition:** Token valid, but user with email already exists  
**Redirect:** `{CLIENT_URL}/login?verified=exists`

**Backend Actions:**
1. Validates token
2. Finds matching signup request
3. Detects existing user with same email
4. Updates signup request to `Verified` status
5. Clears token (prevents reuse)

##### Invalid or Expired Token

**Condition:** Token invalid, expired, or already used  
**Redirect:** `{CLIENT_URL}/login?verified=failed`

**Possible Causes:**
- Token doesn't exist in database
- Token has expired (48 hours passed)
- Signup request not in `Approved` status
- Token already used for verification

##### Error During Processing

**Condition:** Server error or unexpected exception  
**Redirect:** `{CLIENT_URL}/login?verified=failed`

#### Example Requests

##### Typical verification link (sent via email)
```
http://localhost:5000/api/auth/verify-email?token=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2
```

##### Using curl (for testing)
```bash
curl -X GET "http://localhost:5000/api/auth/verify-email?token=YOUR_TOKEN_HERE" \
  -L  # Follow redirects
```

#### Frontend Query Parameters

The frontend should handle these query parameters on the login page:

| Parameter Value | Meaning | Suggested UI Message |
|-----------------|---------|---------------------|
| `verified=true` | Success - account created | "Email verified successfully! Please login with your credentials." |
| `verified=exists` | User already exists | "This account already exists. Please login." |
| `verified=failed` | Verification failed | "Verification link is invalid or expired. Please contact support." |

---

## Notification Endpoints

### GET /notifications

Retrieves a paginated list of notifications for the authenticated user with optional filtering.

**Endpoint:** `GET /api/notifications`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `page` | integer | ❌ | 1 | Page number for pagination | Min: 1 |
| `limit` | integer | ❌ | 20 | Number of notifications per page | Min: 1, Max: 100 |
| `unreadOnly` | boolean | ❌ | false | Filter to show only unread notifications | `true`, `false` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Notifications retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "recipient": "507f1f77bcf86cd799439012",
      "type": "workshop_submission",
      "message": "John Doe submitted a workshop \"React Advanced\" for review",
      "relatedEvent": {
        "_id": "507f1f77bcf86cd799439013",
        "name": "React Advanced",
        "type": "Workshop",
        "startDate": "2025-12-01T10:00:00.000Z"
      },
      "relatedUser": {
        "_id": "507f1f77bcf86cd799439014",
        "firstName": "John",
        "lastName": "Doe"
      },
      "read": false,
      "createdAt": "2025-11-22T10:30:00.000Z",
      "updatedAt": "2025-11-22T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 15,
    "pages": 1
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid query parameters",
  "errors": ["Page must be greater than 0"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching notifications"
}
```

#### Example Requests

##### Get all notifications (default)
```bash
curl -X GET http://localhost:5000/api/notifications \
  -H "Cookie: token=<your-jwt-token>"
```

##### Get unread notifications only
```bash
curl -X GET "http://localhost:5000/api/notifications?unreadOnly=true" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Get paginated notifications
```bash
curl -X GET "http://localhost:5000/api/notifications?page=2&limit=10" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Notifications retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

---

### GET /notifications/unread-count

Gets the count of unread notifications for the authenticated user.

**Endpoint:** `GET /api/notifications/unread-count`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "unreadCount": 5
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching unread count"
}
```

#### Example Requests

```bash
curl -X GET http://localhost:5000/api/notifications/unread-count \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Unread count retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- Useful for displaying notification badges in UI
- Count excludes soft-deleted notifications
- Very fast query due to indexed fields

---

### PATCH /notifications/:id/read

Marks a specific notification as read for the authenticated user.

**Endpoint:** `PATCH /api/notifications/:id/read`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the notification |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Notification marked as read",
  "notification": {
    "_id": "507f1f77bcf86cd799439011",
    "recipient": "507f1f77bcf86cd799439012",
    "type": "event_published",
    "message": "Your workshop \"React Advanced\" has been approved and published",
    "read": true,
    "createdAt": "2025-11-22T10:30:00.000Z",
    "updatedAt": "2025-11-22T11:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid notification ID"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Notification not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while updating notification"
}
```

#### Example Requests

```bash
curl -X PATCH http://localhost:5000/api/notifications/507f1f77bcf86cd799439011/read \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Notification marked as read |
| 400 | Bad Request - Invalid notification ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 404 | Not Found - Notification does not exist or not owned by user |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- Users can only mark their own notifications as read
- If notification is already read, operation is idempotent (no error)
- Updates the `updatedAt` timestamp

---

### PATCH /notifications/read-all

Marks all notifications as read for the authenticated user.

**Endpoint:** `PATCH /api/notifications/read-all`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "All notifications marked as read",
  "modifiedCount": 8
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while updating notifications"
}
```

#### Example Requests

```bash
curl -X PATCH http://localhost:5000/api/notifications/read-all \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - All notifications marked as read |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- Bulk operation for marking all unread notifications as read
- `modifiedCount` indicates how many notifications were updated
- Excludes soft-deleted notifications
- Useful for "Mark all as read" button in UI

---

### DELETE /notifications/:id

Deletes (soft delete) a specific notification for the authenticated user.

**Endpoint:** `DELETE /api/notifications/:id`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the notification |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Notification deleted successfully"
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid notification ID"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Notification not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while deleting notification"
}
```

#### Example Requests

```bash
curl -X DELETE http://localhost:5000/api/notifications/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Notification deleted successfully |
| 400 | Bad Request - Invalid notification ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 404 | Not Found - Notification does not exist or not owned by user |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- Soft delete operation (sets `deletedAt` timestamp)
- Users can only delete their own notifications
- Deleted notifications are excluded from future queries
- Maintains audit trail and data integrity

---

### DELETE /notifications

Deletes (soft delete) all notifications for the authenticated user.

**Endpoint:** `DELETE /api/notifications`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "All notifications deleted successfully",
  "deletedCount": 12
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while deleting notifications"
}
```

#### Example Requests

```bash
curl -X DELETE http://localhost:5000/api/notifications \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - All notifications deleted successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- Bulk soft delete operation
- `deletedCount` indicates how many notifications were deleted
- Useful for "Clear all notifications" feature
- Does not affect already deleted notifications
- Maintains audit trail

---

## Admin Endpoints

### POST /admin/administrators

Creates a new Admin or EventOffice user. Only accessible by Admin users.

**Endpoint:** `POST /api/admin/administrators`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "adminName": "John Doe",
  "email": "admin@example.com",
  "password": "SecurePassword123",
  "role": "admin"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `adminName` | string | ✅ | Name of the admin user | Any string |
| `email` | string | ✅ | User's email address | Valid email format |
| `password` | string | ✅ | User's password | Min 8 characters |
| `role` | string | ✅ | User role | `admin`, `eventoffice` (case-insensitive) |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Admin user created successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "admin@example.com",
    "role": "Admin",
    "adminName": "John Doe",
    "status": "Active",
    "createdAt": "2025-10-05T10:30:00.000Z",
    "updatedAt": "2025-10-05T10:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid role. Only Admin and EventOffice roles can be created through this endpoint."
}
```
```json
{
  "message": "Admin name is required",
  "errors": ["Admin name is required"]
}
```
```json
{
  "message": "Password must be at least 8 characters long",
  "errors": ["Password must be at least 8 characters long"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: EventOffice"
}
```

**Duplicate Email (409 Conflict)**
```json
{
  "message": "Email already registered"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Create Admin user
```bash
curl -X POST http://localhost:5000/api/admin/administrators \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "adminName": "John Doe",
    "email": "admin@example.com",
    "password": "SecurePassword123",
    "role": "admin"
  }'
```

##### Create EventOffice user
```bash
curl -X POST http://localhost:5000/api/admin/administrators \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "adminName": "Jane Smith",
    "email": "eventoffice@example.com",
    "password": "SecurePassword123",
    "role": "eventoffice"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Admin/EventOffice user created successfully |
| 400 | Bad Request - Validation error or invalid role |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin) |
| 409 | Conflict - Email already exists |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only Admin users can create other Admin or EventOffice users
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Role Validation**:
  - Only `admin` and `eventoffice` roles can be created through this endpoint
  - Role values are case-insensitive (converted to proper case internally)
  - Attempting to create other roles (Student, Vendor, etc.) returns 400 error
- **Email Uniqueness**:
  - Email must be unique across all users
  - Duplicate emails return 409 Conflict
  - Email is automatically converted to lowercase
- **Password Security**:
  - Password is hashed using bcrypt before storage
  - Minimum length enforced by validation schema
  - Password is never returned in responses
- **User Status**:
  - New users are created with status `Active` by default
  - Users can login immediately after creation

---

### DELETE /admin/:userId

Deletes (soft delete) an Admin or EventOffice user. Only accessible by Admin users. Admins cannot delete their own account.

**Endpoint:** `DELETE /api/admin/:userId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Admin user deleted successfully",
  "deletedUser": {
    "id": "507f1f77bcf86cd799439011",
    "email": "admin@example.com",
    "role": "Admin",
    "adminName": "John Doe"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid user ID format"
}
```
```json
{
  "message": "Only Admin and EventOffice users can be deleted through this endpoint"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```
```json
{
  "message": "You cannot delete your own account"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Delete admin user
```bash
curl -X DELETE http://localhost:5000/api/admin/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X DELETE http://localhost:5000/api/admin/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User deleted successfully |
| 400 | Bad Request - Invalid user ID or role |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - Cannot delete own account |
| 404 | Not Found - User not found |
| 500 | Internal Server Error - Server-side error occurred |

---

### PATCH /admin/users/:userId/block

Block a user to prevent them from accessing the system (Requirement 19). Only accessible by Admin users.

**Endpoint:** `PATCH /api/admin/users/:userId/block`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to block |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "User blocked successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "student@student.guc.edu.eg",
    "role": "Student",
    "status": "Blocked",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

##### Error Responses

**Invalid User ID (400 Bad Request)**
```json
{
  "message": "Invalid user ID format"
}
```

**Already Blocked (400 Bad Request)**
```json
{
  "message": "User is already blocked"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

```bash
# Block a user
curl -X PATCH http://localhost:5000/api/admin/users/507f1f77bcf86cd799439011/block \
  -H "Cookie: token=<admin-jwt-token>"
```

```bash
# Using Authorization header
curl -X PATCH http://localhost:5000/api/admin/users/507f1f77bcf86cd799439011/block \
  -H "Authorization: Bearer <admin-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User blocked successfully |
| 400 | Bad Request - Invalid user ID or already blocked |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not an admin |
| 404 | Not Found - User not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Blocking Behavior

**When a user is blocked:**
1. Their `status` is set to `Blocked`
2. They cannot log in (login will return 403 error)
3. Existing sessions are blocked (authenticate middleware returns 403)
4. All API requests with their token will be rejected
5. Error message: "Your account has been blocked. Please contact support."

**Use Cases:**
- Violating community guidelines
- Posting inappropriate content
- Spam or abusive behavior
- Security concerns
- Terms of service violations

---

### PATCH /admin/users/:userId/unblock

Unblock a previously blocked user to restore their access (Requirement 19). Only accessible by Admin users.

**Endpoint:** `PATCH /api/admin/users/:userId/unblock`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to unblock |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "User unblocked successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "student@student.guc.edu.eg",
    "role": "Student",
    "status": "Active",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

##### Error Responses

**Invalid User ID (400 Bad Request)**
```json
{
  "message": "Invalid user ID format"
}
```

**Not Blocked (400 Bad Request)**
```json
{
  "message": "User is not blocked"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

```bash
# Unblock a user
curl -X PATCH http://localhost:5000/api/admin/users/507f1f77bcf86cd799439011/unblock \
  -H "Cookie: token=<admin-jwt-token>"
```

```bash
# Using Authorization header
curl -X PATCH http://localhost:5000/api/admin/users/507f1f77bcf86cd799439011/unblock \
  -H "Authorization: Bearer <admin-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User unblocked successfully |
| 400 | Bad Request - Invalid user ID or user not blocked |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not an admin |
| 404 | Not Found - User not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Unblocking Behavior

**When a user is unblocked:**
1. Their `status` is set to `Active`
2. They can log in again
3. They can access all endpoints based on their role
4. Previous block reason is not stored (consider adding this if needed)

**Use Cases:**
- User appealed successfully
- Mistaken block
- Time-based restriction expired
- User agreed to follow guidelines

#### Notes

- **Admin Only**: Only admins can block/unblock users
- **Instant Effect**: Changes take effect immediately
- **No History**: Block/unblock history is not tracked (consider adding audit log)
- **All Roles**: Can block any user role (Student, Staff, TA, Professor, Vendor)
- **Cannot Block Self**: Admins cannot block themselves (would need to check this)
- **Persistent**: Block persists until explicitly unblocked

---

### DELETE /admin/:userId#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User deleted successfully |
| 400 | Bad Request - Invalid user ID format or invalid role |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User not authorized or attempting self-deletion |
| 404 | Not Found - User with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only Admin users can delete Admin or EventOffice users
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Self-Deletion Protection**:
  - Admins cannot delete their own account
  - Attempting self-deletion returns 403 Forbidden
  - Prevents accidental lockout from the system
- **Role Restriction**:
  - Only users with `Admin` or `EventOffice` roles can be deleted
  - Attempting to delete users with other roles returns 400 error
  - Use appropriate endpoints for managing other user types
- **Soft Delete**:
  - User is soft deleted (not permanently removed)
  - Sets `deletedAt` timestamp on the user document
  - Soft-deleted users are excluded from queries
  - Can be restored if needed (requires separate restore endpoint)
  - Maintains data integrity and audit trail
- **User ID Validation**:
  - User ID must be a valid MongoDB ObjectId
  - Invalid formats return 400 error with descriptive message

---

### GET /admin/signup-requests

Retrieves a paginated list of signup requests with optional filtering and searching. Only accessible by Admin users.

**Endpoint:** `GET /api/admin/signup-requests`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `page` | integer | ❌ | 1 | Page number for pagination | Min: 1 |
| `limit` | integer | ❌ | 10 | Number of requests per page | Min: 1, Max: 100 |
| `status` | string | ❌ | - | Filter by request status | `Pending`, `Approved`, `Rejected`, `Verified` |
| `search` | string | ❌ | - | Search by email, first name, or last name (partial match, case-insensitive) | Any string |

#### Responses

##### Success Response (200 OK)

```json
{
  "requests": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "email": "jane.smith@guc.edu.eg",
      "firstName": "Jane",
      "lastName": "Smith",
      "universityId": "67890",
      "status": "Pending",
      "reviewedBy": null,
      "reviewedAt": null,
      "createdAt": "2025-10-04T14:30:00.000Z",
      "updatedAt": "2025-10-04T14:30:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439022",
      "email": "john.doe@guc.edu.eg",
      "firstName": "John",
      "lastName": "Doe",
      "universityId": "12345",
      "status": "Approved",
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439020",
        "email": "admin@guc.edu.eg",
        "role": "Admin"
      },
      "reviewedAt": "2025-10-05T10:00:00.000Z",
      "createdAt": "2025-10-03T08:15:00.000Z",
      "updatedAt": "2025-10-05T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalCount": 25,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "requests": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalCount": 0,
    "totalPages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Page must be greater than 0",
  "errors": ["Page must be greater than 0"]
}
```
```json
{
  "message": "Limit must not exceed 100",
  "errors": ["Limit must not exceed 100"]
}
```
```json
{
  "message": "Status must be one of: Pending, Approved, Rejected, Verified",
  "errors": ["Status must be one of: Pending, Approved, Rejected, Verified"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: EventOffice"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get all requests (default pagination)
```bash
curl -X GET http://localhost:5000/api/admin/signup-requests \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by pending status
```bash
curl -X GET "http://localhost:5000/api/admin/signup-requests?status=Pending" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Search by email
```bash
curl -X GET "http://localhost:5000/api/admin/signup-requests?search=john" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Search by name
```bash
curl -X GET "http://localhost:5000/api/admin/signup-requests?search=smith" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter and paginate
```bash
curl -X GET "http://localhost:5000/api/admin/signup-requests?status=Approved&page=2&limit=20" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Combined filters
```bash
curl -X GET "http://localhost:5000/api/admin/signup-requests?status=Pending&search=guc&page=1&limit=15" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Requests retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only Admin users can view signup requests
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Pagination**:
  - Default page size is 10 requests
  - Maximum page size is 100 requests
  - Results are sorted by creation date (most recent first)
  - Pagination metadata includes total count, pages, and navigation flags
- **Search Functionality**:
  - Searches across email, firstName, and lastName fields simultaneously
  - Case-insensitive partial matching using regex
  - Examples:
    - `?search=john` finds "john@guc.edu.eg", "John Doe", "Johnson"
    - `?search=smith` finds "smith@example.com", "John Smith"
- **Status Filtering**:
  - Valid statuses: `Pending`, `Approved`, `Rejected`, `Verified`
  - Case-sensitive matching
  - Returns 400 error for invalid status values
- **Reviewer Information**:
  - `reviewedBy` field is populated with admin user details (email and role)
  - Only includes email and role fields for security
  - `null` if request hasn't been reviewed yet
- **Security**:
  - Password field is excluded from all responses
  - Only Admin role can access this endpoint
- **Soft Delete**:
  - Soft-deleted signup requests are automatically excluded from results
- **Empty Results**:
  - Returns 200 OK with empty array if no requests match the filters
  - Not treated as an error condition

---

### PATCH /admin/signup-requests/:id

Updates a signup request status (approve or reject). When approving, assigns a role and sends a verification email. When rejecting, updates the status without sending email. Only accessible by Admin users.

**Endpoint:** `PATCH /api/admin/signup-requests/:id`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the signup request to update |

#### Request Body

**For Approval:**
```json
{
  "status": "approved",
  "assignedRole": "TA"
}
```

**For Rejection:**
```json
{
  "status": "rejected"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `status` | string | ✅ | Action to take on the signup request | `approved`, `rejected` (case-insensitive) |
| `assignedRole` | string | ✅* | Role to assign to the user | `TA`, `Professor`, `Staff` (required only when status is `approved`) |

#### Responses

##### Success Response - Approved (200 OK)

```json
{
  "message": "Verification email sent successfully"
}
```

##### Success Response - Rejected (200 OK)

```json
{
  "message": "Signup request rejected successfully",
  "request": {
    "id": "507f1f77bcf86cd799439021",
    "email": "john.doe@guc.edu.eg",
    "status": "Rejected"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Status is required"
}
```
```json
{
  "message": "Status must be either \"approved\" or \"rejected\""
}
```
```json
{
  "message": "Assigned role is required when approving a signup request"
}
```
```json
{
  "message": "Role must be one of: TA, Professor, Staff"
}
```
```json
{
  "message": "Signup request has already been processed"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: EventOffice"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Signup request not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Approve and assign TA role
```bash
curl -X PATCH http://localhost:5000/api/admin/signup-requests/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "approved",
    "assignedRole": "TA"
  }'
```

##### Approve and assign Professor role
```bash
curl -X PATCH http://localhost:5000/api/admin/signup-requests/507f1f77bcf86cd799439022 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "status": "approved",
    "assignedRole": "Professor"
  }'
```

##### Reject a signup request
```bash
curl -X PATCH http://localhost:5000/api/admin/signup-requests/507f1f77bcf86cd799439023 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "rejected"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Verification email sent successfully |
| 400 | Bad Request - Invalid role, missing field, or already processed |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin) |
| 404 | Not Found - Signup request with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Workflow

**For Approval:**
1. **Admin reviews signup request** - Views pending requests via `GET /api/admin/signup-requests`
2. **Admin approves and assigns role** - Calls this endpoint with status `approved` and the desired role
3. **System generates token** - Creates a secure random 32-byte cryptographic token
4. **Token stored securely** - Hashed token (SHA-256) stored in database with 48-hour expiration
5. **Email sent** - User receives verification email with secure link
6. **Request updated** - Status changed to `Approved`, admin and timestamp recorded

**For Rejection:**
1. **Admin reviews signup request** - Views pending requests via `GET /api/admin/signup-requests`
2. **Admin rejects request** - Calls this endpoint with status `rejected`
3. **Request updated** - Status changed to `Rejected`, admin and timestamp recorded
4. **No email sent** - User is not notified (could be implemented separately)

#### Email Content

The verification email contains:
- Personalized greeting with user's first name
- Explanation that account was approved by admin
- Secure verification link with one-time token
- Link expiration notice (48 hours)
- Professional HTML formatting

**Email Subject:** `Verify your Nazamly account`

**Verification Link Format:** `{API_URL}/api/auth/verify-email?token={rawToken}`

#### Notes

- **Authentication**:
  - Only Admin users can update signup requests
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Status Values**:
  - `approved` - Approves the request, assigns role, and sends verification email
  - `rejected` - Rejects the request without sending email
  - Status is case-insensitive (converted to proper case internally)
- **Allowed Roles** (for approval):
  - Only `TA`, `Professor`, and `Staff` roles can be assigned
  - These are academic roles that require admin approval
  - Other roles (Student, Vendor) use direct signup
- **Request Status**:
  - Only requests with status `Pending` can be updated
  - Attempting to update already processed requests returns 400 error
- **Rejection Behavior**:
  - When rejecting, `assignedRole` is not required and will be ignored if provided
  - Rejection updates the database but does not send any email
  - Future enhancement could include sending a rejection notification email
- **Token Security**:
  - Uses cryptographic random token (not JWT)
  - 32-byte random token generated using `crypto.randomBytes()`
  - Hashed with SHA-256 before storage
  - One-time use only
  - 48-hour expiration
  - Token cleared after successful verification
- **Admin Tracking**:
  - `reviewedBy` field set to admin's user ID
  - `reviewedAt` timestamp recorded
  - Provides audit trail for accountability
- **SMTP Configuration**:
  - Uses environment variables for SMTP settings
  - Default configuration: Ethereal email for development
  - Production should use actual SMTP credentials

---

### GET /admin/vendor-applications

Retrieve vendor booth/bazaar participation requests. This endpoint is intended for admin users only and supports filtering by vendor, status, and type. Each application includes an `isLocked` field indicating whether it is currently in an active poll and cannot be modified.

**Endpoint:** `GET /api/admin/vendor-applications`

#### Authentication

**Required:** Yes
**Access:** Admin and EventOffice roles (use a valid JWT for a user with role `Admin` or `EventOffice`; the application also supports httpOnly cookie `token` for session based auth)

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `vendor` | string | No | Optional vendor ObjectId (24 hex). If provided, only applications submitted by this vendor are returned. |
| `status` | string | No | Filter by application status: `pending`, `approved`, or `rejected` |
| `type` | string | No | Filter by application type: `bazaar` (event-based booths) or `platform` (platform booths) |
| `page` | integer | No | Page number (default: 1) |
| `limit` | integer | No | Items per page (default: 10) |

#### Success Response (200 OK)

```json
{
  "applications": [
    {
      "_id": "64f0c8e2a1b2c3d4e5f6a7b8",
      "vendor": {
        "_id": "60d5f483b60a2c1f8c9e4d1a",
        "firstName": "Alice",
        "lastName": "Vendor",
        "CompanyName": "Alice Co.",
        "email": "alice@company.com"
      },
      "event": {
        "_id": "60d61123b60a2c1f8c9e4d2b",
        "name": "Campus Bazaar",
        "startDate": "2025-11-01T09:00:00.000Z",
        "endDate": "2025-11-01T17:00:00.000Z",
        "location": "Main Hall"
      },
      "boothSize": "3x3m",
      "attendees": [{ "name": "Alice", "email": "alice@company.com" }],
      "status": "pending",
      "submittedAt": "2025-10-09T08:12:34.000Z",
      "isLocked": true
    }
  ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "pages": 5
  }
}
```

#### Error Responses

**Invalid vendor id (400 Bad Request)**

```json
{
  "message": "Vendor ID must be a valid hexadecimal string"
}
```

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Admin access required"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get all applications (default pagination)
```bash
curl -X GET "http://localhost:5000/api/admin/vendor-applications" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>"
```

##### Filter by vendor
```bash
curl -X GET "http://localhost:5000/api/admin/vendor-applications?vendor=60d5f483b60a2c1f8c9e4d1a&page=1&limit=10" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>"
```

##### Filter by status
```bash
curl -X GET "http://localhost:5000/api/admin/vendor-applications?status=pending" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by type
```bash
curl -X GET "http://localhost:5000/api/admin/vendor-applications?type=bazaar" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>"
```

##### Combined filters
```bash
curl -X GET "http://localhost:5000/api/admin/vendor-applications?status=pending&type=platform&page=1&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Notes
- **Filtering**: 
  - The `vendor` parameter filters by vendor ID
  - The `status` parameter filters by application status (`pending`, `approved`, `rejected`)
  - The `type` parameter filters by type: `bazaar` for event-based booths, `platform` for platform booths
  - All filters can be combined
- **Locked Status**:
  - Each application includes an `isLocked` boolean field
  - An application is locked if it's currently included in an active poll
  - Locked applications cannot have their status changed until the poll is closed
  - Use this field to disable UI controls for locked applications
- **Pagination**: Results are paginated. Use `page` and `limit` to navigate.
- **Population**: The returned `applications` include populated `vendor` and `event` fields when available.
- **Access**: Both `Admin` and `EventOffice` users may access this endpoint. EventOffice users have the same read access for vendor applications as Admins.

---

### PATCH /admin/vendor-applications/:id/status

Change the status of a BoothApplication to `approved` or `rejected`. Only Admin users are allowed to perform this action. Applications that are locked (currently in an active poll) cannot have their status changed.

**Endpoint:** `PATCH /api/admin/vendor-applications/:id/status`

#### Authentication

**Required:** Yes
**Access:** Admin only

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | BoothApplication ObjectId (24 hex) |

#### Request Body

```json
{
  "status": "approved"  // or "rejected"
}
```

#### Success Response (200 OK)

```json
{
  "message": "Application status updated",
  "application": {
    "_id": "64f0c8e2a1b2c3d4e5f6a7b8",
    "vendor": { /* populated vendor */ },
    "status": "approved",
    "reviewedBy": { /* admin who reviewed */ },
    "reviewedAt": "2025-10-09T09:00:00.000Z"
  }
}
```

#### Error Responses

**Invalid application id (400 Bad Request)**

```json
{
  "message": "Application ID must be a valid hexadecimal string"
}
```

**Invalid status value (400 Bad Request)**

```json
{
  "message": "Status must be one of: approved, accepted, rejected"
}
```

**Already processed (400 Bad Request)**

```json
{
  "message": "Application has already been processed"
}
```

**Application locked in active poll (403 Forbidden)**

```json
{
  "message": "Cannot change status: Application is currently in an active poll (Spring Vendor Selection)"
}
```

**Not found (404 Not Found)**

```json
{
  "message": "Booth application not found"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: <role>"
}
```

#### Example Requests

##### Approve an application
```bash
curl -X PATCH "http://localhost:5000/api/admin/vendor-applications/64f0c8e2a1b2c3d4e5f6a7b8/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>" \
  -d '{ "status": "approved" }'
```

##### Reject an application
```bash
curl -X PATCH "http://localhost:5000/api/admin/vendor-applications/64f0c8e2a1b2c3d4e5f6a7b8/status" \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{ "status": "rejected" }'
```

#### Notes
- **Locked Applications**: 
  - Applications that are currently included in an active poll cannot have their status changed
  - Attempting to change a locked application returns 403 Forbidden with the poll title
  - Wait for the poll to close before changing the application status
- **Auto-Creation of Booth Events**:
  - When approving a platform application (no event attached), a Booth event is automatically created
  - The booth event uses the vendor's company name and requested setup details
- **Status Changes**:
  - Only applications with status `pending` can be updated
  - Once approved or rejected, applications cannot be re-processed

---

### GET /admin/documents/vendors

Retrieve all vendor documents for viewing and downloading. This endpoint allows Admin and EventsOffice users to access uploaded vendor documents including tax cards, company logos, and profile pictures. Only vendors who have uploaded at least one document will be included in the response.

**Endpoint:** `GET /api/admin/documents/vendors`

#### Authentication

**Required:** Yes  
**Access:** Admin and EventsOffice roles (use a valid JWT for a user with role `Admin` or `EventOffice`)

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Vendor documents retrieved successfully",
  "data": [
    {
      "vendorId": "60d5f483b60a2c1f8c9e4d1a",
      "email": "vendor@company.com",
      "companyName": "Tech Solutions Inc.",
      "documents": {
        "taxCard": {
          "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/tax-cards/abc123.pdf",
          "publicId": "tax-cards/abc123"
        },
        "companyLogo": {
          "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/company-logos/def456.png",
          "publicId": "company-logos/def456"
        },
        "profilePicture": {
          "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/profile-pictures/ghi789.jpg",
          "publicId": "profile-pictures/ghi789"
        }
      }
    },
    {
      "vendorId": "60d5f483b60a2c1f8c9e4d2b",
      "email": "another@vendor.com",
      "companyName": "Craft Creations LLC",
      "documents": {
        "taxCard": {
          "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/tax-cards/xyz123.pdf",
          "publicId": "tax-cards/xyz123"
        },
        "companyLogo": {
          "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/company-logos/uvw456.png",
          "publicId": "company-logos/uvw456"
        }
      }
    }
  ],
  "total": 2
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: Only Admin and EventOffice can access vendor documents"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Error retrieving vendor documents",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get all vendor documents
```bash
curl -X GET "http://localhost:5000/api/admin/documents/vendors" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>"
```

##### Using cookie authentication
```bash
curl -X GET "http://localhost:5000/api/admin/documents/vendors" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Documents retrieved successfully |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Access Control**:
  - Only Admin and EventsOffice users can access this endpoint
  - Vendors cannot use this endpoint to view other vendors' documents
- **Filtering**:
  - Only vendors who have uploaded at least one document are included
  - If a vendor has no documents, they won't appear in the response
  - Individual documents (taxCard, companyLogo, profilePicture) are only included if they exist
- **Document URLs**:
  - All document URLs are hosted on Cloudinary
  - URLs are publicly accessible for viewing/downloading once retrieved
  - URLs include version timestamps to prevent caching issues
- **Use Cases**:
  - EventsOffice reviewing vendor legitimacy before approving booth applications
  - Admin verifying tax compliance and business registration
  - Downloading documents for record-keeping or audit purposes
- **Document Types**:
  - **taxCard**: Business tax registration document (required during vendor signup)
  - **companyLogo**: Company logo image (required during vendor signup)
  - **profilePicture**: Vendor profile picture (optional)
- **Performance**:
  - Uses lean queries for better performance
  - Only essential fields are selected from the database
  - No pagination currently implemented (assumes manageable number of vendors)

---

### GET /admin/documents/booth-applications

Retrieve all booth application attendee ID documents for viewing and downloading. This endpoint allows Admin and EventsOffice users to access ID documents uploaded by vendors for their booth attendees. Only applications with at least one attendee ID document will be included in the response.

**Endpoint:** `GET /api/admin/documents/booth-applications`

#### Authentication

**Required:** Yes  
**Access:** Admin and EventsOffice roles (use a valid JWT for a user with role `Admin` or `EventOffice`)

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Booth application documents retrieved successfully",
  "data": [
    {
      "applicationId": "64f0c8e2a1b2c3d4e5f6a7b8",
      "vendor": {
        "vendorId": "60d5f483b60a2c1f8c9e4d1a",
        "companyName": "Tech Solutions Inc.",
        "email": "vendor@company.com"
      },
      "event": {
        "eventId": "60d61123b60a2c1f8c9e4d2b",
        "name": "Spring Bazaar 2025",
        "startDate": "2025-11-10T09:00:00.000Z"
      },
      "status": "pending",
      "submittedAt": "2025-10-09T08:12:34.000Z",
      "attendees": [
        {
          "name": "John Smith",
          "email": "john@company.com",
          "idDocument": {
            "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/attendee-ids/abc123.jpg",
            "publicId": "attendee-ids/abc123"
          }
        },
        {
          "name": "Jane Doe",
          "email": "jane@company.com",
          "idDocument": {
            "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/attendee-ids/def456.jpg",
            "publicId": "attendee-ids/def456"
          }
        }
      ]
    },
    {
      "applicationId": "64f0c8e2a1b2c3d4e5f6a7c9",
      "vendor": {
        "vendorId": "60d5f483b60a2c1f8c9e4d2b",
        "companyName": "Craft Creations LLC",
        "email": "another@vendor.com"
      },
      "event": {
        "eventId": "60d61123b60a2c1f8c9e4d3c",
        "name": "Winter Market",
        "startDate": "2025-12-15T10:00:00.000Z"
      },
      "status": "approved",
      "submittedAt": "2025-10-08T14:20:15.000Z",
      "attendees": [
        {
          "name": "Alice Johnson",
          "email": "alice@craftcreations.com",
          "idDocument": {
            "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/attendee-ids/ghi789.pdf",
            "publicId": "attendee-ids/ghi789"
          }
        }
      ]
    }
  ],
  "total": 2
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: Only Admin and EventOffice can access booth application documents"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Error retrieving booth application documents",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get all booth application documents
```bash
curl -X GET "http://localhost:5000/api/admin/documents/booth-applications" \
  -H "Authorization: Bearer <ADMIN_OR_EVENTOFFICE_JWT_TOKEN>"
```

##### Using cookie authentication
```bash
curl -X GET "http://localhost:5000/api/admin/documents/booth-applications" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Documents retrieved successfully |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Access Control**:
  - Only Admin and EventsOffice users can access this endpoint
  - Vendors cannot use this endpoint to view other vendors' attendee documents
- **Filtering**:
  - Only applications with at least one attendee who has uploaded an ID document are included
  - If an application has no attendee documents, it won't appear in the response
  - Only attendees with uploaded ID documents are included in the attendees array
- **Document URLs**:
  - All document URLs are hosted on Cloudinary
  - URLs are publicly accessible for viewing/downloading once retrieved
  - Supports both image formats (JPG, PNG) and PDF documents
- **Use Cases**:
  - EventsOffice verifying attendee identities before approving booth applications
  - Security checking attendee credentials for campus access
  - Admin reviewing compliance with booth participation requirements
- **Application Status**:
  - Documents are returned for applications with any status (pending, approved, rejected)
  - The status field indicates the current state of the application
  - Useful for post-event auditing and record-keeping
- **Populated Fields**:
  - Vendor information is populated with company name and email
  - Event information is populated with event name and start date
  - Provides full context for document review
- **Performance**:
  - Uses lean queries for better performance
  - Populated fields are limited to essential data
  - No pagination currently implemented (assumes manageable number of applications)

---

## Events Endpoints

### GET /events

Retrieves all available events with filtering, sorting, and pagination options. This is a public endpoint accessible to all users without authentication.

**Endpoint:** `GET /api/events`

#### Authentication

**Required:** No  
**Roles Allowed:** All (public endpoint)

#### Query Parameters

All query parameters are optional.

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 10 | Number of items per page | Min: 1, Max: 100 |
| `type` | string | - | Filter by event type | `Workshop`, `Trip`, `Bazaar`, `Conference`, `GymSession` |
| `status` | string | - | Filter by event status | `Pending`, `Published`, `Cancelled` |
| `location` | string | - | Filter by location (partial match, case-insensitive) | Any string |
| `startDateFrom` | string | - | Filter events starting from this date | ISO 8601 format |
| `startDateTo` | string | - | Filter events starting until this date | ISO 8601 format |
| `sortBy` | string | `startDate` | Field to sort by | `name`, `startDate`, `endDate`, `createdAt`, `price`, `type` |
| `sortOrder` | string | `asc` | Sort order | `asc`, `desc` |
| `search` | string | - | Generic search in event name, description, and professor name | Any string (max 200 chars) |
| `eventName` | string | - | Search specifically by event name | Any string (max 200 chars) |
| `professorName` | string | - | Search specifically by professor/instructor name | Any string (max 200 chars) |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Events retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Spring Bazaar",
      "type": "Bazaar",
      "description": "Handmade crafts, food trucks, and student stalls.",
      "location": "Main Quadrangle",
      "startDate": "2025-11-10T09:00:00.000Z",
      "endDate": "2025-11-10T17:00:00.000Z",
      "registrationDeadline": "2025-11-05T00:00:00.000Z",
      "status": "Published",
      "creator": {
        "_id": "507f1f77bcf86cd799439012",
        "email": "events@guc.edu.eg",
        "role": "EventOffice",
        "adminName": "Events Team"
      },
      "price": 0,
      "capacity": 120,
      "createdAt": "2025-10-05T10:30:00.000Z",
      "updatedAt": "2025-10-05T10:30:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "description": "Learn the fundamentals of React.js",
      "location": "Computer Lab A",
      "startDate": "2025-11-15T14:00:00.000Z",
      "endDate": "2025-11-15T17:00:00.000Z",
      "registrationDeadline": "2025-11-12T00:00:00.000Z",
      "status": "Published",
      "creator": {
        "_id": "507f1f77bcf86cd799439014",
        "email": "jane.smith@guc.edu.eg",
        "role": "Staff",
        "firstName": "Jane",
        "lastName": "Smith"
      },
      "price": 50,
      "capacity": 30,
      "agenda": "Introduction to React, Components, State & Props, Hooks",
      "createdAt": "2025-10-06T08:00:00.000Z",
      "updatedAt": "2025-10-06T08:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 25,
    "page": 1,
    "limit": 10,
    "pages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "message": "Events retrieved successfully",
  "data": [],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "pages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid query parameters",
  "errors": [
    "\"page\" must be greater than or equal to 1",
    "\"type\" must be one of [Workshop, Trip, Bazaar, Conference, GymSession]"
  ]
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching events"
}
```

#### Example Requests

##### Get all events (default pagination)
```bash
curl -X GET http://localhost:5000/api/events
```

##### Filter by event type
```bash
curl -X GET "http://localhost:5000/api/events?type=Bazaar"
```

##### Filter by status and pagination
```bash
curl -X GET "http://localhost:5000/api/events?status=Published&page=2&limit=20"
```

##### Generic search (searches name, description, and professor name)
```bash
curl -X GET "http://localhost:5000/api/events?search=workshop"
```

##### Search by specific event name
```bash
curl -X GET "http://localhost:5000/api/events?eventName=React"
```

##### Search by professor name
```bash
curl -X GET "http://localhost:5000/api/events?professorName=Smith"
```

##### Search by event name AND filter by type
```bash
curl -X GET "http://localhost:5000/api/events?eventName=Data&type=Workshop"
```

##### Filter by date range
```bash
curl -X GET "http://localhost:5000/api/events?startDateFrom=2025-11-01&startDateTo=2025-11-30"
```

##### Complex query with multiple filters
```bash
curl -X GET "http://localhost:5000/api/events?type=Workshop&status=Published&sortBy=startDate&sortOrder=asc&page=1&limit=15"
```

##### Filter by location
```bash
curl -X GET "http://localhost:5000/api/events?location=Quadrangle"
```

##### Sort by price descending
```bash
curl -X GET "http://localhost:5000/api/events?sortBy=price&sortOrder=desc"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Events retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid query parameters |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Public Access**:
  - No authentication required - any user can view events
  - Useful for displaying events on public pages or to unauthenticated users
- **Pagination**:
  - Results are paginated by default (10 items per page)
  - Use `page` and `limit` parameters to control pagination
  - Response includes pagination metadata for building UI
- **Filtering**:
  - Multiple filters can be combined
  - Location filter is case-insensitive and matches partial strings
  - Date filters can be used together for date range queries
  - Type filter allows filtering by specific event types
- **Search Functionality**:
  - **Generic Search (`search` parameter)**:
    - Searches across event name, description, and professor name fields
    - Case-insensitive search
    - Uses partial matching (regex)
    - Example: `?search=workshop` finds events with "Workshop" in name, description, or professor name
  - **Specific Event Name Search (`eventName` parameter)**:
    - Searches only in the event name field
    - Case-insensitive and partial match
    - Example: `?eventName=React` finds all events with "React" in the name
  - **Professor Name Search (`professorName` parameter)**:
    - Searches only in the professor/instructor name field
    - Useful for finding events led by a specific professor
    - Case-insensitive and partial match
    - Example: `?professorName=Smith` finds events led by Prof. Smith
  - **Combining Search Parameters**:
    - You can combine `eventName`, `professorName`, and other filters
    - Example: `?eventName=Data&type=Workshop` finds data-related workshops
    - Example: `?professorName=Johnson&type=Conference` finds conferences by Prof. Johnson
- **Sorting**:
  - Default sort is by `startDate` in ascending order (upcoming events first)
  - Can sort by multiple fields including `name`, dates, `price`, and `type`
- **Creator Information**:
  - Creator details are populated in the response
  - Includes relevant user fields based on their role (firstName/lastName for Staff, CompanyName for Vendor, etc.)
  - Password is never included in the response
- **Empty Results**:
  - Returns 200 OK with empty array if no events match the filters
  - Not treated as an error condition

---

### POST /events (Unified Event Creation)

Creates a new event. The type of event is determined by the `type` field in the request body. This endpoint consolidates creation for Bazaar, Trip, Conference, and Workshop events.

**Endpoint:** `POST /api/events`

#### Authentication

**Required:** Yes  
**Roles Allowed:**
  - `EventOffice` - Can create Bazaar, Trip, and Conference events
  - `Professor` - Can create Workshop events

**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

The request body must include a `type` field along with type-specific fields.

##### Example: Creating a Bazaar

```json
{
  "type": "Bazaar",
  "name": "Spring Bazaar",
  "description": "Handmade crafts, food trucks, and student stalls.",
  "location": "Main Quadrangle",
  "startDate": "2025-11-10T09:00:00Z",
  "endDate": "2025-11-10T17:00:00Z",
  "registrationDeadline": "2025-11-05T00:00:00Z",
  "price": 0
}
```

##### Example: Creating a Trip

```json
{
  "type": "Trip",
  "name": "Cairo Historical Tour",
  "description": "A guided tour of Cairo's most famous historical sites.",
  "location": "Cairo, Egypt",
  "startDate": "2025-12-01T08:00:00Z",
  "endDate": "2025-12-01T18:00:00Z",
  "registrationDeadline": "2025-11-25T00:00:00Z",
  "price": 250,
  "capacity": 40
}
```

##### Example: Creating a Conference

```json
{
  "type": "Conference",
  "name": "AI in Healthcare Conference 2025",
  "description": "Exploring the latest advancements in artificial intelligence applications in medical diagnosis and treatment",
  "location": "Main Auditorium",
  "startDate": "2025-12-15T09:00:00.000Z",
  "endDate": "2025-12-15T16:00:00.000Z",
  "agenda": "09:00-10:00 Registration and Welcome Coffee\n10:00-11:30 Keynote: AI in Medical Imaging\n11:30-13:00 Panel Discussion: Ethics in AI Healthcare\n13:00-14:00 Lunch Break\n14:00-15:30 Workshop: Building AI Diagnostic Tools\n15:30-16:00 Closing Remarks",
  "budget": 50000,
  "fundingSource": "GUC",
  "websiteLink": "https://guc.edu.eg/ai-healthcare-conf-2025",
  "extraResources": "Projectors, microphones, recording equipment, catering for 200 people"
}
```

##### Example: Creating a Workshop

```json
{
  "type": "Workshop",
  "name": "React Advanced Patterns Workshop",
  "description": "Learn advanced React patterns including custom hooks, context optimization, and performance tuning",
  "location": "GUC Cairo",
  "startDate": "2025-12-05T14:00:00.000Z",
  "endDate": "2025-12-05T17:00:00.000Z",
  "agenda": "14:00-14:30 Introduction to Advanced Hooks\n14:30-15:30 Context API Optimization Techniques\n15:30-16:00 Break\n16:00-17:00 Performance Tuning and Best Practices",
  "faculty": "Faculty of Media Engineering and Technology",
  "professorName": "Dr. Sarah Johnson",
  "budget": 5000,
  "fundingSource": "GUC",
  "extraResources": "Laptops with Node.js installed, projector, whiteboard",
  "capacity": 30,
  "registrationDeadline": "2025-12-03T23:59:59.000Z"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `type` | string | ✅ | Event type | Must be one of: `Bazaar`, `Trip`, `Conference`, `Workshop` |
| **Common Fields** |||||
| `name` | string | ✅ | Event name | Min: 2 chars, Max: 200 chars |
| `description` | string | Varies | Event description | Max: 2000 chars. Required for Conference/Workshop, optional for Bazaar/Trip |
| `location` | string | Varies | Event location | Max: 500 chars for Bazaar/Trip. Must be `GUC Cairo` or `GUC Berlin` for Workshop. Optional for Conference |
| `startDate` | string (ISO 8601) | ✅ | Event start date and time | Must be valid ISO date format |
| `endDate` | string (ISO 8601) | ✅ | Event end date and time | Must be valid ISO date format |
| `restrictedTo` | array | ❌ | Access restrictions | Optional array of roles: `Student`, `Staff`, `TA`, `Professor`, `Vendor` |
| **Bazaar-Specific Fields** |||||
| `registrationDeadline` | string (ISO 8601) | ✅ | Registration deadline | Must be before `startDate` |
| `price` | number | ❌ | Entry price | Min: 0. Optional |
| **Trip-Specific Fields** |||||
| `registrationDeadline` | string (ISO 8601) | ❌ | Registration deadline | If not provided, defaults to 24h before `startDate` |
| `price` | number | ✅ | Trip price | Min: 0. Required for trips |
| `capacity` | number | ❌ | Max participants | Min: 1. Optional |
| **Conference-Specific Fields** |||||
| `agenda` | string | ✅ | Full conference agenda | Max: 5000 chars |
| `websiteLink` | string (URI) | ❌ | Conference website | Max: 1000 chars. Optional |
| `budget` | number | ✅ | Required budget | Min: 0 |
| `fundingSource` | string | ✅ | Funding source | Must be `External` or `GUC` |
| `extraResources` | string | ❌ | Extra resources needed | Max: 2000 chars. Optional |
| **Workshop-Specific Fields** |||||
| `agenda` | string | ✅ | Full workshop agenda | Max: 5000 chars |
| `faculty` | string | ✅ | Faculty responsible | Max: 200 chars (e.g., "Faculty of Media Engineering and Technology", "Faculty of Information Engineering and Technology") |
| `professorName` | string | ✅ | Professor(s) participating | Max: 500 chars |
| `budget` | number | ✅ | Required budget | Min: 0 |
| `fundingSource` | string | ✅ | Funding source | Must be `External` or `GUC` |
| `registrationDeadline` | string (ISO 8601) | ✅ | Registration deadline | Must be before `startDate` |
| `capacity` | number | ✅ | Max participants | Min: 1 |
| `extraResources` | string | ❌ | Extra resources needed | Max: 2000 chars. Optional |

#### Responses

##### Success Response (201 Created)

The response varies by event type. The `message` field indicates the type created.

**Bazaar Created:**
```json
{
  "message": "Bazaar created",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Spring Bazaar",
    "type": "Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-11-10T09:00:00.000Z",
    "endDate": "2025-11-10T17:00:00.000Z",
    "registrationDeadline": "2025-11-05T00:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439012",
    "price": 0,
    "createdAt": "2025-10-05T10:30:00.000Z",
    "updatedAt": "2025-10-05T10:30:00.000Z"
  }
}
```

**Trip Created:**
```json
{
  "message": "Trip created",
  "event": {
    "_id": "507f1f77bcf86cd799439013",
    "name": "Cairo Historical Tour",
    "type": "Trip",
    "description": "A guided tour of Cairo's most famous historical sites.",
    "location": "Cairo, Egypt",
    "startDate": "2025-12-01T08:00:00.000Z",
    "endDate": "2025-12-01T18:00:00.000Z",
    "registrationDeadline": "2025-11-30T08:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439012",
    "price": 250,
    "capacity": 40,
    "createdAt": "2025-10-05T10:35:00.000Z",
    "updatedAt": "2025-10-05T10:35:00.000Z"
  }
}
```

**Conference Created:**
```json
{
  "message": "Conference created",
  "event": {
    "_id": "507f1f77bcf86cd799439014",
    "name": "AI & ML Research Symposium 2025",
    "type": "Conference",
    "description": "Showcasing cutting-edge research in AI and ML.",
    "location": "GUC Auditorium",
    "startDate": "2025-11-15T09:00:00.000Z",
    "endDate": "2025-11-16T18:00:00.000Z",
    "agenda": "Day 1: Keynote speakers...",
    "budget": 50000,
    "fundingSource": "GUC",
    "websiteLink": "https://aiml-symposium.guc.edu.eg",
    "extraResources": "Projectors, microphones",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439012",
    "createdAt": "2025-10-05T10:40:00.000Z",
    "updatedAt": "2025-10-05T10:40:00.000Z"
  }
}
```

**Workshop Created:**
```json
{
  "message": "Workshop created",
  "event": {
    "_id": "507f1f77bcf86cd799439015",
    "name": "Advanced React Development",
    "type": "Workshop",
    "description": "Deep dive into React hooks, context, and performance optimization.",
    "location": "GUC Cairo",
    "startDate": "2025-11-20T10:00:00.000Z",
    "endDate": "2025-11-20T16:00:00.000Z",
    "registrationDeadline": "2025-11-15T00:00:00.000Z",
    "agenda": "Session 1: Hooks...",
    "faculty": "MET",
    "professorName": "Dr. Ahmed Hassan",
    "budget": 5000,
    "fundingSource": "GUC",
    "capacity": 30,
    "extraResources": "Laptops for participants",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439016",
    "createdAt": "2025-10-05T10:45:00.000Z",
    "updatedAt": "2025-10-05T10:45:00.000Z"
  }
}
```

##### Error Responses

**Missing Type (400 Bad Request)**
```json
{
  "message": "\"type\" is required"
}
```

**Invalid Type (400 Bad Request)**
```json
{
  "message": "\"type\" must be one of [Bazaar, Trip, Conference, Workshop]"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"name\" is required"
}
```
```json
{
  "message": "\"location\" is required"
}
```
```json
{
  "message": "Registration deadline must be before start date"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**

When EventOffice tries to create a Workshop:
```json
{
  "message": "Only Professors can create workshops"
}
```

When Student tries to create any event:
```json
{
  "message": "Only EventOffice can create this event type"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Creating a Bazaar (EventOffice)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "type": "Bazaar",
    "name": "Spring Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-11-10T09:00:00Z",
    "endDate": "2025-11-10T17:00:00Z",
    "registrationDeadline": "2025-11-05T00:00:00Z",
    "price": 0,
    "capacity": 120
  }'
```

##### Creating a Trip (EventOffice)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "type": "Trip",
    "name": "Cairo Historical Tour",
    "description": "A guided tour of Cairo'"'"'s most famous historical sites.",
    "location": "Cairo, Egypt",
    "startDate": "2025-12-01T08:00:00Z",
    "endDate": "2025-12-01T18:00:00Z",
    "price": 250,
    "capacity": 40
  }'
```

##### Creating a Conference (EventOffice)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "type": "Conference",
    "name": "AI & ML Research Symposium 2025",
    "description": "Showcasing cutting-edge research in AI and ML.",
    "location": "GUC Auditorium",
    "startDate": "2025-11-15T09:00:00Z",
    "endDate": "2025-11-16T18:00:00Z",
    "agenda": "Day 1: Keynote speakers and research presentations. Day 2: Panel discussions and networking.",
    "budget": 50000,
    "fundingSource": "GUC",
    "websiteLink": "https://aiml-symposium.guc.edu.eg",
    "extraResources": "Projectors, microphones"
  }'
```

##### Creating a Workshop (Professor)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "type": "Workshop",
    "name": "Advanced React Development",
    "description": "Deep dive into React hooks, context, and performance optimization.",
    "location": "GUC Cairo",
    "startDate": "2025-11-20T10:00:00Z",
    "endDate": "2025-11-20T16:00:00Z",
    "registrationDeadline": "2025-11-15T00:00:00Z",
    "agenda": "Session 1: React Hooks in depth. Session 2: Context API best practices. Session 3: Performance optimization techniques.",
    "faculty": "MET",
    "professorName": "Dr. Ahmed Hassan",
    "budget": 5000,
    "fundingSource": "GUC",
    "capacity": 30,
    "extraResources": "Laptops for participants"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Event created successfully |
| 400 | Bad Request - Missing type, invalid type, or validation error |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized for this event type |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication & Authorization**:
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
  - EventOffice can create: Bazaar, Trip, Conference
  - Professor can create: Workshop
  - Students and other roles cannot create events
- **Type Discrimination**:
  - The `type` field is validated first
  - Then type-specific validation is applied based on the value
  - Each type has its own required and optional fields
- **Date Validation**:
  - For Bazaar and Workshop: `registrationDeadline` must be before `startDate`
  - For Trip: If `registrationDeadline` is not provided, it defaults to 24 hours before `startDate`
  - All dates should be in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)
  - Dates are stored in UTC
- **Creator Assignment**:
  - The `creator` field is automatically set to the authenticated user's ID
  - Used later for authorization (only creator or admin can edit)
- **Event Status**:
  - Bazaar, Trip, Conference: Created with status `Pending`
  - Workshop: Created with status `Pending` and requires EventOffice approval
- **Funding Source**:
  - For Conference and Workshop: Must be either `External` or `GUC`
- **Location Values**:
  - For Workshop: Must be either `GUC Cairo` or `GUC Berlin`
  - For other types: Any string up to 500 chars

---

### POST /events/bazaar (Deprecated)

**⚠️ DEPRECATED:** Use the unified `POST /api/events` endpoint with `type: "Bazaar"` instead.

Creates a new bazaar event. Only accessible by users with EventOffice or Vendor roles.

**Endpoint:** `POST /api/events/bazaar`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Vendor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "name": "Spring Bazaar",
  "description": "Handmade crafts, food trucks, and student stalls.",
  "location": "Main Quadrangle",
  "startDate": "2025-11-10T09:00:00Z",
  "endDate": "2025-11-10T17:00:00Z",
  "registrationDeadline": "2025-11-05T00:00:00Z",
  "price": 0,
  "capacity": 120
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `name` | string | ✅ | Bazaar name | Min: 2 chars, Max: 200 chars |
| `description` | string | ❌ | Event description | Max: 2000 chars. Can be empty or null |
| `location` | string | ✅ | Event location | Max: 500 chars |
| `startDate` | string (ISO 8601) | ✅ | Event start date and time | Must be valid ISO date format |
| `endDate` | string (ISO 8601) | ✅ | Event end date and time | Must be valid ISO date format |
| `registrationDeadline` | string (ISO 8601) | ✅ | Registration deadline | Must be before `startDate` |
| `price` | number | ❌ | Entry or participation price | Min: 0. Optional |
| `capacity` | number | ❌ | Maximum number of participants | Min: 1. Optional |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Bazaar created",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Spring Bazaar",
    "type": "Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-11-10T09:00:00.000Z",
    "endDate": "2025-11-10T17:00:00.000Z",
    "registrationDeadline": "2025-11-05T00:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439012",
    "price": 0,
    "capacity": 120,
    "createdAt": "2025-10-05T10:30:00.000Z",
    "updatedAt": "2025-10-05T10:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"name\" is required"
}
```
```json
{
  "message": "\"location\" is required"
}
```
```json
{
  "message": "Registration deadline must be before start date"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/events/bazaar \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "name": "Spring Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-11-10T09:00:00Z",
    "endDate": "2025-11-10T17:00:00Z",
    "registrationDeadline": "2025-11-05T00:00:00Z",
    "price": 0,
    "capacity": 120
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/events/bazaar \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "name": "Winter Bazaar",
    "location": "Student Center",
    "startDate": "2025-12-15T10:00:00Z",
    "endDate": "2025-12-15T18:00:00Z",
    "registrationDeadline": "2025-12-10T00:00:00Z"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Bazaar created successfully |
| 400 | Bad Request - Validation error or invalid dates |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice or Vendor) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Must be logged in as EventOffice or Vendor role
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
- **Date Validation**:
  - `registrationDeadline` must be before `startDate`
  - All dates should be in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)
  - Dates are stored in UTC
- **Creator Assignment**:
  - The `creator` field is automatically set to the authenticated user's ID
  - Used later for authorization (only creator or admin can edit)
- **Event Status**:
  - New bazaars are created with status `Pending` by default
- **Optional Fields**:
  - `description`, `price`, and `capacity` are optional
  - If omitted, they will be `null` or `undefined` in the database

---

### POST /events/trip (Deprecated)

**⚠️ DEPRECATED:** Use the unified `POST /api/events` endpoint with `type: "Trip"` instead.

Creates a new trip event. Only accessible by users with EventOffice role.

**Endpoint:** `POST /api/events/trip`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "name": "Cairo Historical Tour",
  "description": "A guided tour of Cairo's most famous historical sites.",
  "location": "Cairo, Egypt",
  "startDate": "2025-12-01T08:00:00Z",
  "endDate": "2025-12-01T18:00:00Z",
  "price": 250,
  "capacity": 30
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `name` | string | ✅ | Trip name | Min: 2 chars, Max: 200 chars |
| `description` | string | ❌ | Trip description | Max: 2000 chars. Can be empty or null |
| `location` | string | ✅ | Trip destination/location | Max: 500 chars |
| `startDate` | string (ISO 8601) | ✅ | Trip start date and time | Must be valid ISO date format |
| `endDate` | string (ISO 8601) | ✅ | Trip end date and time | Must be valid ISO date format |
| `price` | number | ✅ | Trip price per person | Min: 0. Required for trips |
| `capacity` | number | ❌ | Maximum number of participants | Min: 1. Optional |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Trip created",
  "event": {
    "_id": "507f1f77bcf86cd799439013",
    "name": "Cairo Historical Tour",
    "type": "Trip",
    "description": "A guided tour of Cairo's most famous historical sites.",
    "location": "Cairo, Egypt",
    "startDate": "2025-12-01T08:00:00.000Z",
    "endDate": "2025-12-01T18:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439014",
    "price": 250,
    "capacity": 30,
    "createdAt": "2025-10-05T12:00:00.000Z",
    "updatedAt": "2025-10-05T12:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"name\" is required"
}
```
```json
{
  "message": "\"price\" is required"
}
```
```json
{
  "message": "\"location\" is required"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/events/trip \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "name": "Cairo Historical Tour",
    "description": "A guided tour of Cairo'\''s most famous historical sites.",
    "location": "Cairo, Egypt",
    "startDate": "2025-12-01T08:00:00Z",
    "endDate": "2025-12-01T18:00:00Z",
    "price": 250,
    "capacity": 30
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/events/trip \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "name": "Alexandria Day Trip",
    "location": "Alexandria, Egypt",
    "startDate": "2025-11-20T07:00:00Z",
    "endDate": "2025-11-20T19:00:00Z",
    "price": 180
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Trip created successfully |
| 400 | Bad Request - Validation error or missing required fields |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Must be logged in as EventOffice role
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
- **Price Field**:
  - Unlike bazaars, `price` is **required** for trips
  - Must be a non-negative number
- **Date Validation**:
  - All dates should be in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)
  - Dates are stored in UTC
  - `endDate` should be after `startDate` (validated by business logic)
- **Creator Assignment**:
  - The `creator` field is automatically set to the authenticated user's ID
  - Used later for authorization checks
- **Event Status**:
  - New trips are created with status `Pending` by default
- **Optional Fields**:
  - `description` and `capacity` are optional
  - If omitted, they will be `null` or `undefined` in the database

---

### POST /events/conference (Deprecated)

**⚠️ DEPRECATED:** Use the unified `POST /api/events` endpoint with `type: "Conference"` instead.

Creates a new conference event. Only accessible by users with EventOffice role. Conferences typically have a dedicated website with detailed information.

**Endpoint:** `POST /api/events/conference`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "name": "AI & Innovation Conference 2025",
  "description": "Annual conference on artificial intelligence and innovation trends",
  "location": "Main Auditorium, GUC",
  "startDate": "2025-12-15T09:00:00Z",
  "endDate": "2025-12-16T17:00:00Z",
  "agenda": "Day 1: Keynote speeches and AI workshops. Day 2: Panel discussions and networking sessions.",
  "websiteLink": "https://aiconference2025.guc.edu.eg",
  "budget": 50000,
  "fundingSource": "GUC",
  "extraResources": "Audio-visual equipment, catering services, and accommodation for speakers"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `name` | string | ✅ | Conference name | Min: 2 chars, Max: 200 chars |
| `description` | string | ✅ | Short conference description | Max: 2000 chars |
| `location` | string | ✅ | Conference venue | Max: 500 chars |
| `startDate` | string (ISO 8601) | ✅ | Conference start date and time | Must be valid ISO date format |
| `endDate` | string (ISO 8601) | ✅ | Conference end date and time | Must be valid ISO date format |
| `agenda` | string | ✅ | Full conference agenda | Max: 5000 chars. Detailed schedule of events |
| `websiteLink` | string (URI) | ❌ | Conference website URL | Max: 1000 chars. Must be valid URI format |
| `budget` | number | ✅ | Required budget | Min: 0. Amount in local currency |
| `fundingSource` | string | ✅ | Source of funding | Must be either "External" or "GUC" |
| `extraResources` | string | ❌ | Additional resources needed | Max: 2000 chars. Equipment, services, etc. |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Conference created",
  "event": {
    "_id": "507f1f77bcf86cd799439015",
    "name": "AI & Innovation Conference 2025",
    "type": "Conference",
    "description": "Annual conference on artificial intelligence and innovation trends",
    "location": "Main Auditorium, GUC",
    "startDate": "2025-12-15T09:00:00.000Z",
    "endDate": "2025-12-16T17:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439014",
    "agenda": "Day 1: Keynote speeches and AI workshops. Day 2: Panel discussions and networking sessions.",
    "websiteLink": "https://aiconference2025.guc.edu.eg",
    "budget": 50000,
    "fundingSource": "GUC",
    "extraResources": "Audio-visual equipment, catering services, and accommodation for speakers",
    "createdAt": "2025-10-05T12:00:00.000Z",
    "updatedAt": "2025-10-05T12:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"name\" is required"
}
```
```json
{
  "message": "\"agenda\" is required"
}
```
```json
{
  "message": "\"budget\" is required"
}
```
```json
{
  "message": "\"fundingSource\" must be one of [External, GUC]"
}
```
```json
{
  "message": "\"websiteLink\" must be a valid uri"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/events/conference \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "name": "AI & Innovation Conference 2025",
    "description": "Annual conference on artificial intelligence and innovation trends",
    "location": "Main Auditorium, GUC",
    "startDate": "2025-12-15T09:00:00Z",
    "endDate": "2025-12-16T17:00:00Z",
    "agenda": "Day 1: Keynote speeches and AI workshops. Day 2: Panel discussions and networking sessions.",
    "websiteLink": "https://aiconference2025.guc.edu.eg",
    "budget": 50000,
    "fundingSource": "GUC",
    "extraResources": "Audio-visual equipment, catering services, and accommodation for speakers"
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/events/conference \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "name": "Tech Summit 2025",
    "description": "Technology leadership summit",
    "location": "Conference Hall, GUC",
    "startDate": "2025-11-01T08:00:00Z",
    "endDate": "2025-11-01T18:00:00Z",
    "agenda": "Morning: Leadership talks. Afternoon: Technical workshops.",
    "budget": 30000,
    "fundingSource": "External"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Conference created successfully |
| 400 | Bad Request - Validation error or missing required fields |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Must be logged in as EventOffice role
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
- **Required vs Optional Fields**:
  - Required: `name`, `description`, `location`, `startDate`, `endDate`, `agenda`, `budget`, `fundingSource`
  - Optional: `websiteLink`, `extraResources`
- **Funding Source**:
  - Must be exactly "External" or "GUC" (case-sensitive)
  - Indicates whether the conference is funded externally or by the university
- **Website Link**:
  - Most conferences have a dedicated landing page
  - The website contains detailed information (speakers, schedule, registration, etc.)
  - System only stores essential info since website has full details
- **Budget**:
  - Must be a non-negative number
  - Represents required budget in local currency
- **Date Validation**:
  - All dates should be in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)
  - Dates are stored in UTC
  - `endDate` should be after `startDate` (validated by business logic)
- **Creator Assignment**:
  - The `creator` field is automatically set to the authenticated user's ID
  - Used later for authorization checks
- **Event Status**:
  - New conferences are created with status `Pending` by default

---

### PUT /events/:eventId

Updates an existing event (Bazaar, Trip, or other event types). Only accessible by the event creator or users with Admin/EventOffice roles. Events cannot be edited after their start date has passed.

**Endpoint:** `PUT /api/events/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`, `EventOffice`, `Vendor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to update |

#### Request Body

All fields are optional. Only include fields you want to update.

```json
{
  "name": "Updated Spring Bazaar",
  "location": "South Lawn",
  "capacity": 150,
  "description": "Updated description with new vendors"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `name` | string | ❌ | Bazaar name | Min: 2 chars, Max: 200 chars |
| `description` | string | ❌ | Event description | Max: 2000 chars |
| `location` | string | ❌ | Event location | Max: 500 chars |
| `startDate` | string (ISO 8601) | ❌ | Event start date and time | Must be valid ISO date format |
| `endDate` | string (ISO 8601) | ❌ | Event end date and time | Must be valid ISO date format |
| `registrationDeadline` | string (ISO 8601) | ❌ | Registration deadline | Must be before `startDate` if provided |
| `price` | number | ❌ | Entry or participation price | Min: 0 |
| `capacity` | number | ❌ | Maximum number of participants | Min: 1 |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event updated",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Updated Spring Bazaar",
    "type": "Bazaar",
    "description": "Updated description with new vendors",
    "location": "South Lawn",
    "startDate": "2025-11-10T09:00:00.000Z",
    "endDate": "2025-11-10T17:00:00.000Z",
    "registrationDeadline": "2025-11-05T00:00:00.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439012",
    "price": 0,
    "capacity": 150,
    "createdAt": "2025-10-05T10:30:00.000Z",
    "updatedAt": "2025-10-05T11:45:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"capacity\" must be greater than or equal to 1"
}
```
```json
{
  "message": "Can't edit an event that has already started"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```
```json
{
  "message": "You can only edit your own events"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Update event location and capacity
```bash
curl -X PUT http://localhost:5000/api/events/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "location": "South Lawn",
    "capacity": 150
  }'
```

##### Update event name and description
```bash
curl -X PUT http://localhost:5000/api/events/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "name": "Grand Spring Bazaar 2025",
    "description": "The biggest bazaar of the year with over 50 vendors!"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event updated successfully |
| 400 | Bad Request - Validation error, invalid dates, or event already started |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User not authorized to edit this event |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Authorization Rules

| User Role | Can Edit |
|-----------|----------|
| Admin | Any event (before start date) |
| EventOffice | Any event (before start date) |
| Vendor | Only their own events (before start date) |
| Other roles | No access (403 Forbidden) |

#### Notes

- **Edit Restrictions**:
  - Events cannot be edited after their `startDate` has passed
  - Only the event creator (for Vendors) or Admin/EventOffice roles can edit
  - All other roles receive 403 Forbidden
- **Partial Updates**:
  - Only include fields you want to update
  - Omitted fields remain unchanged
  - Set a field to `null` to clear it (if the schema allows)
- **Date Validation**:
  - If updating dates, `registrationDeadline` must still be before `startDate`
- **Ownership Check**:
  - Vendors can only edit events where they are the creator
  - Admin and EventOffice can edit any event regardless of creator
- **Event Status**:
  - Updating an event does not change its status
  - Status management will be handled by separate endpoints (future feature)

---

### DELETE /events/:eventId

Deletes an event. Only accessible by Admin and EventOffice roles. Events can only be deleted if no one has registered for them yet (Requirement 48).

**Endpoint:** `DELETE /api/events/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event deleted successfully",
  "deletedEvent": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Spring Bazaar 2025",
    "type": "Bazaar"
  }
}
```

##### Error Responses

**Event Has Registrations (400 Bad Request)**
```json
{
  "message": "Cannot delete event with existing registrations",
  "registrationCount": 15
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```
```json
{
  "message": "Invalid or expired token"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while deleting event"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X DELETE http://localhost:5000/api/events/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X DELETE http://localhost:5000/api/events/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event deleted successfully |
| 400 | Bad Request - Event has existing registrations and cannot be deleted |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin or EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Authorization Rules

| User Role | Can Delete |
|-----------|-----------|
| Admin | Yes (if no registrations) |
| EventOffice | Yes (if no registrations) |
| Vendor | No (403 Forbidden) |
| Student/Staff/TA/Professor | No (403 Forbidden) |

#### Notes

- **Registration Check**:
  - Events cannot be deleted if anyone has registered for them
  - The API checks for active registrations (status != 'Cancelled')
  - Cancelled registrations don't block deletion
  - If active registrations exist, returns 400 error with registration count
- **Authentication**:
  - Must be logged in as Admin or EventOffice role
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
- **Permanent Deletion**:
  - This is a hard delete operation
  - The event is permanently removed from the database
  - Cannot be undone
  - Associated data may need to be handled separately
- **Use Cases**:
  - Removing events created by mistake
  - Cleaning up cancelled events with no registrations
  - Administrative event cleanup
- **Best Practice**:
  - Once users register, consider cancelling the event instead of deleting
  - Deletion is mainly for events with zero registrations
  - Consider implementing soft delete for better audit trails

---

### PATCH /events/:eventId/archive

Archives an event that has already passed. Only accessible by EventOffice role (Requirement 47). This applies to ALL kinds of events on the system.

**Endpoint:** `PATCH /api/events/:eventId/archive`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to archive |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event archived successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Spring Bazaar 2025",
    "type": "Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-10-10T09:00:00.000Z",
    "endDate": "2025-10-10T17:00:00.000Z",
    "status": "Published",
    "archived": true,
    "archivedAt": "2025-11-10T14:30:00.000Z",
    "archivedBy": "507f1f77bcf86cd799439013",
    "creator": "507f1f77bcf86cd799439012",
    "createdAt": "2025-09-05T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:30:00.000Z"
  }
}
```

##### Error Responses

**Event Already Archived (400 Bad Request)**
```json
{
  "message": "Event is already archived"
}
```

**Event Not Ended Yet (400 Bad Request)**
```json
{
  "message": "Cannot archive event that has not ended yet",
  "endDate": "2025-12-15T18:00:00.000Z"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/archive \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/archive \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event archived successfully |
| 400 | Bad Request - Event already archived or has not ended yet |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Archive Flag**:
  - Sets `archived` field to `true`
  - Records `archivedAt` timestamp
  - Records `archivedBy` user ID (EventOffice member)
- **Event End Validation**:
  - Only events that have already ended can be archived
  - Checks if `endDate` is in the past
  - Returns 400 error if event hasn't ended yet
- **Archive vs Delete**:
  - Archived events remain in database
  - Archived events can be unarchived if needed
  - Useful for historical records and reporting
- **Applies to All Event Types**:
  - Works for Bazaar, Trip, Conference, Workshop, and all other event types
  - Consistent behavior across all event types
- **Use Cases**:
  - Clean up event listings by hiding past events
  - Maintain historical data for analytics
  - Organize events by active vs archived status

---

### PATCH /events/:eventId/unarchive

Unarchives a previously archived event. Only accessible by EventOffice role (Requirement 47).

**Endpoint:** `PATCH /api/events/:eventId/unarchive`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to unarchive |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event unarchived successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Spring Bazaar 2025",
    "type": "Bazaar",
    "description": "Handmade crafts, food trucks, and student stalls.",
    "location": "Main Quadrangle",
    "startDate": "2025-10-10T09:00:00.000Z",
    "endDate": "2025-10-10T17:00:00.000Z",
    "status": "Published",
    "archived": false,
    "archivedAt": null,
    "archivedBy": null,
    "creator": "507f1f77bcf86cd799439012",
    "createdAt": "2025-09-05T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:35:00.000Z"
  }
}
```

##### Error Responses

**Event Not Archived (400 Bad Request)**
```json
{
  "message": "Event is not archived"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/unarchive \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/unarchive \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event unarchived successfully |
| 400 | Bad Request - Event is not archived |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Unarchive Action**:
  - Sets `archived` field to `false`
  - Clears `archivedAt` timestamp (sets to `null`)
  - Clears `archivedBy` user ID (sets to `null`)
- **Use Cases**:
  - Restore archived events to active listings
  - Correct accidental archiving
  - Re-activate past events for reference
- **No Time Restrictions**:
  - Events can be unarchived regardless of their end date
  - No validation on whether event is in the past

---

### POST /events/archive/auto

Automatically archives all events that have already passed. Only accessible by EventOffice role (Requirement 47).

**Endpoint:** `POST /api/events/archive/auto`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "archivedCount": 23,
  "message": "Successfully archived 23 past event(s)"
}
```

If no events to archive:
```json
{
  "success": true,
  "archivedCount": 0,
  "message": "Successfully archived 0 past event(s)"
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/events/archive/auto \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/events/archive/auto \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Auto-archive completed successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Bulk Operation**:
  - Finds all events where `endDate` is before current time
  - Only archives events that are not already archived
  - Archives events of ALL types (Bazaar, Trip, Conference, Workshop, etc.)
- **Tracking**:
  - Sets `archivedBy` to the requesting user's ID for all archived events
  - Records current timestamp as `archivedAt`
  - Returns count of events archived
- **Performance**:
  - Processes events in batches
  - May take longer for systems with many past events
  - Safe to run multiple times (idempotent - won't re-archive already archived events)
- **Use Cases**:
  - Periodic cleanup of past events
  - Can be triggered manually by EventOffice
  - Could be scheduled as a cron job (daily/weekly)
- **Best Practice**:
  - Run periodically to keep active event listings clean
  - Review archived count to understand event volume
  - Consider scheduling during low-traffic periods

---

### GET /events/:eventId/export

Exports names of those registered for any event (except conferences) to an Excel (.xlsx) file. Only accessible by EventOffice role (Requirement 49).

**Endpoint:** `GET /api/events/:eventId/export`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to export registrations for |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

Returns an Excel file (.xlsx) for download.

**Response Headers:**
```
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="Spring_Bazaar_2025_Registrations_2025-11-10.xlsx"
Content-Length: <file size in bytes>
```

**Excel File Contents:**

| No. | First Name | Last Name | Email | University ID | Role | Status | Registered At |
|-----|-----------|-----------|-------|---------------|------|--------|---------------|
| 1 | Ahmed | Hassan | ahmed.hassan@guc.edu.eg | 37-1234 | Student | Registered | 11/1/2025, 10:30:00 AM |
| 2 | Sara | Mohamed | sara.mohamed@guc.edu.eg | 37-5678 | Student | Registered | 11/1/2025, 2:15:00 PM |
| 3 | Omar | Ali | omar.ali@guc.edu.eg | 37-9012 | Staff | Attended | 11/1/2025, 3:45:00 PM |

##### Error Responses

**Conference Event (400 Bad Request)**
```json
{
  "message": "Cannot export registrations for conferences"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while exporting registrations"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X GET http://localhost:5000/api/events/507f1f77bcf86cd799439011/export \
  -H "Cookie: token=<your-jwt-token>" \
  --output registrations.xlsx
```

##### Using curl with Authorization header
```bash
curl -X GET http://localhost:5000/api/events/507f1f77bcf86cd799439011/export \
  -H "Authorization: Bearer <your-jwt-token>" \
  --output registrations.xlsx
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/events/507f1f77bcf86cd799439011/export', {
  method: 'GET',
  credentials: 'include', // Include cookies
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.blob())
.then(blob => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'event_registrations.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
});
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Excel file generated and returned successfully |
| 400 | Bad Request - Event is a conference (conferences are excluded) |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Excel File Details

**Columns Included:**
1. **No.** - Sequential number (1, 2, 3, ...)
2. **First Name** - Registrant's first name
3. **Last Name** - Registrant's last name
4. **Email** - Registrant's email address
5. **University ID** - Registrant's university ID
6. **Role** - Registrant's role (Student, Staff, TA, Professor)
7. **Status** - Registration status (Registered, Attended, NoShow)
8. **Registered At** - Timestamp when registration occurred

**File Naming Convention:**
- Format: `{EventName}_Registrations_{Date}.xlsx`
- Event name sanitized (special characters replaced with underscores)
- Date in ISO format (YYYY-MM-DD)
- Example: `Spring_Bazaar_2025_Registrations_2025-11-10.xlsx`

#### Notes

- **Excluded Event Types**:
  - Conferences are explicitly excluded from export
  - Returns 400 error if attempting to export conference registrations
- **Included Registrations**:
  - Only active registrations (status != 'Cancelled')
  - Sorted by registration date (earliest first)
  - Uses registration data stored at registration time for accuracy
- **Data Sources**:
  - Primary: `registrationData` (stored at registration time)
  - Fallback: Current user data (if registration data unavailable)
  - Ensures historical accuracy even if user info changes
- **Event Types Supported**:
  - Bazaar ✅
  - Trip ✅
  - Workshop ✅
  - GymSession ✅
  - Booth ✅
  - Conference ❌ (explicitly excluded)
- **Use Cases**:
  - Generate attendance lists before event
  - Export participant data for planning
  - Create certificates or acknowledgments
  - Event reporting and analytics
- **Column Widths**:
  - Automatically adjusted for readability
  - No. (5 chars), Names (15 chars), Email (30 chars), etc.
- **Performance**:
  - Efficient for events with hundreds of registrations
  - Streams file directly to response (no disk storage)
  - Memory-efficient buffer-based generation

---

### GET /events/:eventId/qr-code

Generate QR code for external visitors to bazaars and career fairs (Requirement 51). Events Office can generate QR codes that external visitors can scan to access event information and registration.

**Endpoint:** `GET /api/events/:eventId/qr-code`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to generate QR code for |

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `format` | string | ❌ | `json` | Response format: `json` (data URL) or `download` (PNG file) |

#### Request Body

None required.

#### Responses

##### Success Response - JSON Format (200 OK)

When `format=json` or no format specified:

```json
{
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "url": "http://localhost:5173/events/external/673abc123def456789012345",
  "event": {
    "id": "673abc123def456789012345",
    "name": "Spring Bazaar 2025",
    "type": "Bazaar",
    "location": "GUC Main Campus",
    "startDate": "2025-03-15T09:00:00.000Z",
    "endDate": "2025-03-15T17:00:00.000Z"
  },
  "generatedBy": "673def456abc789012345678",
  "generatedAt": "2025-11-23T10:30:00.000Z"
}
```

**Response Fields:**
- `qrCode`: Base64-encoded data URL that can be used directly in `<img>` tag
- `url`: The URL that the QR code points to (external visitor page)
- `event`: Basic event information embedded in response
- `generatedBy`: User ID of Events Office staff who generated the QR
- `generatedAt`: Timestamp when QR code was generated

##### Success Response - Download Format (200 OK)

When `format=download`:

Returns a PNG image file for download.

**Response Headers:**
```
Content-Type: image/png
Content-Disposition: attachment; filename="event-673abc123def456789012345-qr.png"
```

**File Details:**
- Image format: PNG
- Dimensions: 300x300 pixels
- Error correction level: Medium (M)
- Colors: Black on white background
- Margin: 2 modules

##### Error Responses

**Invalid Event Type (400 Bad Request)**
```json
{
  "message": "QR codes can only be generated for Bazaars and Conferences (career fairs)"
}
```

**Event Not Published (400 Bad Request)**
```json
{
  "message": "QR codes can only be generated for published events"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to generate QR code",
  "error": "Error details"
}
```

#### Example Requests

##### Get QR as JSON (data URL)
```bash
curl -X GET http://localhost:5000/api/events/673abc123def456789012345/qr-code \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Download QR as PNG file
```bash
curl -X GET "http://localhost:5000/api/events/673abc123def456789012345/qr-code?format=download" \
  -H "Cookie: token=<eventoffice-jwt-token>" \
  --output event-qr.png
```

##### Using Authorization header
```bash
curl -X GET http://localhost:5000/api/events/673abc123def456789012345/qr-code \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Using JavaScript fetch (display in browser)
```javascript
fetch('http://localhost:5000/api/events/673abc123def456789012345/qr-code', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  // Display QR code in an image element
  const img = document.createElement('img');
  img.src = data.qrCode;
  img.alt = `QR Code for ${data.event.name}`;
  document.body.appendChild(img);
  
  // Also display the URL
  console.log('External visitor URL:', data.url);
});
```

##### Using JavaScript fetch (download as file)
```javascript
fetch('http://localhost:5000/api/events/673abc123def456789012345/qr-code?format=download', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.blob())
.then(blob => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'event-qr-code.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
});
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - QR code generated successfully |
| 400 | Bad Request - Invalid event type or event not published |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### QR Code Details

**Technical Specifications:**
- **Library**: qrcode npm package
- **Format**: PNG image
- **Encoding**: Data URL (base64) for JSON, binary for download
- **Size**: 300x300 pixels
- **Error Correction**: Medium level (M) - 15% damage tolerance
- **Module Margin**: 2 modules (quiet zone)
- **Colors**: Black (#000000) on white (#FFFFFF)

**URL Format:**
- Points to: `{FRONTEND_URL}/events/external/{eventId}`
- Default frontend: `http://localhost:5173`
- Configurable via `FRONTEND_URL` environment variable
- External visitors scan and access event details without login

#### Validation Rules

**Event Type Restriction:**
- ✅ Allowed: Bazaar, Conference
- ❌ Not allowed: Workshop, Trip, GymSession, Booth
- Rationale: External visitors typically attend bazaars and career fairs (conferences)

**Event Status Requirement:**
- Must be `Published`
- Cannot generate QR for Pending, Cancelled, or Rejected events
- Ensures only active events have public QR codes

**Role Authorization:**
- Only EventOffice users can generate QR codes
- Students, Staff, TAs, Professors, Vendors cannot access
- Admin role not included (EventOffice has this responsibility)

#### Notes

- **Use Cases**:
  - Print QR codes on event posters and flyers
  - Display QR at event entrance for walk-in visitors
  - Share on social media for external community
  - Email to partner organizations for distribution
  - Include in event newsletters and announcements
- **External Visitor Flow**:
  1. Visitor scans QR code with smartphone
  2. Redirected to frontend external visitor page
  3. Can view event details without authentication
  4. May register/check-in if registration system supports external users
- **QR Code Persistence**:
  - QR codes are generated on-demand (not stored)
  - Same eventId always produces same QR (deterministic)
  - No database storage required
  - Can regenerate anytime without data loss
- **Security Considerations**:
  - QR codes point to public-facing pages
  - No sensitive data encoded in QR
  - Event must be published (prevents leaking unpublished events)
  - Frontend should validate event accessibility
- **Performance**:
  - Fast generation (< 100ms typical)
  - Lightweight PNG files (< 10KB)
  - Can generate hundreds of QR codes quickly
  - No caching needed (generation is fast enough)
- **Integration with Frontend**:
  - Frontend should implement `/events/external/:eventId` route
  - Page should be publicly accessible (no auth required)
  - Display event details, location, schedule
  - Optional: External visitor registration form
  - Optional: Check-in functionality for event day
- **Printing Recommendations**:
  - Print at minimum 2x2 inches for reliable scanning
  - Use high-quality printer (300+ DPI)
  - Ensure adequate contrast (black on white)
  - Test scannability before mass printing
  - Consider adding event name/date text below QR
- **Environment Configuration**:
  ```bash
  # .env file
  FRONTEND_URL=https://your-domain.com
  ```
  - QR codes will point to: `https://your-domain.com/events/external/{eventId}`

---

### PATCH /events/:eventId/restrictions

Update access restrictions for an event (Requirement 50). EventOffice can restrict events to specific user roles.

**Endpoint:** `PATCH /api/events/:eventId/restrictions`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### URL Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to update restrictions for |

#### Request Body

```json
{
  "restrictedTo": ["Student", "Staff"]
}
```

**Field Details:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `restrictedTo` | array | ❌ | Array of role strings. Empty array or omitted = open to all users |

**Valid Role Values:**
- `Student`
- `Staff`
- `TA`
- `Professor`
- `Vendor`

**Restriction Behavior:**
- **Empty array `[]`**: Event is open to all users (no restrictions)
- **Array with roles**: Only users with specified roles can register
- **Omitted field**: Defaults to empty array (open to all)

#### Response

##### Success Response (200 OK)

**Open to All (empty restrictions)**
```json
{
  "message": "Event restrictions updated successfully",
  "restrictionMessage": "Event is now open to all users",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "type": "Workshop",
    "name": "React Fundamentals",
    "restrictedTo": [],
    "status": "Published",
    "startDate": "2025-11-20T10:00:00.000Z",
    "endDate": "2025-11-20T14:00:00.000Z",
    "capacity": 30
  }
}
```

**Restricted to Specific Roles**
```json
{
  "message": "Event restrictions updated successfully",
  "restrictionMessage": "Event is now restricted to: Student, Staff",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "type": "Workshop",
    "name": "React Fundamentals",
    "restrictedTo": ["Student", "Staff"],
    "status": "Published",
    "startDate": "2025-11-20T10:00:00.000Z",
    "endDate": "2025-11-20T14:00:00.000Z",
    "capacity": 30
  }
}
```

##### Error Responses

**Invalid Role (400 Bad Request)**
```json
{
  "message": "\"restrictedTo[0]\" must be one of [Student, Staff, TA, Professor, Vendor]"
}
```

**Invalid Array (400 Bad Request)**
```json
{
  "message": "\"restrictedTo\" must be an array"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Restrict to Students Only
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/restrictions \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "restrictedTo": ["Student"]
  }'
```

##### Restrict to Students and Staff
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/restrictions \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "restrictedTo": ["Student", "Staff"]
  }'
```

##### Open to All Users (Remove Restrictions)
```bash
curl -X PATCH http://localhost:5000/api/events/507f1f77bcf86cd799439011/restrictions \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "restrictedTo": []
  }'
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/events/507f1f77bcf86cd799439011/restrictions', {
  method: 'PATCH',
  credentials: 'include',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  },
  body: JSON.stringify({
    restrictedTo: ['Student', 'Staff']
  })
})
.then(response => response.json())
.then(data => console.log(data));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event restrictions updated successfully |
| 400 | Bad Request - Invalid restrictedTo array or role values |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Access Control Enforcement

When a user attempts to register for a restricted event:

1. **System checks `event.restrictedTo` array**:
   - If empty → User can register (no restrictions)
   - If populated → User's role must be in the array

2. **Registration blocked if**:
   - Event has restrictions AND
   - User's role is NOT in the `restrictedTo` array

3. **Error message returned**:
   ```json
   {
     "message": "You do not have access to register for this event"
   }
   ```

#### Use Cases

**Scenario 1: Student-Only Workshop**
```json
{
  "restrictedTo": ["Student"]
}
```
- Only Students can register
- Staff, TAs, Professors, Vendors are blocked

**Scenario 2: Academic Community (No Vendors)**
```json
{
  "restrictedTo": ["Student", "Staff", "TA", "Professor"]
}
```
- All academic roles can register
- Vendors are blocked

**Scenario 3: Faculty Only**
```json
{
  "restrictedTo": ["Professor", "TA"]
}
```
- Only teaching staff can register
- Students, Staff, Vendors are blocked

**Scenario 4: Open to All**
```json
{
  "restrictedTo": []
}
```
- No restrictions
- All roles can register

#### Notes

- **Creation with Restrictions**:
  - Can set `restrictedTo` when creating an event
  - Include in POST /api/events request body
  - Validated by event-specific schemas
- **Update Restrictions**:
  - Can update restrictions at any time
  - Does NOT affect existing registrations
  - Only affects new registration attempts
- **Multiple Roles**:
  - Can specify multiple roles in array
  - User needs to match ANY one of the roles (OR logic)
  - Order of roles doesn't matter
- **Default Behavior**:
  - New events without `restrictedTo` → open to all
  - Setting `restrictedTo: []` → explicitly open to all
  - Setting `restrictedTo: null` → treated as empty array
- **Role Validation**:
  - Only predefined roles accepted
  - Invalid roles rejected with 400 error
  - Case-sensitive matching
- **Event Types**:
  - Works for all event types
  - Most commonly used for Workshops and Trips
  - Can restrict Bazaars, Conferences, etc.
- **EventOffice Control**:
  - Only EventOffice can update restrictions
  - Can be changed multiple times
  - Changes take effect immediately
- **Viewing Restrictions**:
  - `restrictedTo` field included in event responses
  - Empty array indicates no restrictions
  - Frontend can show "Open to all" or list restricted roles

---

### POST /events/:eventId/hero-image

Upload or replace the hero image for an event. The hero image is the main/featured image for the event (1920x1080 resolution). Only accessible by event creators (EventOffice for most events, Professors for their workshops) and Admins.

**Endpoint:** `POST /api/events/:eventId/hero-image`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Professor` (own workshops only), `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Content Type

**Required:** `multipart/form-data`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Request Body (Form Data)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `heroImage` | file | ✅ | Image file (JPEG, PNG, GIF, WebP). Max 5MB |

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Hero image uploaded successfully",
  "data": {
    "heroImage": {
      "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/nazamly/events/event_hero_507f1f77bcf86cd799439011.jpg",
      "publicId": "nazamly/events/event_hero_507f1f77bcf86cd799439011"
    }
  }
}
```

##### Error Responses

**No File Uploaded (400 Bad Request)**
```json
{
  "success": false,
  "message": "Please upload an image file"
}
```

**Invalid File Type (400 Bad Request)**
```json
{
  "success": false,
  "message": "Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed."
}
```

**File Too Large (400 Bad Request)**
```json
{
  "success": false,
  "message": "File size too large. Maximum size is 5MB."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "success": false,
  "message": "You do not have permission to modify this event"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "success": false,
  "message": "Event not found"
}
```

**Upload Error (500 Internal Server Error)**
```json
{
  "success": false,
  "message": "Failed to upload hero image",
  "error": "Cloudinary upload error details"
}
```

#### Example Requests

##### Using curl
```bash
curl -X POST http://localhost:5000/api/events/507f1f77bcf86cd799439011/hero-image \
  -H "Cookie: token=<your-jwt-token>" \
  -F "heroImage=@/path/to/image.jpg"
```

##### Using JavaScript FormData
```javascript
const formData = new FormData();
formData.append('heroImage', fileInput.files[0]);

fetch('http://localhost:5000/api/events/507f1f77bcf86cd799439011/hero-image', {
  method: 'POST',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  },
  body: formData
})
.then(response => response.json())
.then(data => console.log(data));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Hero image uploaded successfully |
| 400 | Bad Request - Missing file, invalid file type, or file too large |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User doesn't have permission to modify this event |
| 404 | Not Found - Event doesn't exist |
| 500 | Internal Server Error - Upload failed |

#### Notes

- **Ownership Verification**:
  - EventOffice and Admin can upload images for any event
  - Professors can only upload images for workshops they created
  - Other roles are blocked with 403 Forbidden
- **Image Replacement**:
  - Uploading a new hero image automatically deletes the old one from Cloudinary
  - No manual deletion needed when replacing
- **Image Transformation**:
  - Images are automatically resized to 1920x1080 (EVENT_HERO)
  - Maintains aspect ratio with intelligent cropping
  - Optimized for web delivery
- **Storage**:
  - Images stored in Cloudinary folder: `nazamly/events/`
  - Organized with unique publicId: `event_hero_{eventId}`
- **File Validation**:
  - Max file size: 5MB (configurable via MAX_FILE_SIZE_MB env variable)
  - Allowed formats: JPEG, JPG, PNG, GIF, WebP
  - File type validation happens before upload

---

### POST /events/:eventId/images

Upload gallery images for an event. Maximum 5 gallery images per event (800x450 resolution). Only accessible by event creators and Admins.

**Endpoint:** `POST /api/events/:eventId/images`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Professor` (own workshops only), `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Content Type

**Required:** `multipart/form-data`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Request Body (Form Data)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `images` | file[] | ✅ | One or more image files (JPEG, PNG, GIF, WebP). Max 5MB each |

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "message": "3 image(s) uploaded successfully",
  "data": {
    "images": [
      {
        "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/nazamly/events/event_507f_img_1234567890_0.jpg",
        "publicId": "nazamly/events/event_507f_img_1234567890_0"
      },
      {
        "url": "https://res.cloudinary.com/demo/image/upload/v1234567891/nazamly/events/event_507f_img_1234567891_1.jpg",
        "publicId": "nazamly/events/event_507f_img_1234567891_1"
      },
      {
        "url": "https://res.cloudinary.com/demo/image/upload/v1234567892/nazamly/events/event_507f_img_1234567892_2.jpg",
        "publicId": "nazamly/events/event_507f_img_1234567892_2"
      }
    ]
  }
}
```

##### Error Responses

**No Files Uploaded (400 Bad Request)**
```json
{
  "success": false,
  "message": "Please upload at least one image"
}
```

**Gallery Limit Exceeded (400 Bad Request)**
```json
{
  "success": false,
  "message": "Cannot upload 3 image(s). Current: 4, Maximum: 5. You can upload 1 more image(s)."
}
```

**Invalid File Type (400 Bad Request)**
```json
{
  "success": false,
  "message": "Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed."
}
```

**File Too Large (400 Bad Request)**
```json
{
  "success": false,
  "message": "File size too large. Maximum size is 5MB."
}
```

**Too Many Files (400 Bad Request)**
```json
{
  "success": false,
  "message": "Too many files or unexpected field name."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "success": false,
  "message": "You do not have permission to modify this event"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "success": false,
  "message": "Event not found"
}
```

**Upload Error with Rollback (500 Internal Server Error)**
```json
{
  "success": false,
  "message": "Failed to upload gallery images",
  "error": "Upload error details"
}
```

#### Example Requests

##### Using curl (single image)
```bash
curl -X POST http://localhost:5000/api/events/507f1f77bcf86cd799439011/images \
  -H "Cookie: token=<your-jwt-token>" \
  -F "images=@/path/to/image1.jpg"
```

##### Using curl (multiple images)
```bash
curl -X POST http://localhost:5000/api/events/507f1f77bcf86cd799439011/images \
  -H "Cookie: token=<your-jwt-token>" \
  -F "images=@/path/to/image1.jpg" \
  -F "images=@/path/to/image2.jpg" \
  -F "images=@/path/to/image3.jpg"
```

##### Using JavaScript FormData (multiple files)
```javascript
const formData = new FormData();
const files = fileInput.files; // FileList from <input type="file" multiple>

for (let i = 0; i < files.length; i++) {
  formData.append('images', files[i]);
}

fetch('http://localhost:5000/api/events/507f1f77bcf86cd799439011/images', {
  method: 'POST',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  },
  body: formData
})
.then(response => response.json())
.then(data => console.log(data));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gallery images uploaded successfully |
| 400 | Bad Request - Missing files, limit exceeded, invalid type, or file too large |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User doesn't have permission to modify this event |
| 404 | Not Found - Event doesn't exist |
| 500 | Internal Server Error - Upload failed (with automatic rollback) |

#### Notes

- **Gallery Limit**:
  - Maximum 5 images per event (enforced at model and controller level)
  - If event has 3 images, can only upload 2 more
  - Error message shows current count and remaining slots
- **Rollback on Failure**:
  - If ANY upload fails, ALL successfully uploaded images are deleted
  - Ensures atomic operation (all or nothing)
  - No partial uploads remain in Cloudinary
- **Image Transformation**:
  - Images resized to 800x450 (EVENT_THUMBNAIL)
  - Optimized for gallery/thumbnail display
  - Maintains aspect ratio
- **Multiple Upload**:
  - Can upload multiple images in one request (up to limit)
  - All files validated before any upload starts
  - Processed sequentially with rollback protection
- **Ownership Verification**:
  - Same rules as hero image upload
  - EventOffice/Admin: any event
  - Professors: only their workshops
- **Storage Organization**:
  - Folder: `nazamly/events/`
  - Unique publicId includes timestamp and index
  - Easy to identify and manage

---

### DELETE /events/:eventId/hero-image

Delete the hero image from an event. Only accessible by event creators and Admins.

**Endpoint:** `DELETE /api/events/:eventId/hero-image`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Professor` (own workshops only), `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Hero image deleted successfully",
  "data": {
    "event": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Spring Bazaar",
      "type": "Bazaar",
      "heroImage": null,
      "images": []
    }
  }
}
```

##### Error Responses

**No Hero Image (404 Not Found)**
```json
{
  "success": false,
  "message": "No hero image found for this event"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "success": false,
  "message": "You do not have permission to modify this event"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "success": false,
  "message": "Event not found"
}
```

**Deletion Error (500 Internal Server Error)**
```json
{
  "success": false,
  "message": "Failed to delete hero image",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl
```bash
curl -X DELETE http://localhost:5000/api/events/507f1f77bcf86cd799439011/hero-image \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/events/507f1f77bcf86cd799439011/hero-image', {
  method: 'DELETE',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => console.log(data));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Hero image deleted successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User doesn't have permission to modify this event |
| 404 | Not Found - Event or hero image doesn't exist |
| 500 | Internal Server Error - Deletion failed |

#### Notes

- **Cloudinary Cleanup**:
  - Image is deleted from both database and Cloudinary
  - No orphaned files remain in cloud storage
- **Field Update**:
  - `heroImage` field set to `null` in database
  - Event remains valid without hero image
- **Ownership Required**:
  - Same permission rules as upload
  - Must be event creator or Admin

---

### DELETE /events/:eventId/images/:publicId

Delete a specific gallery image from an event by its publicId. Only accessible by event creators and Admins.

**Endpoint:** `DELETE /api/events/:eventId/images/:publicId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Professor` (own workshops only), `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |
| `publicId` | string | ✅ | Cloudinary publicId of the image to delete (URL-encoded) |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "message": "Gallery image deleted successfully",
  "data": {
    "images": [
      {
        "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/nazamly/events/event_507f_img_1234567890_0.jpg",
        "publicId": "nazamly/events/event_507f_img_1234567890_0"
      },
      {
        "url": "https://res.cloudinary.com/demo/image/upload/v1234567892/nazamly/events/event_507f_img_1234567892_2.jpg",
        "publicId": "nazamly/events/event_507f_img_1234567892_2"
      }
    ]
  }
}
```

##### Error Responses

**Image Not Found (404 Not Found)**
```json
{
  "success": false,
  "message": "Image not found in event gallery"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "success": false,
  "message": "You do not have permission to modify this event"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "success": false,
  "message": "Event not found"
}
```

**Deletion Error (500 Internal Server Error)**
```json
{
  "success": false,
  "message": "Failed to delete gallery image",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl
```bash
# Note: publicId must be URL-encoded
curl -X DELETE "http://localhost:5000/api/events/507f1f77bcf86cd799439011/images/nazamly%2Fevents%2Fevent_507f_img_1234567891_1" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
const publicId = 'nazamly/events/event_507f_img_1234567891_1';
const encodedPublicId = encodeURIComponent(publicId);

fetch(`http://localhost:5000/api/events/507f1f77bcf86cd799439011/images/${encodedPublicId}`, {
  method: 'DELETE',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => console.log(data));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gallery image deleted successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User doesn't have permission to modify this event |
| 404 | Not Found - Event or image doesn't exist in gallery |
| 500 | Internal Server Error - Deletion failed |

#### Notes

- **PublicId Encoding**:
  - PublicId contains forward slashes (e.g., `nazamly/events/image_123`)
  - Must be URL-encoded in request: `nazamly%2Fevents%2Fimage_123`
  - Most HTTP clients handle this automatically
- **Array Update**:
  - Image removed from `images` array in database
  - Remaining images retain their positions
  - No reordering occurs
- **Cloudinary Cleanup**:
  - Image deleted from both database and Cloudinary
  - Frees up storage space
  - No orphaned files
- **Gallery Management**:
  - Can delete individual images without affecting others
  - After deletion, can upload more images (if under limit)
  - Returns updated images array
- **Finding PublicId**:
  - Get from event details (GET /api/events/:eventId)
  - Stored in `event.images[].publicId`
  - Use exact publicId from database

---

## Gym Session Management Endpoints

### POST /gym/sessions

Creates a new gym session. Only accessible by EventOffice role (Requirement 84).

**Endpoint:** `POST /api/gym/sessions`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "date": "2025-11-15T08:00:00.000Z",
  "durationMinutes": 60,
  "type": "yoga",
  "maxParticipants": 30
}
```

#### Request Body Parameters

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `date` | string (ISO 8601) | ✅ | Valid ISO date | Session date and time |
| `durationMinutes` | number | ✅ | 15-360 | Session duration (15 min to 6 hours) |
| `type` | string | ✅ | One of: `yoga`, `pilates`, `aerobics`, `zumba`, `cross circuit`, `kick-boxing` | Type of gym session |
| `maxParticipants` | number | ❌ | Min 0, default 0 | Maximum number of participants |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Gym session created successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing",
  "errors": ["type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/gym/sessions \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/gym/sessions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Gym session created successfully |
| 400 | Bad Request - Validation error in request body |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Session Types**:
  - Predefined list: `yoga`, `pilates`, `aerobics`, `zumba`, `cross circuit`, `kick-boxing`
  - All types are lowercase for consistency
- **Creator Assignment**:
  - The logged-in EventOffice user is automatically set as the creator
- **GymSession Model**:
  - Stored in separate `GymSession` collection
  - Not part of the unified `Event` model

---

### PATCH /gym/sessions/:sessionId

Updates an existing gym session. Only accessible by EventOffice role (Requirement 86).

**Endpoint:** `PATCH /api/gym/sessions/:sessionId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session to update |

#### Request Body

All fields are optional. At least one field must be provided.

```json
{
  "date": "2025-11-15T09:00:00.000Z",
  "durationMinutes": 90,
  "type": "pilates",
  "maxParticipants": 25
}
```

#### Request Body Parameters

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `date` | string (ISO 8601) | ❌ | Valid ISO date | New session date and time |
| `durationMinutes` | number | ❌ | 15-360 | New session duration (15 min to 6 hours) |
| `type` | string | ❌ | One of: `yoga`, `pilates`, `aerobics`, `zumba`, `cross circuit`, `kick-boxing` | New session type |
| `maxParticipants` | number | ❌ | Min 0 | New maximum number of participants |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym session updated successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "date": "2025-11-15T09:00:00.000Z",
    "durationMinutes": 90,
    "type": "pilates",
    "maxParticipants": 25
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "At least one field must be provided for update",
  "errors": ["At least one field must be provided for update"]
}
```

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Session Not Found (404 Not Found)**
```json
{
  "message": "Gym session not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Update date only
```bash
curl -X PATCH http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "date": "2025-11-15T09:00:00.000Z"
  }'
```

##### Update duration and type
```bash
curl -X PATCH http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "durationMinutes": 90,
    "type": "pilates"
  }'
```

##### Update all fields
```bash
curl -X PATCH http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "date": "2025-11-15T09:00:00.000Z",
    "durationMinutes": 90,
    "type": "pilates",
    "maxParticipants": 25
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gym session updated successfully |
| 400 | Bad Request - Validation error or invalid session ID |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Gym session with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Partial Updates**:
  - Only provided fields will be updated
  - At least one field must be included
  - Unchanged fields retain their values
- **Validation**:
  - Each field is validated independently
  - Invalid values return detailed error messages
- **Type Validation**:
  - Session type must be from the predefined list
  - Case-sensitive (use lowercase)

---

### DELETE /gym/sessions/:sessionId

Deletes a gym session. Only accessible by EventOffice role (Requirement 85).

**Endpoint:** `DELETE /api/gym/sessions/:sessionId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym session deleted successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "date": "2025-11-15T08:00:00.000Z",
    "type": "yoga"
  }
}
```

##### Error Responses

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Session Not Found (404 Not Found)**
```json
{
  "message": "Gym session not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X DELETE http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X DELETE http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gym session deleted successfully |
| 400 | Bad Request - Invalid session ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Gym session with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Permanent Deletion**:
  - This performs a hard delete (removes from database)
  - Cannot be undone
  - Consider implementing soft delete if you need to retain historical data
- **User Notification**:
  - Consider implementing notification system to inform registered users
  - Deletion should trigger emails/notifications to participants
- **Future Enhancement**:
  - May want to check for active registrations before allowing deletion
  - Could prevent deletion of sessions with registered participants

---

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "name": "Morning Yoga Session",
  "description": "Relaxing yoga session for beginners and intermediate practitioners",
  "location": "GUC Cairo - Gym A",
  "startDate": "2025-11-15T08:00:00.000Z",
  "sessionType": "Yoga",
  "durationMinutes": 60,
  "maxParticipants": 30
}
```

#### Request Body Parameters

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `name` | string | ✅ | 2-200 chars | Gym session name |
| `description` | string | ✅ | Max 2000 chars | Session description |
| `location` | string | ✅ | - | Location of the gym session |
| `startDate` | string (ISO 8601) | ✅ | Valid ISO date | Session start date and time |
| `sessionType` | string | ✅ | One of: Cardio, Strength, Yoga, Pilates, CrossFit, Zumba, Spinning, Boxing, Swimming, Other | Type of gym session |
| `durationMinutes` | number | ✅ | 15-240 | Session duration (15 min to 4 hours) |
| `maxParticipants` | number | ✅ | Min 1 | Maximum number of participants |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Gym session created",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Morning Yoga Session",
    "description": "Relaxing yoga session for beginners and intermediate practitioners",
    "location": "GUC Cairo - Gym A",
    "type": "GymSession",
    "sessionType": "Yoga",
    "startDate": "2025-11-15T08:00:00.000Z",
    "endDate": "2025-11-15T09:00:00.000Z",
    "durationMinutes": 60,
    "maxParticipants": 30,
    "capacity": 30,
    "creator": "507f1f77bcf86cd799439012",
    "status": "Pending",
    "createdAt": "2025-10-06T10:00:00.000Z",
    "updatedAt": "2025-10-06T10:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"sessionType\" must be one of [Cardio, Strength, Yoga, Pilates, CrossFit, Zumba, Spinning, Boxing, Swimming, Other]"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/events/gym-session \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "name": "Morning Yoga Session",
    "description": "Relaxing yoga session for beginners and intermediate practitioners",
    "location": "GUC Cairo - Gym A",
    "startDate": "2025-11-15T08:00:00.000Z",
    "sessionType": "Yoga",
    "durationMinutes": 60,
    "maxParticipants": 30
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/events/gym-session \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "name": "Morning Yoga Session",
    "description": "Relaxing yoga session for beginners and intermediate practitioners",
    "location": "GUC Cairo - Gym A",
    "startDate": "2025-11-15T08:00:00.000Z",
    "sessionType": "Yoga",
    "durationMinutes": 60,
    "maxParticipants": 30
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Gym session created successfully |
| 400 | Bad Request - Validation error in request body |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Auto-calculated Fields**:
  - `endDate` is automatically calculated as `startDate + durationMinutes`
  - `capacity` is set to `maxParticipants` value
  - `type` is automatically set to "GymSession"
- **Session Types**:
  - Predefined list of gym session types for consistency
  - Use "Other" for session types not in the list
- **Creator Assignment**:
  - The logged-in EventOffice user is automatically set as the creator
- **Default Status**:
  - All new gym sessions start with status "Pending"
  - Can be published later to make them visible to users

---

## Gym Endpoints

### GET /gym/sessions

Get gym sessions with flexible view options. Consolidates schedule and upcoming views into a single endpoint.

**Endpoint:** `GET /api/gym/sessions`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `view` | string | ❌ | `upcoming` | View type | `schedule`, `upcoming` |
| `month` | number | Conditional* | - | Month (1-12) | 1-12 |
| `year` | number | Conditional* | - | Year | 2020-2100 |
| `limit` | number | ❌ | 20 | Max sessions (upcoming view only) | 1-100 |
| `sessionType` | string | ❌ | - | Filter by session type | `yoga`, `pilates`, `aerobics`, `zumba`, `cross circuit`, `kick-boxing` |

*Required when `view=schedule`

#### Responses

##### Success Response - Upcoming View (200 OK)

**Request:** `GET /api/gym/sessions?view=upcoming&limit=10`

```json
{
  "view": "upcoming",
  "totalSessions": 8,
  "limit": 10,
  "sessions": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "date": "2025-11-15T08:00:00.000Z",
      "durationMinutes": 60,
      "type": "yoga",
      "maxParticipants": 30,
      "createdAt": "2025-10-06T10:00:00.000Z",
      "updatedAt": "2025-10-06T10:00:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "date": "2025-11-15T18:00:00.000Z",
      "durationMinutes": 45,
      "type": "zumba",
      "maxParticipants": 25,
      "createdAt": "2025-10-06T10:05:00.000Z",
      "updatedAt": "2025-10-06T10:05:00.000Z"
    }
  ]
}
```

##### Success Response - Schedule View (200 OK)

**Request:** `GET /api/gym/sessions?view=schedule&month=11&year=2025`

```json
{
  "view": "schedule",
  "month": 11,
  "year": 2025,
  "totalSessions": 45,
  "sessionTypeCounts": {
    "yoga": 10,
    "pilates": 8,
    "aerobics": 7,
    "zumba": 9,
    "cross circuit": 6,
    "kick-boxing": 5
  },
  "sessions": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "date": "2025-11-01T08:00:00.000Z",
      "durationMinutes": 60,
      "type": "yoga",
      "maxParticipants": 30,
      "createdAt": "2025-10-06T10:00:00.000Z",
      "updatedAt": "2025-10-06T10:00:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "date": "2025-11-01T09:00:00.000Z",
      "durationMinutes": 45,
      "type": "pilates",
      "maxParticipants": 20,
      "createdAt": "2025-10-06T10:05:00.000Z",
      "updatedAt": "2025-10-06T10:05:00.000Z"
    }
  ]
}
```

##### Error Responses

**Missing Required Parameters (400 Bad Request)**
```json
{
  "message": "Month is required for schedule view",
  "errors": ["Month is required for schedule view"]
}
```

**Invalid Session Type (400 Bad Request)**
```json
{
  "message": "Session type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing",
  "errors": ["Session type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Get upcoming sessions (default)
```bash
curl -X GET "http://localhost:5000/api/gym/sessions" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Get upcoming sessions with limit
```bash
curl -X GET "http://localhost:5000/api/gym/sessions?view=upcoming&limit=10" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Get schedule for specific month
```bash
curl -X GET "http://localhost:5000/api/gym/sessions?view=schedule&month=11&year=2025" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by session type
```bash
curl -X GET "http://localhost:5000/api/gym/sessions?view=upcoming&sessionType=yoga&limit=5" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Get schedule for specific month and type
```bash
curl -X GET "http://localhost:5000/api/gym/sessions?view=schedule&month=12&year=2025&sessionType=pilates" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Sessions retrieved successfully |
| 400 | Bad Request - Invalid query parameters or missing required fields |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **View Types**:
  - `upcoming` - Returns future sessions sorted by date (default)
  - `schedule` - Returns all sessions for a specific month
- **Authentication Required**:
  - All gym endpoints now require authentication
  - Available to students, staff, TAs, professors, and event office
- **Filtering**:
  - `sessionType` works with both view types
  - Results are automatically filtered to exclude soft-deleted sessions
- **Sorting**:
  - Upcoming view: Sorted by date ascending
  - Schedule view: Sorted by date and type
- **Pagination**:
  - Upcoming view supports `limit` parameter (1-100)
  - Schedule view returns all sessions for the month
- **Consolidation**:
  - This endpoint replaces the deprecated `/gym/schedule` and `/gym/upcoming` endpoints
  - Provides more flexibility with a single consistent interface

---

### GET /gym/schedule (Deprecated)

Get gym schedule for a specific month.

**Endpoint:** `GET /api/gym/schedule`

**⚠️ DEPRECATED:** Use `GET /api/gym/sessions?view=schedule&month=X&year=Y` instead.

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `month` | number | ✅ | Month (1-12) |
| `year` | number | ✅ | Year (e.g., 2025) |
| `sessionType` | string | ❌ | Filter by session type |

#### Notes

- **Deprecated**: This endpoint is maintained for backward compatibility
- **Migration Path**: Update client code to use `GET /api/gym/sessions?view=schedule`
- **Identical Functionality**: Returns the same data structure as the new endpoint

---

### GET /gym/upcoming (Deprecated)

Get upcoming gym sessions.

**Endpoint:** `GET /api/gym/upcoming`

**⚠️ DEPRECATED:** Use `GET /api/gym/sessions?view=upcoming` instead.

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | number | ❌ | Maximum sessions to return (default: 20, max: 100) |
| `sessionType` | string | ❌ | Filter by session type |

#### Notes

- **Deprecated**: This endpoint is maintained for backward compatibility
- **Migration Path**: Update client code to use `GET /api/gym/sessions?view=upcoming`
- **Identical Functionality**: Returns sessions in the same format

---

### GET /gym/session-types

Get all available gym session types.

**Endpoint:** `GET /api/gym/session-types`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "count": 6,
  "sessionTypes": [
    "yoga",
    "pilates",
    "aerobics",
    "zumba",
    "cross circuit",
    "kick-boxing"
  ]
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X GET http://localhost:5000/api/gym/session-types \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X GET http://localhost:5000/api/gym/session-types \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Session types retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Dynamic List**:
  - Returns distinct session types from actual gym sessions in the database
  - Empty array if no sessions exist
- **Use Case**:
  - Populate filter dropdowns in UI
  - Validate session types before creating/filtering
- **Authentication Required**:
  - All users with gym access can view available types

---

### GET /gym/sessions/:sessionId

Get a specific gym session by ID.

**Endpoint:** `GET /api/gym/sessions/:sessionId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session |

#### Responses

##### Success Response (200 OK)

```json
{
  "id": "507f1f77bcf86cd799439011",
  "date": "2025-11-15T08:00:00.000Z",
  "durationMinutes": 60,
  "type": "yoga",
  "maxParticipants": 30,
  "createdAt": "2025-10-06T10:00:00.000Z"
}
```

##### Error Responses

**Invalid Session ID Format (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Session Not Found (404 Not Found)**
```json
{
  "message": "Gym session not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X GET http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X GET http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Session retrieved successfully |
| 400 | Bad Request - Invalid session ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Session does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Soft Delete**:
  - Soft-deleted sessions return 404
  - Only active sessions can be retrieved
- **Use Case**:
  - View session details before registration
  - Check session information
- **Session ID Validation**:
  - Must be a valid 24-character MongoDB ObjectId

---

### POST /gym/sessions

Create a new gym session. Only accessible by EventOffice role.

**Endpoint:** `POST /api/gym/sessions`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "date": "2025-11-15T08:00:00.000Z",
  "durationMinutes": 60,
  "type": "yoga",
  "maxParticipants": 30
}
```

#### Request Body Parameters

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `date` | string (ISO 8601) | ✅ | Valid ISO date | Session date and time |
| `durationMinutes` | number | ✅ | 15-360 | Session duration (15 min to 6 hours) |
| `type` | string | ✅ | One of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing | Session type |
| `maxParticipants` | number | ❌ | Min 0 | Maximum participants (default: 0) |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Gym session created successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing",
  "errors": ["type must be one of: yoga, pilates, aerobics, zumba, cross circuit, kick-boxing"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/gym/sessions \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/gym/sessions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "date": "2025-11-15T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 30
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Gym session created successfully |
| 400 | Bad Request - Validation error in request body |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Session Types**:
  - Limited to predefined types for consistency
  - All types are lowercase
- **Duration Limits**:
  - Minimum: 15 minutes
  - Maximum: 360 minutes (6 hours)
- **EventOffice Only**:
  - Only EventOffice role can create gym sessions
  - Students/Staff/TAs/Professors can only view sessions
- **Automatic Fields**:
  - `createdAt` and `updatedAt` timestamps added automatically
  - `deletedAt` initialized as null

---

### POST /gym/sessions/:sessionId/register

Register for a gym session. Available to Students, Staff, TAs, and Professors. Registration is only allowed for sessions starting more than 1 hour from now.

**Endpoint:** `POST /api/gym/sessions/:sessionId/register`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session |

#### Request Body

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@student.guc.edu.eg",
  "universityId": "12345",
  "role": "Student"
}
```

#### Request Body Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `firstName` | string | ✅ | User's first name (1-50 chars) |
| `lastName` | string | ✅ | User's last name (1-50 chars) |
| `email` | string | ✅ | User's email address (valid email format) |
| `universityId` | string | ✅ | University ID (1-50 chars) |
| `role` | string | ✅ | User's role (Student, Staff, TA, Professor) |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Successfully registered for gym session",
  "registration": {
    "id": "507f1f77bcf86cd799439020",
    "status": "Registered",
    "registeredAt": "2025-11-14T10:30:00.000Z",
    "gymSession": {
      "_id": "507f1f77bcf86cd799439011",
      "date": "2025-11-15T08:00:00.000Z",
      "durationMinutes": 60,
      "type": "yoga",
      "maxParticipants": 30
    },
    "user": {
      "_id": "507f1f77bcf86cd799439015",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    }
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Email must be a valid email address",
  "errors": ["Email must be a valid email address"]
}
```

**Already Registered (400 Bad Request)**
```json
{
  "message": "You are already registered for this gym session"
}
```

**Time Restriction (400 Bad Request)**
```json
{
  "message": "Registration is only allowed for sessions starting more than 1 hour from now"
}
```

**Capacity Reached (400 Bad Request)**
```json
{
  "message": "Gym session has reached maximum capacity"
}
```

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: EventOffice"
}
```

**Session Not Found (404 Not Found)**
```json
{
  "message": "Gym session not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/register \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@student.guc.edu.eg",
    "universityId": "12345",
    "role": "Student"
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "firstName": "Jane",
    "lastName": "Smith",
    "email": "jane.smith@guc.edu.eg",
    "universityId": "67890",
    "role": "Staff"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Successfully registered for gym session |
| 400 | Bad Request - Validation error, already registered, time restriction, or capacity reached |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Gym session does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Time Restriction**:
  - Users can only register for sessions starting more than 1 hour from now
  - Prevents last-minute registrations
- **Capacity Management**:
  - `maxParticipants = 0` means unlimited capacity
  - Otherwise, registration is blocked when capacity is reached
  - Active (non-cancelled) registrations count towards capacity
- **Duplicate Prevention**:
  - Users cannot register multiple times for the same session
  - Database-level unique constraint enforces this
- **Data Snapshot**:
  - Registration data (name, email, etc.) is stored at registration time
  - Maintains historical accuracy even if user profile changes
- **Soft-Deleted Sessions**:
  - Cannot register for soft-deleted sessions
  - Returns 404 if session is deleted

---

### DELETE /gym/sessions/:sessionId/register

Cancel registration for a gym session. Users can only cancel up to 1 hour before the session starts.

**Endpoint:** `DELETE /api/gym/sessions/:sessionId/register`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym registration cancelled successfully",
  "registration": {
    "id": "507f1f77bcf86cd799439020",
    "status": "Cancelled",
    "cancelledAt": "2025-11-14T11:00:00.000Z",
    "gymSession": {
      "_id": "507f1f77bcf86cd799439011",
      "date": "2025-11-15T08:00:00.000Z",
      "durationMinutes": 60,
      "type": "yoga",
      "maxParticipants": 30
    }
  }
}
```

##### Error Responses

**Time Restriction (400 Bad Request)**
```json
{
  "message": "Cannot cancel registration for sessions starting within 1 hour"
}
```

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**No Active Registration (404 Not Found)**
```json
{
  "message": "No active registration found for this gym session"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X DELETE http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/register \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X DELETE http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/register \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registration cancelled successfully |
| 400 | Bad Request - Time restriction or invalid session ID |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - No active registration found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Time Restriction**:
  - Cancellation only allowed up to 1 hour before session start
  - Prevents last-minute cancellations
- **Soft Cancel**:
  - Registration status changed to 'Cancelled'
  - `cancelledAt` timestamp recorded
  - Registration record preserved in database
- **Capacity Release**:
  - Cancelled registrations don't count towards capacity
  - Opens spot for other users to register
- **Idempotency**:
  - Attempting to cancel already-cancelled registration returns 404
  - Only active registrations can be cancelled

---

### GET /gym/registrations

Get the authenticated user's gym registrations with pagination and filtering.

**Endpoint:** `GET /api/gym/registrations`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `page` | number | ❌ | 1 | Page number | Min: 1 |
| `limit` | number | ❌ | 10 | Items per page | Min: 1, Max: 100 |
| `status` | string | ❌ | - | Filter by status | `Registered`, `Cancelled` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym registrations retrieved successfully",
  "registrations": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "gymSession": {
        "_id": "507f1f77bcf86cd799439011",
        "date": "2025-11-15T08:00:00.000Z",
        "durationMinutes": 60,
        "type": "yoga",
        "maxParticipants": 30
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@student.guc.edu.eg",
        "universityId": "12345",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-11-14T10:30:00.000Z",
      "cancelledAt": null,
      "createdAt": "2025-11-14T10:30:00.000Z",
      "updatedAt": "2025-11-14T10:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Page must be at least 1",
  "errors": ["Page must be at least 1"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Get all registrations (default)
```bash
curl -X GET "http://localhost:5000/api/gym/registrations" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by status
```bash
curl -X GET "http://localhost:5000/api/gym/registrations?status=Registered" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Paginate results
```bash
curl -X GET "http://localhost:5000/api/gym/registrations?page=2&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Combined filters
```bash
curl -X GET "http://localhost:5000/api/gym/registrations?status=Cancelled&page=1&limit=10" \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registrations retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Personal Data Only**:
  - Users can only see their own registrations
  - `userId` extracted from JWT token
- **Sorting**:
  - Results sorted by `registeredAt` descending (most recent first)
- **Pagination**:
  - Default page size is 10
  - Maximum page size is 100
- **Session Population**:
  - Gym session details included in response
  - Allows displaying session info without additional queries
- **Historical Data**:
  - Cancelled registrations included if status filter allows
  - Useful for viewing registration history

---

### GET /gym/sessions/:sessionId/check

Check if the authenticated user is registered for a specific gym session.

**Endpoint:** `GET /api/gym/sessions/:sessionId/check`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session |

#### Responses

##### Success Response - Registered (200 OK)

```json
{
  "isRegistered": true,
  "registration": {
    "id": "507f1f77bcf86cd799439020",
    "status": "Registered",
    "registeredAt": "2025-11-14T10:30:00.000Z",
    "gymSession": {
      "_id": "507f1f77bcf86cd799439011",
      "date": "2025-11-15T08:00:00.000Z",
      "durationMinutes": 60,
      "type": "yoga",
      "maxParticipants": 30
    }
  }
}
```

##### Success Response - Not Registered (200 OK)

```json
{
  "isRegistered": false,
  "registration": null
}
```

##### Error Responses

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X GET http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/check \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X GET http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/check \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registration status checked successfully |
| 400 | Bad Request - Invalid session ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Always Returns 200**:
  - Returns success even if not registered
  - Check `isRegistered` boolean for actual status
- **Cancelled Registrations**:
  - Only checks for active registrations (status = 'Registered')
  - Cancelled registrations return `isRegistered: false`
- **Use Case**:
  - UI can show "Register" vs "Cancel Registration" button
  - Prevent duplicate registration attempts
  - Display registration details if already registered

---

### GET /gym/sessions/:sessionId/registrations

Get all registrations for a specific gym session. Only accessible to Admin and EventOffice roles for managing sessions.

**Endpoint:** `GET /api/gym/sessions/:sessionId/registrations`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | MongoDB ObjectId of the gym session |

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `page` | number | ❌ | 1 | Page number | Min: 1 |
| `limit` | number | ❌ | 10 | Items per page | Min: 1, Max: 100 |
| `status` | string | ❌ | - | Filter by status | `Registered`, `Cancelled` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym session registrations retrieved successfully",
  "registrations": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "user": {
        "_id": "507f1f77bcf86cd799439015",
        "email": "john.doe@student.guc.edu.eg",
        "role": "Student",
        "firstName": "John",
        "lastName": "Doe",
        "universityId": "12345"
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@student.guc.edu.eg",
        "universityId": "12345",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-11-14T10:30:00.000Z",
      "cancelledAt": null,
      "createdAt": "2025-11-14T10:30:00.000Z",
      "updatedAt": "2025-11-14T10:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 15,
    "page": 1,
    "limit": 10,
    "pages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "stats": {
    "total": 18,
    "registered": 15,
    "cancelled": 3
  }
}
```

##### Error Responses

**Invalid Session ID (400 Bad Request)**
```json
{
  "message": "Invalid session ID format"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "Limit cannot exceed 100",
  "errors": ["Limit cannot exceed 100"]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Error details"
}
```

#### Example Requests

##### Get all registrations
```bash
curl -X GET "http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/registrations" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by status
```bash
curl -X GET "http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/registrations?status=Registered" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Paginate results
```bash
curl -X GET "http://localhost:5000/api/gym/sessions/507f1f77bcf86cd799439011/registrations?page=2&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registrations retrieved successfully |
| 400 | Bad Request - Invalid session ID or query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin or EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Admin View**:
  - Shows all registrations for the session
  - Includes user details for contact/management
- **Statistics**:
  - Summary counts by status
  - Useful for capacity planning
- **Sorting**:
  - Results sorted by `registeredAt` descending
- **User Population**:
  - User details included for easy identification
  - Registration data snapshot preserved separately
- **Use Cases**:
  - Session attendance management
  - Capacity monitoring
  - Contact registered users
  - Generate attendance lists

---

## Email Verification Endpoints

### GET /auth/verify-email

Verifies a user's email using a secure token from the verification link. This is a public endpoint (no authentication required).

**Endpoint:** `GET /api/auth/verify-email`

#### Authentication

**Required:** No  
**Access:** Public (accessed via link in email)

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `token` | string | ✅ | Raw verification token (64 hex characters) |

#### Behavior

This endpoint does not return JSON. Instead, it redirects the user to the frontend with a query parameter indicating the result.

#### Status Codes

| Code | Description |
|------|-------------|
| 302 | Found - Redirects to frontend with verification result |

Note: This endpoint always redirects, never returns JSON responses.

#### Workflow

1. **User receives email** - After admin approval via `POST /api/admin/verify-signup/:id`
2. **User clicks link** - Opens verification URL in browser
3. **Backend validates token** - Hashes token and searches database
4. **Backend creates user** - If valid, creates User document with assigned role
5. **Backend updates request** - Marks signup request as `Verified`
6. **Redirect to login** - User taken to login page with success message
7. **User logs in** - Can now login with their credentials

#### Token Validation

The token must meet all these criteria:
- **Exists in database** - Hashed token matches a signup request
- **Not expired** - `verificationTokenExpires` is in the future
- **Correct status** - Signup request has status `Approved`
- **One-time use** - Token is cleared after successful verification

#### User Creation

When creating the user account:
- Email from signup request (already validated)
- Password from signup request (already hashed)
- Role assigned by admin (from `assignedRole` field)
- First name, last name, university ID from signup request
- Status set to `Active` by default

#### Notes

- **No Authentication Required**:
  - Public endpoint - anyone with the link can access
  - Security provided by cryptographic token
  - Token is effectively a secure "password" for this operation
- **Token Security**:
  - 32-byte random token = 64 hex characters
  - Hashed with SHA-256 before database lookup
  - Raw token never stored in database
  - 48-hour expiration window
  - Single-use only (cleared after verification)
- **Idempotency**:
  - If user already exists, request is marked verified but no duplicate user created
  - Prevents account duplication
  - Safe to click link multiple times before user exists
- **Status Transition**:
  - `Pending` → `Approved` (by admin)
  - `Approved` → `Verified` (by user clicking link)
- **Email Verification Flow**:
  - Only applies to Staff/TA/Professor roles
  - Student and Vendor sign up directly without approval
- **Error Handling**:
  - Any errors during processing redirect to `verified=failed`
  - Prevents information disclosure about valid/invalid tokens
  - User-friendly error handling via frontend
- **Environment Variables**:
  - `CLIENT_URL` must be set correctly for redirects
  - Example: `http://localhost:5173` for development

---

### PATCH /events/gym-session/:eventId/cancel

Cancels a gym session by setting its status to "Cancelled". Only accessible by EventOffice role (Requirement 85).

**Endpoint:** `PATCH /api/events/gym-session/:eventId/cancel`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the gym session to cancel |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym session cancelled successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Morning Yoga Session",
    "type": "GymSession",
    "status": "Cancelled",
    "startDate": "2025-11-15T08:00:00.000Z",
    "endDate": "2025-11-15T09:00:00.000Z"
  }
}
```

##### Error Responses

**Not a Gym Session (400 Bad Request)**
```json
{
  "message": "This endpoint is only for gym sessions"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X PATCH http://localhost:5000/api/events/gym-session/507f1f77bcf86cd799439011/cancel \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X PATCH http://localhost:5000/api/events/gym-session/507f1f77bcf86cd799439011/cancel \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gym session cancelled successfully |
| 400 | Bad Request - Event is not a gym session |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Gym session with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Type Validation**:
  - Only events with type "GymSession" can be cancelled via this endpoint
  - Other event types will return 400 error
- **Status Update**:
  - Sets the event status to "Cancelled"
  - Does not delete the event from the database
  - Cancelled sessions remain in the system for record-keeping
- **User Notification**:
  - Consider implementing notification system to inform registered users
  - Cancellation should trigger emails/notifications to participants

---

### PATCH /events/gym-session/:eventId

Edits a gym session. Only date, time, and duration can be modified (Requirement 86). Only accessible by EventOffice role.

**Endpoint:** `PATCH /api/events/gym-session/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the gym session to edit |

#### Request Body

All fields are optional. Only include fields you want to update.

```json
{
  "startDate": "2025-11-15T09:00:00.000Z",
  "durationMinutes": 90
}
```

#### Request Body Parameters

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `startDate` | string (ISO 8601) | ❌ | Valid ISO date | New session start date and time |
| `durationMinutes` | number | ❌ | 15-240 | New session duration (15 min to 4 hours) |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Gym session updated successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Morning Yoga Session",
    "type": "GymSession",
    "sessionType": "Yoga",
    "startDate": "2025-11-15T09:00:00.000Z",
    "endDate": "2025-11-15T10:30:00.000Z",
    "durationMinutes": 90,
    "maxParticipants": 30,
    "status": "Pending",
    "updatedAt": "2025-10-06T10:30:00.000Z"
  }
}
```

##### Error Responses

**Not a Gym Session (400 Bad Request)**
```json
{
  "message": "This endpoint is only for gym sessions"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"durationMinutes\" must be less than or equal to 240"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Update start date only
```bash
curl -X PATCH http://localhost:5000/api/events/gym-session/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "startDate": "2025-11-15T09:00:00.000Z"
  }'
```

##### Update duration only
```bash
curl -X PATCH http://localhost:5000/api/events/gym-session/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "durationMinutes": 90
  }'
```

##### Update both start date and duration
```bash
curl -X PATCH http://localhost:5000/api/events/gym-session/507f1f77bcf86cd799439011 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "startDate": "2025-11-15T09:00:00.000Z",
    "durationMinutes": 90
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Gym session updated successfully |
| 400 | Bad Request - Validation error or not a gym session |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Gym session with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Limited Edits** (Requirement 86):
  - Only `startDate` and `durationMinutes` can be modified
  - Other fields (name, description, location, type, maxParticipants) cannot be changed
  - To modify other fields, delete and recreate the session (if no registrations exist)
- **Auto-calculated Fields**:
  - `endDate` is automatically recalculated when `startDate` or `durationMinutes` changes
  - If both are updated: endDate = new startDate + new duration
  - If only startDate is updated: endDate = new startDate + existing duration
  - If only duration is updated: endDate = existing startDate + new duration
- **Type Validation**:
  - Only events with type "GymSession" can be edited via this endpoint
  - Other event types should use the general PUT /events/:eventId endpoint
- **Use Cases**:
  - Rescheduling a gym session to a different time
  - Extending or shortening session duration
  - Adjusting timing based on venue availability

---

## Workshop Management Endpoints

### POST /events/workshop (Deprecated)

**⚠️ DEPRECATED:** Use the unified `POST /api/events` endpoint with `type: "Workshop"` instead.

Creates a new workshop. Only accessible by Professor role (Requirement 35).

**Endpoint:** `POST /api/events/workshop`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "name": "Advanced Machine Learning Workshop",
  "description": "A comprehensive workshop covering deep learning, neural networks, and practical ML applications",
  "location": "GUC Cairo",
  "startDate": "2025-12-01T09:00:00.000Z",
  "endDate": "2025-12-01T17:00:00.000Z",
  "agenda": "9:00-10:30 Introduction to Neural Networks\n10:45-12:15 Deep Learning Fundamentals\n13:15-15:00 Hands-on Lab Session\n15:15-17:00 Real-world Applications",
  "faculty": "Media Engineering and Technology",
  "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed",
  "budget": 5000,
  "fundingSource": "GUC",
  "extraResources": "Laptops required, Python environment pre-installed, GPU access available",
  "capacity": 30,
  "registrationDeadline": "2025-11-25T23:59:59.000Z"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `name` | string | ✅ | Workshop name | Min: 2 chars, Max: 200 chars |
| `description` | string | ✅ | Short description | Max: 2000 chars |
| `location` | string | ✅ | Workshop location | Must be 'GUC Cairo' or 'GUC Berlin' |
| `startDate` | Date (ISO 8601) | ✅ | Start date and time | Must be valid ISO date |
| `endDate` | Date (ISO 8601) | ✅ | End date and time | Must be after startDate |
| `agenda` | string | ✅ | Full workshop agenda | Max: 5000 chars |
| `faculty` | string | ✅ | Responsible faculty | Max: 200 chars (e.g., "MET", "IET", "DMET") |
| `professorName` | string | ✅ | Professor(s) participating | Max: 500 chars (can include multiple names) |
| `budget` | number | ✅ | Workshop budget | Min: 0 |
| `fundingSource` | string | ✅ | Funding source | Must be 'External' or 'GUC' |
| `extraResources` | string | ❌ | Additional resources needed | Max: 2000 chars |
| `capacity` | number | ✅ | Maximum participants | Min: 1 |
| `registrationDeadline` | Date (ISO 8601) | ✅ | Registration deadline | Must be before startDate |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Workshop created successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439022",
    "name": "Advanced Machine Learning Workshop",
    "description": "A comprehensive workshop covering deep learning, neural networks, and practical ML applications",
    "type": "Workshop",
    "location": "GUC Cairo",
    "startDate": "2025-12-01T09:00:00.000Z",
    "endDate": "2025-12-01T17:00:00.000Z",
    "agenda": "9:00-10:30 Introduction to Neural Networks\n10:45-12:15 Deep Learning Fundamentals\n13:15-15:00 Hands-on Lab Session\n15:15-17:00 Real-world Applications",
    "faculty": "Media Engineering and Technology",
    "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed",
    "budget": 5000,
    "fundingSource": "GUC",
    "extraResources": "Laptops required, Python environment pre-installed, GPU access available",
    "capacity": 30,
    "registrationDeadline": "2025-11-25T23:59:59.000Z",
    "status": "Pending",
    "creator": "507f1f77bcf86cd799439015",
    "createdAt": "2025-10-15T10:00:00.000Z",
    "updatedAt": "2025-10-15T10:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Registration deadline must be before the workshop start date"
}
```
```json
{
  "message": "Workshop end date must be after start date"
}
```
```json
{
  "message": "\"location\" must be one of [GUC Cairo, GUC Berlin]"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X POST http://localhost:5000/api/events/workshop \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "name": "Advanced Machine Learning Workshop",
    "description": "A comprehensive workshop covering deep learning, neural networks, and practical ML applications",
    "location": "GUC Cairo",
    "startDate": "2025-12-01T09:00:00.000Z",
    "endDate": "2025-12-01T17:00:00.000Z",
    "agenda": "9:00-10:30 Introduction to Neural Networks\n10:45-12:15 Deep Learning Fundamentals\n13:15-15:00 Hands-on Lab Session\n15:15-17:00 Real-world Applications",
    "faculty": "Media Engineering and Technology",
    "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed",
    "budget": 5000,
    "fundingSource": "GUC",
    "extraResources": "Laptops required, Python environment pre-installed, GPU access available",
    "capacity": 30,
    "registrationDeadline": "2025-11-25T23:59:59.000Z"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Workshop created successfully |
| 400 | Bad Request - Invalid input data or validation error |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Professor) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Creator**: The authenticated professor is automatically set as the workshop creator
- **Status**: New workshops are created with `status: "Pending"` by default
- **Dates**: Registration deadline must be before the workshop start date
- **End Date**: Workshop end date must be after start date
- **Location**: Only two valid locations: "GUC Cairo" or "GUC Berlin"
- **Funding**: Funding source must be either "External" or "GUC"
- **Professor Names**: Can include multiple professors separated by commas

---

### GET /events/my-workshops

Retrieves all workshops created by the authenticated professor (Requirement 37).

**Endpoint:** `GET /api/events/my-workshops`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

None

#### Responses

##### Success Response (200 OK)

```json
{
  "workshops": [
    {
      "_id": "507f1f77bcf86cd799439022",
      "name": "Advanced Machine Learning Workshop",
      "description": "A comprehensive workshop covering deep learning, neural networks, and practical ML applications",
      "type": "Workshop",
      "location": "GUC Cairo",
      "startDate": "2025-12-01T09:00:00.000Z",
      "endDate": "2025-12-01T17:00:00.000Z",
      "agenda": "9:00-10:30 Introduction to Neural Networks\n10:45-12:15 Deep Learning Fundamentals\n13:15-15:00 Hands-on Lab Session\n15:15-17:00 Real-world Applications",
      "faculty": "Media Engineering and Technology",
      "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed",
      "budget": 5000,
      "fundingSource": "GUC",
      "extraResources": "Laptops required, Python environment pre-installed, GPU access available",
      "capacity": 30,
      "registrationDeadline": "2025-11-25T23:59:59.000Z",
      "status": "Pending",
      "creator": "507f1f77bcf86cd799439015",
      "reviewedBy": null,
      "reviewedAt": null,
      "rejectionReason": null,
      "editRequests": null,
      "createdAt": "2025-10-15T10:00:00.000Z",
      "updatedAt": "2025-10-15T10:00:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439023",
      "name": "Web Development with React",
      "description": "Hands-on workshop for building modern web applications",
      "type": "Workshop",
      "location": "GUC Berlin",
      "startDate": "2025-11-20T10:00:00.000Z",
      "endDate": "2025-11-20T16:00:00.000Z",
      "status": "Published",
      "creator": "507f1f77bcf86cd799439015",
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439016",
        "email": "eventoffice@guc.edu.eg",
        "firstName": "Sarah",
        "lastName": "Johnson",
        "role": "EventOffice"
      },
      "reviewedAt": "2025-10-12T09:00:00.000Z",
      "rejectionReason": null,
      "editRequests": null,
      "createdAt": "2025-10-10T08:00:00.000Z",
      "updatedAt": "2025-10-12T09:00:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439024",
      "name": "Data Science Workshop",
      "description": "Introduction to data science and analytics",
      "type": "Workshop",
      "location": "GUC Cairo",
      "startDate": "2025-11-25T09:00:00.000Z",
      "endDate": "2025-11-25T17:00:00.000Z",
      "status": "Rejected",
      "creator": "507f1f77bcf86cd799439015",
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439016",
        "email": "eventoffice@guc.edu.eg",
        "firstName": "Sarah",
        "lastName": "Johnson",
        "role": "EventOffice"
      },
      "reviewedAt": "2025-10-11T14:30:00.000Z",
      "rejectionReason": "The workshop content overlaps significantly with the existing Data Analytics course. Please revise to focus on more advanced topics or specialized tools.",
      "editRequests": "Please update the agenda to include more hands-on projects, add specific tools (Python libraries) that will be covered, and clarify prerequisites for attendees.",
      "createdAt": "2025-10-10T10:00:00.000Z",
      "updatedAt": "2025-10-11T14:30:00.000Z"
    }
  ]
}
```

##### Empty Result (200 OK)

```json
{
  "workshops": []
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/events/my-workshops \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshops retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Professor) |
| 500 | Internal Server Error - Server-side error occurred |

#### Response Fields

Each workshop object includes the following review-related fields:

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | Workshop status: `Pending`, `Published`, `Rejected`, or `Cancelled` |
| `reviewedBy` | object/null | EventOffice user who reviewed the workshop (includes _id, email, firstName, lastName, role) |
| `reviewedAt` | date/null | Timestamp when the workshop was reviewed |
| `rejectionReason` | string/null | Reason why the workshop was rejected (only present for rejected workshops) |
| `editRequests` | string/null | Specific edits requested by EventOffice before approval |

#### Notes

- **Filtered by Creator**: Only returns workshops where the professor is the creator
- **Sorted**: Results are sorted by creation date (newest first)
- **Review Status Visibility**: Professors can see the complete review status of their workshops
- **Status Tracking**: 
  - `Pending`: Waiting for EventOffice review
  - `Published`: Approved and visible to users
  - `Rejected`: Not approved (includes rejection reason)
  - `Cancelled`: Workshop was cancelled
- **Rejection Feedback**: When status is `Rejected`, the `rejectionReason` field explains why
- **Edit Requests**: EventOffice can request specific changes via the `editRequests` field
- **Reviewer Information**: `reviewedBy` includes full details of the EventOffice user who reviewed
- **Timestamps**: `reviewedAt` shows when the review decision was made
- **All Statuses**: Returns workshops with any status (Pending, Published, Rejected, Cancelled)
- **Personal View**: Each professor can only see their own workshops

#### Example Usage Scenarios

##### Scenario 1: Checking Pending Workshop Status
```javascript
fetch('http://localhost:5000/api/events/my-workshops', {
  headers: { 'Authorization': 'Bearer ' + token }
})
.then(response => response.json())
.then(data => {
  const pending = data.workshops.filter(w => w.status === 'Pending');
  console.log(`You have ${pending.length} workshops awaiting review`);
});
```

##### Scenario 2: Viewing Rejection Details
```javascript
fetch('http://localhost:5000/api/events/my-workshops', {
  headers: { 'Authorization': 'Bearer ' + token }
})
.then(response => response.json())
.then(data => {
  const rejected = data.workshops.find(w => w.status === 'Rejected');
  if (rejected) {
    console.log('Workshop:', rejected.name);
    console.log('Rejection Reason:', rejected.rejectionReason);
    console.log('Edit Requests:', rejected.editRequests);
    console.log('Reviewed By:', rejected.reviewedBy.firstName + ' ' + rejected.reviewedBy.lastName);
  }
});
```

##### Scenario 3: PowerShell - Display All Workshop Statuses
```powershell
$headers = @{ "Authorization" = "Bearer $token" }
$response = Invoke-WebRequest -Uri "http://localhost:5000/api/events/my-workshops" -Headers $headers
$workshops = ($response.Content | ConvertFrom-Json).workshops

foreach ($workshop in $workshops) {
    Write-Host "Workshop: $($workshop.name)"
    Write-Host "  Status: $($workshop.status)"
    if ($workshop.rejectionReason) {
        Write-Host "  Rejection: $($workshop.rejectionReason)"
    }
    if ($workshop.editRequests) {
        Write-Host "  Edit Requests: $($workshop.editRequests)"
    }
    Write-Host ""
}
```

---

### GET /events/:eventId/participants

Retrieves the list of participants registered for a specific workshop created by the authenticated professor. Shows detailed participant information and statistics including total registrations and remaining spots.

**Endpoint:** `GET /api/events/:eventId/participants`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Workshop participants retrieved successfully",
  "workshop": {
    "_id": "68e3a2d17126756bf38a517b",
    "name": "Advanced AI Workshop",
    "type": "Workshop",
    "location": "GUC Cairo",
    "startDate": "2025-12-10T09:00:00.000Z",
    "endDate": "2025-12-10T15:00:00.000Z",
    "capacity": 50,
    "status": "Published"
  },
  "participants": [
    {
      "_id": "68f7572aac5617c98fe9b5ca",
      "user": {
        "_id": "68f756a3ac5617c98fe9b57f",
        "email": "kevin.ezzat1@student.guc.edu.eg",
        "role": "Student",
        "firstName": "Kevin",
        "lastName": "Ezzat",
        "universityId": "55-6789"
      },
      "registrationData": {
        "firstName": "Kevin",
        "lastName": "Ezzat",
        "email": "kevin.ezzat1@student.guc.edu.eg",
        "universityId": "55-6789",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-10-21T09:49:30.142Z",
      "rating": null,
      "review": null
    },
    {
      "_id": "68f57407bfa5209de6f0bd76",
      "user": {
        "_id": "68e584a5cb77c99fb659c621",
        "email": "john.doe@student.guc.edu.eg",
        "role": "Student",
        "firstName": "John",
        "lastName": "Doe",
        "universityId": "58-0484"
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@student.guc.edu.eg",
        "universityId": "58-0484",
        "role": "Student"
      },
      "status": "Attended",
      "registeredAt": "2025-10-19T23:28:07.180Z",
      "rating": 5,
      "review": "Excellent workshop! Very informative."
    }
  ],
  "stats": {
    "totalRegistered": 4,
    "capacity": 50,
    "remainingSpots": 46
  }
}
```

##### Success Response - Workshop with No Capacity Limit (200 OK)

```json
{
  "message": "Workshop participants retrieved successfully",
  "workshop": {
    "_id": "68f2d5d2eb4681d2d86189af",
    "name": "Open Workshop on Web Development",
    "type": "Workshop",
    "location": "Main Auditorium",
    "startDate": "2025-12-15T10:00:00.000Z",
    "endDate": "2025-12-15T16:00:00.000Z",
    "capacity": null,
    "status": "Published"
  },
  "participants": [
    {
      "_id": "68f57407bfa5209de6f0bd85",
      "user": {
        "_id": "68e584a5cb77c99fb659c621",
        "email": "student@guc.edu.eg",
        "role": "Student",
        "firstName": "Sarah",
        "lastName": "Johnson",
        "universityId": "59-1234"
      },
      "registrationData": {
        "firstName": "Sarah",
        "lastName": "Johnson",
        "email": "student@guc.edu.eg",
        "universityId": "59-1234",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-11-01T14:20:15.000Z",
      "rating": null,
      "review": null
    }
  ],
  "stats": {
    "totalRegistered": 1,
    "capacity": "Unlimited",
    "remainingSpots": "Unlimited"
  }
}
```

##### Empty Participants List (200 OK)

```json
{
  "message": "Workshop participants retrieved successfully",
  "workshop": {
    "_id": "68e3a3bc7126756bf38a5192",
    "name": "New Workshop",
    "type": "Workshop",
    "location": "Computer Lab",
    "startDate": "2025-12-20T09:00:00.000Z",
    "endDate": "2025-12-20T17:00:00.000Z",
    "capacity": 30,
    "status": "Published"
  },
  "participants": [],
  "stats": {
    "totalRegistered": 0,
    "capacity": 30,
    "remainingSpots": 30
  }
}
```

##### Error Responses

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "This endpoint is only for workshops"
}
```

**Unauthorized - Not the Creator (403 Forbidden)**
```json
{
  "message": "You can only view participants for workshops you created"
}
```

**Workshop Not Found (404 Not Found)**
```json
{
  "message": "Workshop not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden - Wrong Role (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching participants"
}
```

#### Example Requests

##### Get participants for a workshop
```bash
curl -X GET http://localhost:5000/api/events/68e3a2d17126756bf38a517b/participants \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
const workshopId = '68e3a2d17126756bf38a517b';
fetch(`http://localhost:5000/api/events/${workshopId}/participants`, {
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  console.log(`Workshop: ${data.workshop.name}`);
  console.log(`Total Registered: ${data.stats.totalRegistered}`);
  console.log(`Remaining Spots: ${data.stats.remainingSpots}`);
  console.log('Participants:', data.participants);
})
.catch(error => console.error('Error:', error));
```

##### Using PowerShell
```powershell
$workshopId = "68e3a2d17126756bf38a517b"
$headers = @{ "Authorization" = "Bearer $token" }
$response = Invoke-WebRequest -Uri "http://localhost:5000/api/events/$workshopId/participants" -Method GET -Headers $headers
$result = $response.Content | ConvertFrom-Json
Write-Host "Workshop: $($result.workshop.name)"
Write-Host "Total Registered: $($result.stats.totalRegistered)"
Write-Host "Remaining Spots: $($result.stats.remainingSpots)"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Participants retrieved successfully |
| 400 | Bad Request - Invalid event ID or not a workshop |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not the workshop creator or wrong role |
| 404 | Not Found - Workshop does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Response Fields

**Workshop Object:**
- `_id`: Workshop ID
- `name`: Workshop name
- `type`: Always "Workshop"
- `location`: Workshop location
- `startDate`: Workshop start date/time
- `endDate`: Workshop end date/time
- `capacity`: Maximum number of participants (null if unlimited)
- `status`: Workshop status (Pending, Published, Cancelled, Rejected)

**Participants Array:**
Each participant object contains:
- `_id`: Registration ID
- `user`: User object with email, role, name, and university ID
- `registrationData`: Snapshot of user data at registration time
- `status`: Registration status (Registered, Attended, NoShow, Cancelled)
- `registeredAt`: Timestamp when user registered
- `rating`: User's rating of the workshop (1-5, null if not rated)
- `review`: User's review text (null if not provided)

**Stats Object:**
- `totalRegistered`: Count of all registered participants (excludes Cancelled)
- `capacity`: Workshop capacity or "Unlimited"
- `remainingSpots`: Available spots or "Unlimited"

#### Notes

- **Ownership Verification**: Professors can only view participants for workshops they created
- **Workshop Type Only**: Endpoint only works for Workshop type events, not Trips, Bazaars, etc.
- **Sorted by Date**: Participants are sorted by registration date (newest first)
- **All Statuses Included**: Shows participants with status Registered, Attended, or NoShow (excludes Cancelled)
- **Capacity Calculation**: Remaining spots = capacity - totalRegistered (or "Unlimited" if no capacity set)
- **Rating/Review Data**: Includes participant ratings and reviews if they've been submitted
- **Real-time Data**: Always returns current registration count and available spots
- **Use Case**: Helps professors track workshop attendance, manage capacity, and view participant details

---

### POST /events/:eventId/mark-attendance-certificate

Marks a user's attendance as 'Attended' for a completed workshop and sends them a certificate of attendance via email. Only the professor who created the workshop can mark attendance and issue certificates.

**Endpoint:** `POST /api/events/:eventId/mark-attendance-certificate`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop |

#### Request Body

```json
{
  "userId": "68e584a5cb77c99fb659c621"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to mark as attended |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Attendance marked and certificate sent successfully",
  "data": {
    "recipientEmail": "john.doe@student.guc.edu.eg",
    "recipientName": "John Doe",
    "workshopName": "Advanced Machine Learning Workshop",
    "certificateId": "68f57407bfa5209de6f0bd76",
    "status": "Attended"
  }
}
```

##### Error Responses

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format - must be a valid MongoDB ObjectId"
}
```

**Invalid User ID (400 Bad Request)**
```json
{
  "message": "Invalid user ID format - must be a valid MongoDB ObjectId"
}
```

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "Attendance certificates can only be issued for workshops"
}
```

**Workshop Not Completed (400 Bad Request)**
```json
{
  "message": "Attendance can only be marked for completed workshops (endDate must be in the past)"
}
```

**Already Marked as Attended (400 Bad Request)**
```json
{
  "message": "User attendance has already been marked and certificate was previously sent"
}
```

**Registration Cancelled (400 Bad Request)**
```json
{
  "message": "Cannot mark attendance: Registration was cancelled"
}
```

**Marked as No-Show (400 Bad Request)**
```json
{
  "message": "Cannot issue certificate: User was marked as no-show. Please update status first if this was an error."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Not Workshop Creator (403 Forbidden)**
```json
{
  "message": "Only the workshop creator can mark attendance and issue certificates"
}
```

**Forbidden - Wrong Role (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Not Registered (404 Not Found)**
```json
{
  "message": "User is not registered for this workshop"
}
```

**Email Sending Failed (500 Internal Server Error)**
```json
{
  "message": "Attendance marked but failed to send certificate email",
  "error": "Failed to send certificate email: SMTP connection failed"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "An error occurred while processing the request",
  "error": "Database connection error"
}
```

#### Example Requests

##### Mark attendance and send certificate
```bash
curl -X POST http://localhost:5000/api/events/68e3a2d17126756bf38a517b/mark-attendance-certificate \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "68e584a5cb77c99fb659c621"
  }'
```

##### Using JavaScript fetch
```javascript
const workshopId = '68e3a2d17126756bf38a517b';
const userId = '68e584a5cb77c99fb659c621';

fetch(`http://localhost:5000/api/events/${workshopId}/mark-attendance-certificate`, {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ userId })
})
.then(response => response.json())
.then(data => {
  console.log('Success:', data.message);
  console.log('Certificate sent to:', data.data.recipientEmail);
  console.log('Certificate ID:', data.data.certificateId);
})
.catch(error => console.error('Error:', error));
```

##### Using PowerShell
```powershell
$workshopId = "68e3a2d17126756bf38a517b"
$userId = "68e584a5cb77c99fb659c621"
$headers = @{ 
  "Authorization" = "Bearer $token"
  "Content-Type" = "application/json"
}
$body = @{ userId = $userId } | ConvertTo-Json
$response = Invoke-RestMethod -Uri "http://localhost:5000/api/events/$workshopId/mark-attendance-certificate" `
  -Method POST -Headers $headers -Body $body
Write-Host "Success: $($response.message)"
Write-Host "Certificate sent to: $($response.data.recipientEmail)"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Attendance marked and certificate sent successfully |
| 400 | Bad Request - Invalid ID format, not a workshop, workshop not completed, or invalid status |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not the workshop creator or wrong role |
| 404 | Not Found - Event, user, or registration not found |
| 500 | Internal Server Error - Email sending failed or server error |

#### Certificate Details

The PDF certificate includes:
- **Student Information**: Full name, email, and university ID
- **Workshop Details**: Name, description, dates, and location
- **Instructor**: Professor name
- **Certificate ID**: Unique identifier (registration ID)
- **Issue Date**: Date the certificate was generated
- **Design**: Professional layout with Nazamly branding and GUC logo

#### Notes

- **Single Operation**: This endpoint performs two actions atomically - marks attendance AND sends certificate
- **Ownership Required**: Only the professor who created the workshop can issue certificates
- **Workshop Must Be Completed**: The workshop's `endDate` must be in the past
- **Status Update**: Changes registration status from `Registered` to `Attended`
- **Idempotent Protection**: Returns error if attendance already marked to prevent duplicate certificates
- **Email Delivery**: Certificate is sent as a PDF attachment via email
- **Error Handling**: If email sending fails, attendance is still marked but error is returned
- **Cannot Issue to Cancelled/NoShow**: Users with these statuses cannot receive certificates
- **Validation Chain**: Validates event exists → is workshop → creator match → completed → user exists → registered → valid status
- **Use Case**: Professors use this after workshop completion to officially mark attendance and provide certificates to participants
- **Certificate Storage**: No database record of certificates; only email delivery (registration status serves as proof)

---

### GET /events/workshops

Retrieves all workshops for EventsOffice review. Can be filtered by status to view Pending, Published, Rejected, or Cancelled workshops.

**Endpoint:** `GET /api/events/workshops`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Description | Valid Values |
|-----------|------|----------|-------------|--------------|
| `status` | string | ❌ | Filter workshops by status | `Pending`, `Published`, `Rejected`, `Cancelled` |

#### Responses

##### Success Response (200 OK) - All Workshops

```json
{
  "workshops": [
    {
      "_id": "507f1f77bcf86cd799439022",
      "name": "Advanced Machine Learning Workshop",
      "description": "A comprehensive workshop covering deep learning, neural networks, and practical ML applications",
      "type": "Workshop",
      "location": "GUC Cairo",
      "startDate": "2025-12-01T09:00:00.000Z",
      "endDate": "2025-12-01T17:00:00.000Z",
      "status": "Pending",
      "creator": {
        "_id": "507f1f77bcf86cd799439015",
        "email": "professor@guc.edu.eg",
        "firstName": "Ahmed",
        "lastName": "Hassan"
      },
      "editRequests": "Please add more details to the agenda",
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439020",
        "email": "eventoffice@guc.edu.eg",
        "firstName": "Sarah",
        "lastName": "Smith"
      },
      "reviewedAt": "2025-10-13T10:30:00.000Z",
      "createdAt": "2025-10-12T14:00:00.000Z",
      "updatedAt": "2025-10-13T10:30:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439023",
      "name": "Web Development with React",
      "description": "Hands-on workshop for building modern web applications",
      "type": "Workshop",
      "location": "GUC Berlin",
      "startDate": "2025-11-20T10:00:00.000Z",
      "endDate": "2025-11-20T16:00:00.000Z",
      "status": "Published",
      "creator": {
        "_id": "507f1f77bcf86cd799439016",
        "email": "professor2@guc.edu.eg",
        "firstName": "John",
        "lastName": "Doe"
      },
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439020",
        "email": "eventoffice@guc.edu.eg",
        "firstName": "Sarah",
        "lastName": "Smith"
      },
      "reviewedAt": "2025-10-10T12:00:00.000Z",
      "createdAt": "2025-10-10T08:00:00.000Z",
      "updatedAt": "2025-10-10T12:00:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439024",
      "name": "Data Science Fundamentals",
      "type": "Workshop",
      "location": "GUC Cairo",
      "status": "Rejected",
      "creator": {
        "_id": "507f1f77bcf86cd799439017",
        "email": "professor3@guc.edu.eg",
        "firstName": "Emily",
        "lastName": "Johnson"
      },
      "rejectionReason": "Workshop content overlaps with existing course curriculum",
      "reviewedBy": {
        "_id": "507f1f77bcf86cd799439020",
        "email": "eventoffice@guc.edu.eg"
      },
      "reviewedAt": "2025-10-11T15:00:00.000Z",
      "createdAt": "2025-10-11T09:00:00.000Z",
      "updatedAt": "2025-10-11T15:00:00.000Z"
    }
  ],
  "count": 3,
  "filter": "all"
}
```

##### Success Response (200 OK) - Filtered by Status (Pending)

```json
{
  "workshops": [
    {
      "_id": "507f1f77bcf86cd799439022",
      "name": "Advanced Machine Learning Workshop",
      "status": "Pending",
      "creator": {
        "_id": "507f1f77bcf86cd799439015",
        "email": "professor@guc.edu.eg",
        "firstName": "Ahmed",
        "lastName": "Hassan"
      },
      "editRequests": "Please add more details to the agenda",
      "createdAt": "2025-10-12T14:00:00.000Z"
    }
  ],
  "count": 1,
  "filter": "Pending"
}
```

##### Empty Result (200 OK)

```json
{
  "workshops": [],
  "count": 0,
  "filter": "Pending"
}
```

##### Error Responses

**Invalid Status (400 Bad Request)**
```json
{
  "message": "Invalid status. Must be one of: Pending, Published, Rejected, Cancelled"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Get all workshops
```bash
curl -X GET http://localhost:5000/api/events/workshops \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Get only pending workshops
```bash
curl -X GET "http://localhost:5000/api/events/workshops?status=Pending" \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Get only published workshops
```bash
curl -X GET "http://localhost:5000/api/events/workshops?status=Published" \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Get only rejected workshops
```bash
curl -X GET "http://localhost:5000/api/events/workshops?status=Rejected" \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshops retrieved successfully |
| 400 | Bad Request - Invalid status parameter |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **All Workshops**: Returns all workshops across all professors
- **Creator Information**: Includes populated creator details (email, name)
- **Reviewer Information**: Includes reviewedBy details when workshop has been reviewed
- **Status Filter**: Use query parameter to filter by specific status
- **Pending First**: Typically EventOffice wants to see `status=Pending` to review new submissions
- **Review Details**: 
  - Pending workshops may include `editRequests` if changes were requested
  - Rejected workshops include `rejectionReason`
  - Published workshops include `reviewedBy` and `reviewedAt`
- **Sorted**: Results are sorted by creation date (newest first)
- **Use Cases**:
  - View all pending workshops requiring review (`?status=Pending`)
  - Check published workshops (`?status=Published`)
  - Review rejected workshops and reasons (`?status=Rejected`)
  - Get complete overview of all workshops (no status parameter)

---

### PUT /events/:eventId (Workshop)

Updates an existing workshop. Accessible by EventOffice and the Professor who created it (Requirement 36).

**Endpoint:** `PUT /api/events/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Professor` (creator only), `EventOffice`, `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop to update |

#### Request Body

All fields are optional. Only include fields you want to update.

```json
{
  "name": "Advanced Machine Learning Workshop - Updated",
  "description": "Updated description",
  "location": "GUC Berlin",
  "startDate": "2025-12-05T09:00:00.000Z",
  "endDate": "2025-12-05T17:00:00.000Z",
  "agenda": "Updated agenda content",
  "faculty": "Information Engineering and Technology",
  "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed, Dr. John Smith",
  "budget": 6000,
  "fundingSource": "External",
  "extraResources": "Updated resource requirements",
  "capacity": 40,
  "registrationDeadline": "2025-11-30T23:59:59.000Z"
}
```

#### Request Body Schema

All fields from workshop creation are optional in updates.

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event updated",
  "event": {
    "_id": "507f1f77bcf86cd799439022",
    "name": "Advanced Machine Learning Workshop - Updated",
    "type": "Workshop",
    "location": "GUC Berlin",
    "startDate": "2025-12-05T09:00:00.000Z",
    "endDate": "2025-12-05T17:00:00.000Z",
    "status": "Pending",
    "updatedAt": "2025-10-16T12:00:00.000Z"
  }
}
```

##### Error Responses

**Event Started (400 Bad Request)**
```json
{
  "message": "Can't edit an event that has already started"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "You can only edit your own events"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X PUT http://localhost:5000/api/events/507f1f77bcf86cd799439022 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "capacity": 40,
    "budget": 6000,
    "fundingSource": "External"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshop updated successfully |
| 400 | Bad Request - Workshop already started or invalid data |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User not authorized to edit this workshop |
| 404 | Not Found - Workshop with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Authorization Rules

| User Role | Can Edit |
|-----------|----------|
| Creator Professor | Yes (only their own workshops, before start date) |
| EventOffice | Yes (any workshop, before start date) |
| Admin | Yes (any workshop, before start date) |
| Other Professors | No (403 Forbidden) |
| Student/Staff/TA | No (403 Forbidden) |

#### Notes

- **Ownership Check**: Professors can only edit workshops they created
- **Privileged Roles**: Admin and EventOffice can edit any workshop
- **Time Restriction**: Cannot edit workshops that have already started
- **Partial Updates**: Only fields included in request body are updated
- **Validation**: Same validation rules as creation apply to updates
- **Type Immutable**: Cannot change event type from Workshop to another type

---

### PATCH /events/workshops/:eventId/status

Updates a workshop's status. Only accessible by EventOffice role. This unified endpoint handles publishing, rejecting, and requesting edits for workshops (Requirements 40, 41, 42).

**Endpoint:** `PATCH /api/events/workshops/:eventId/status`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop to update |

#### Request Body

```json
{
  "status": "published",
  "comment": "Optional comment for published status"
}
```

Or for rejection:

```json
{
  "status": "rejected",
  "comment": "The workshop budget is too high and needs to be reduced."
}
```

Or for requesting edits:

```json
{
  "status": "edits_requested",
  "comment": "Please add more details to the agenda section and clarify the target audience."
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `status` | string | ✅ | Status action to perform | Must be one of: `published`, `rejected`, `edits_requested` |
| `comment` | string | Conditional | Comment or reason | Required for `rejected` and `edits_requested`. Optional for `published`. Min: 10 chars, Max: 2000 chars |

#### Responses

##### Success Response - Published (200 OK)

```json
{
  "message": "Workshop published successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Advanced React Development",
    "type": "Workshop",
    "status": "Published",
    "description": "Deep dive into React hooks and performance.",
    "location": "GUC Cairo",
    "startDate": "2025-11-20T10:00:00.000Z",
    "endDate": "2025-11-20T16:00:00.000Z",
    "registrationDeadline": "2025-11-15T00:00:00.000Z",
    "agenda": "Session 1: Hooks...",
    "faculty": "MET",
    "professorName": "Dr. Ahmed Hassan",
    "budget": 5000,
    "fundingSource": "GUC",
    "capacity": 30,
    "creator": "507f1f77bcf86cd799439012",
    "reviewedBy": "507f1f77bcf86cd799439013",
    "reviewedAt": "2025-11-10T14:30:00.000Z",
    "createdAt": "2025-11-05T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:30:00.000Z"
  }
}
```

##### Success Response - Rejected (200 OK)

```json
{
  "message": "Workshop rejected",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Advanced React Development",
    "type": "Workshop",
    "status": "Rejected",
    "description": "Deep dive into React hooks and performance.",
    "rejectionReason": "The workshop budget is too high and needs to be reduced.",
    "reviewedBy": "507f1f77bcf86cd799439013",
    "reviewedAt": "2025-11-10T14:30:00.000Z",
    "createdAt": "2025-11-05T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:30:00.000Z"
  }
}
```

##### Success Response - Edits Requested (200 OK)

```json
{
  "message": "Edit requests sent to professor",
  "event": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Advanced React Development",
    "type": "Workshop",
    "status": "Pending",
    "description": "Deep dive into React hooks and performance.",
    "editRequests": "Please add more details to the agenda section and clarify the target audience.",
    "reviewedBy": "507f1f77bcf86cd799439013",
    "reviewedAt": "2025-11-10T14:30:00.000Z",
    "createdAt": "2025-11-05T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"status\" is required"
}
```
```json
{
  "message": "\"status\" must be one of [published, rejected, edits_requested]"
}
```
```json
{
  "message": "\"comment\" is required"
}
```

**Workshop Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "Only workshops can have status updates through this endpoint"
}
```

**Invalid Current Status (400 Bad Request)**
```json
{
  "message": "Cannot update workshop with status: Published. Only pending workshops can have status updates."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Publish a Workshop
```bash
curl -X PATCH http://localhost:5000/api/events/workshops/507f1f77bcf86cd799439011/status \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "published"
  }'
```

##### Reject a Workshop
```bash
curl -X PATCH http://localhost:5000/api/events/workshops/507f1f77bcf86cd799439011/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "status": "rejected",
    "comment": "The workshop budget is too high and needs to be reduced. Please revise and resubmit."
  }'
```

##### Request Edits
```bash
curl -X PATCH http://localhost:5000/api/events/workshops/507f1f77bcf86cd799439011/status \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "edits_requested",
    "comment": "Please add more details to the agenda section and clarify the target audience. Also, specify what materials participants need to bring."
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshop status updated successfully |
| 400 | Bad Request - Validation error, invalid status, workshop not in Pending state, or not a workshop |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Workshop with given ID not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Must be logged in as EventOffice role
  - JWT token can be sent via httpOnly cookie (preferred) or Authorization header
- **Status Validation**:
  - Only workshops in "Pending" status can have status updates
  - Already published, rejected, or cancelled workshops cannot be modified through this endpoint
- **Comment Requirements**:
  - `published`: Comment is optional
  - `rejected`: Comment is required (min 10 chars) - used as rejection reason
  - `edits_requested`: Comment is required (min 10 chars) - sent to professor as edit requests
- **Database Updates**:
  - `reviewedBy`: Set to EventOffice user's ID
  - `reviewedAt`: Set to current timestamp
  - Status changes:
    - `published`: Sets status to "Published"
    - `rejected`: Sets status to "Rejected" and stores rejection reason
    - `edits_requested`: Keeps status as "Pending" but stores edit requests
- **Workflow**:
  - Professor creates workshop → Status: "Pending"
  - EventOffice reviews → Can publish, reject, or request edits
  - If edits requested → Professor can update → Status remains "Pending"
  - If published → Workshop becomes visible to students
  - If rejected → Professor must create a new workshop

---

### PATCH /events/workshop/:eventId/publish (Deprecated)

**⚠️ DEPRECATED:** Use `PATCH /api/events/workshops/:eventId/status` with `status: "published"` instead.

Publishes a workshop. Only accessible by EventOffice role. Changes workshop status from "Pending" to "Published" (Requirement 40).

**Endpoint:** `PATCH /api/events/workshop/:eventId/publish`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop to publish |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Workshop published successfully",
  "event": {
    "_id": "507f1f77bcf86cd799439022",
    "name": "Advanced Machine Learning Workshop",
    "type": "Workshop",
    "status": "Published",
    "location": "GUC Cairo",
    "startDate": "2025-12-01T09:00:00.000Z",
    "endDate": "2025-12-01T17:00:00.000Z",
    "creator": "507f1f77bcf86cd799439015",
    "reviewedBy": "507f1f77bcf86cd799439020",
    "reviewedAt": "2025-10-06T14:30:00.000Z",
    "updatedAt": "2025-10-06T14:30:00.000Z"
  }
}
```

##### Error Responses

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "Only workshops can be published through this endpoint"
}
```

**Invalid Status (400 Bad Request)**
```json
{
  "message": "Cannot publish workshop with status: Published. Only pending workshops can be published."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X PATCH http://localhost:5000/api/events/workshop/507f1f77bcf86cd799439022/publish \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshop published successfully |
| 400 | Bad Request - Not a workshop or invalid status |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Workshop with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Status Transition**: Only workshops with status "Pending" can be published
- **Review Tracking**: Records who published the workshop and when
- **Clears Previous Actions**: Clears any previous rejection reasons or edit requests
- **Published Visibility**: Published workshops become visible to students for registration
- **One-way Action**: Once published, workshop cannot return to Pending status

---

### PATCH /events/workshop/:eventId/reject (Deprecated)

**⚠️ DEPRECATED:** Use `PATCH /api/events/workshops/:eventId/status` with `status: "rejected"` and `comment` instead.

Rejects a workshop with a reason. Only accessible by EventOffice role (Requirement 41).

**Endpoint:** `PATCH /api/events/workshop/:eventId/reject`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop to reject |

#### Request Body

```json
{
  "reason": "Workshop agenda is too vague. Please provide more detailed session breakdown and learning objectives."
}
```

#### Request Body Schema

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `reason` | string | ✅ | 10-1000 chars | Reason for rejecting the workshop |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Workshop rejected",
  "event": {
    "_id": "507f1f77bcf86cd799439022",
    "name": "Advanced Machine Learning Workshop",
    "type": "Workshop",
    "status": "Rejected",
    "location": "GUC Cairo",
    "startDate": "2025-12-01T09:00:00.000Z",
    "creator": "507f1f77bcf86cd799439015",
    "reviewedBy": "507f1f77bcf86cd799439020",
    "reviewedAt": "2025-10-06T14:30:00.000Z",
    "rejectionReason": "Workshop agenda is too vague. Please provide more detailed session breakdown and learning objectives.",
    "updatedAt": "2025-10-06T14:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"reason\" length must be at least 10 characters long"
}
```

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "Only workshops can be rejected through this endpoint"
}
```

**Invalid Status (400 Bad Request)**
```json
{
  "message": "Cannot reject workshop with status: Published. Only pending workshops can be rejected."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X PATCH http://localhost:5000/api/events/workshop/507f1f77bcf86cd799439022/reject \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<eventoffice-jwt-token>" \
  -d '{
    "reason": "Workshop agenda is too vague. Please provide more detailed session breakdown and learning objectives."
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Workshop rejected successfully |
| 400 | Bad Request - Validation error, not a workshop, or invalid status |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Workshop with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Required Reason**: Must provide a clear reason (10-1000 characters) for rejection
- **Status Transition**: Only workshops with status "Pending" can be rejected
- **Review Tracking**: Records who rejected the workshop, when, and why
- **Professor Notification**: Professor can see rejection reason when viewing their workshops
- **Permanent Action**: Rejected workshops cannot be directly re-submitted (professor must create new workshop)

---

### PATCH /events/workshop/:eventId/request-edits (Deprecated)

**⚠️ DEPRECATED:** Use `PATCH /api/events/workshops/:eventId/status` with `status: "edits_requested"` and `comment` instead.

Requests edits to workshop details. Only accessible by EventOffice role (Requirement 42).

**Endpoint:** `PATCH /api/events/workshop/:eventId/request-edits`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the workshop for edit requests |

#### Request Body

```json
{
  "editRequests": "Please update the following:\n1. Add more details to the agenda with specific time slots\n2. Clarify the prerequisites for participants\n3. Update budget breakdown\n4. Add information about required software/tools"
}
```

#### Request Body Schema

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `editRequests` | string | ✅ | 10-2000 chars | Detailed list of requested changes |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Edit requests sent to professor",
  "event": {
    "_id": "507f1f77bcf86cd799439022",
    "name": "Advanced Machine Learning Workshop",
    "type": "Workshop",
    "status": "Pending",
    "location": "GUC Cairo",
    "startDate": "2025-12-01T09:00:00.000Z",
    "creator": "507f1f77bcf86cd799439015",
    "reviewedBy": "507f1f77bcf86cd799439020",
    "reviewedAt": "2025-10-06T14:30:00.000Z",
    "editRequests": "Please update the following:\n1. Add more details to the agenda with specific time slots\n2. Clarify the prerequisites for participants\n3. Update budget breakdown\n4. Add information about required software/tools",
    "updatedAt": "2025-10-06T14:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "\"editRequests\" length must be at least 10 characters long"
}
```

**Not a Workshop (400 Bad Request)**
```json
{
  "message": "Only workshops can have edit requests through this endpoint"
}
```

**Invalid Status (400 Bad Request)**
```json
{
  "message": "Cannot request edits for workshop with status: Published. Only pending workshops can have edit requests."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Professor"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Request

```bash
curl -X PATCH http://localhost:5000/api/events/workshop/507f1f77bcf86cd799439022/request-edits \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<eventoffice-jwt-token>" \
  -d '{
    "editRequests": "Please update the following:\n1. Add more details to the agenda with specific time slots\n2. Clarify the prerequisites for participants\n3. Update budget breakdown\n4. Add information about required software/tools"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Edit requests sent successfully |
| 400 | Bad Request - Validation error, not a workshop, or invalid status |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Workshop with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Required Feedback**: Must provide clear edit requests (10-2000 characters)
- **Status Remains Pending**: Workshop stays in "Pending" status so professor can make edits
- **Review Tracking**: Records who requested edits and when
- **Professor Action**: Professor can see edit requests when viewing their workshops
- **Iterative Process**: EventOffice can request edits multiple times until satisfied
- **Clear Communication**: Provide specific, actionable feedback for professor to address
- **Edit and Re-review**: After professor makes changes, EventOffice can review again

---

## User Management Endpoints

### GET /users

Retrieves a paginated list of all users with optional filtering and sorting. Only accessible by Admin users. The API automatically excludes the authenticated caller from the results.

**Endpoint:** `GET /api/users`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Default | Description | Valid Values |
|-----------|------|----------|---------|-------------|--------------|
| `page` | integer | ❌ | 1 | Page number for pagination | Min: 1 |
| `limit` | integer | ❌ | 10 | Number of users per page | Min: 1, Max: 100 |
| `role` | string | ❌ | - | Filter users by role | `Student`, `Staff`, `TA`, `Professor`, `Vendor`, `Admin`, `EventOffice` |
| `status` | string | ❌ | - | Filter users by status | `Active`, `Blocked` |
| `search` | string | ❌ | - | Search users by email (partial match, case-insensitive) | Any string (1-100 chars) |
| `sortBy` | string | ❌ | - | Field to sort by | `createdAt`, `alphabetical` |
| `sortOrder` | string | ❌ | `desc` | Sort direction | `asc`, `desc` |

#### Responses

##### Success Response (200 OK)

```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student",
      "status": "Active",
      "firstName": "John",
      "lastName": "Doe",
      "universityId": "12345",
      "createdAt": "2025-10-01T10:30:00.000Z",
      "updatedAt": "2025-10-01T10:30:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "email": "vendor@company.com",
      "role": "Vendor",
      "status": "Active",
      "CompanyName": "Tech Solutions Inc.",
      "createdAt": "2025-10-02T14:20:00.000Z",
      "updatedAt": "2025-10-02T14:20:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 49,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "msg": "Page must be a positive integer",
      "param": "page",
      "location": "query"
    }
  ]
}
```
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "msg": "Role must be one of: Student, Staff, TA, Professor, Vendor, Admin, EventOffice",
      "param": "role",
      "location": "query"
    }
  ]
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "success": false,
  "message": "Failed to fetch users",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get first page with default settings
```bash
curl -X GET http://localhost:5000/api/users \
  -H "Cookie: token=<your-jwt-token>"
```

##### Get students with pagination
```bash
curl -X GET "http://localhost:5000/api/users?role=Student&page=2&limit=20" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Search by email
```bash
curl -X GET "http://localhost:5000/api/users?search=john" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by role and status, sort alphabetically
```bash
curl -X GET "http://localhost:5000/api/users?role=Vendor&status=Active&sortBy=alphabetical&sortOrder=asc" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Combined filters and search
```bash
curl -X GET "http://localhost:5000/api/users?search=admin&role=Admin&status=Active&page=1&limit=10" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Users retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Admin) |
| 500 | Internal Server Error - Server-side error occurred |

#### Response Fields

The user objects in the response exclude the `password` field for security. Fields returned vary by role:

| Role | Common Fields | Role-Specific Fields |
|------|---------------|---------------------|
| Student, Staff, TA, Professor | `_id`, `email`, `role`, `status`, `createdAt`, `updatedAt`, `deletedAt` | `firstName`, `lastName`, `universityId` |
| Vendor | `_id`, `email`, `role`, `status`, `createdAt`, `updatedAt`, `deletedAt` | `CompanyName` |
| Admin, EventOffice | `_id`, `email`, `role`, `status`, `createdAt`, `updatedAt`, `deletedAt` | `adminName` |

#### Notes

- **Pagination**:
  - Default page size is 10 users
  - Maximum page size is 100 users
  - Pagination metadata includes total count, pages, and navigation flags
- **Sorting**:
  - When no `sortBy` is specified:
    - If `search` is active: results sorted alphabetically by email (relevance)
    - Otherwise: natural database insertion order
  - When `sortBy` is specified: uses the specified field and order
  - `sortBy=alphabetical` sorts by email field
  - Default `sortOrder` is `desc` when `sortBy` is provided
- **Search**:
  - Case-insensitive partial matching on email field
  - Searches anywhere in the email (e.g., "john" matches "john@example.com" and "test_john@mail.com")
  - Uses regex for efficient searching
- **Filtering**:
  - Multiple filters can be combined (role + status + search)
  - All filters are applied together (AND logic)
- **Caller Exclusion**:
  - The authenticated admin user making the request is automatically excluded from both results and total count
  - This prevents confusion when managing user accounts
- **Soft Delete**:
  - Soft-deleted users (with `deletedAt` set) are automatically excluded
  - Only active users in the database are returned
- **Security**:
  - Password field is always excluded from responses
  - Only Admin role can access this endpoint
  - Requires valid JWT authentication

---

### POST /users/me/profile-picture

Uploads or replaces the authenticated user's profile picture. The image is uploaded to Cloudinary and the URL is stored in the user's profile. Only accessible by authenticated users.

**Endpoint:** `POST /api/users/me/profile-picture`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `profilePicture` | file | ✅ | Image file (JPEG, PNG, GIF, WebP) |

#### File Validation

- **Allowed formats:** JPEG, PNG, GIF, WebP
- **Maximum size:** 5MB
- **Dimensions:** Automatically resized to 500x500px (maintains aspect ratio)
- **Format:** Converted to JPG with 80% quality

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Profile picture uploaded successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john.doe@student.guc.edu.eg",
    "role": "Student",
    "firstName": "John",
    "lastName": "Doe",
    "profilePicture": {
      "url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/nazamly/profile-pictures/user-507f1f77bcf86cd799439011-1696416600000.jpg",
      "publicId": "nazamly/profile-pictures/user-507f1f77bcf86cd799439011-1696416600000"
    },
    "updatedAt": "2025-10-17T10:30:00.000Z"
  }
}
```

##### Error Responses

**No File Provided (400 Bad Request)**
```json
{
  "message": "No file uploaded. Please provide a profile picture."
}
```

**Invalid File Type (400 Bad Request)**
```json
{
  "message": "Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed."
}
```

**File Too Large (400 Bad Request)**
```json
{
  "message": "File too large. Maximum size is 5MB."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Upload Failed (500 Internal Server Error)**
```json
{
  "message": "Failed to upload profile picture",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Using curl
```bash
curl -X POST http://localhost:5000/api/users/me/profile-picture \
  -H "Cookie: token=<your-jwt-token>" \
  -F "profilePicture=@/path/to/image.jpg"
```

##### Using Postman
1. Create a new POST request to `http://localhost:5000/api/users/me/profile-picture`
2. Go to the "Body" tab
3. Select "form-data"
4. Add a new field:
   - Key: `profilePicture`
   - Type: Select "File" from dropdown
   - Value: Choose your image file
5. Ensure your JWT token is set in cookies or Authorization header
6. Click "Send"

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Profile picture uploaded successfully |
| 400 | Bad Request - No file, invalid file type, or file too large |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Upload failed or server error |

#### Behavior

- **First Upload**: Creates new profile picture entry
- **Replacement**: If user already has a profile picture, the old image is deleted from Cloudinary before uploading the new one
- **Automatic Processing**: 
  - Image is automatically resized to 500x500px
  - Maintains aspect ratio with padding if needed
  - Converted to JPG format for consistency
  - 80% quality to balance size and appearance

#### Notes

- **Cloudinary Integration**:
  - Images are stored in `nazamly/profile-pictures` folder
  - Filenames include user ID and timestamp for uniqueness
  - Old images are automatically deleted when replaced
- **Security**:
  - File type validation on both multer middleware and Cloudinary upload
  - File size limit enforced by multer (5MB)
  - Only authenticated users can upload
- **Image Optimization**:
  - Automatic resize to 500x500px reduces storage costs
  - Maintains professional appearance across the application
  - Consistent JPG format ensures compatibility
- **Error Handling**:
  - Validates file presence and type before upload
  - Cloudinary errors are caught and returned with meaningful messages
  - Old image cleanup happens before new upload to avoid orphaned files

---

### DELETE /users/me/profile-picture

Deletes the authenticated user's profile picture from both Cloudinary and the database. Only accessible by authenticated users who have a profile picture.

**Endpoint:** `DELETE /api/users/me/profile-picture`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Profile picture deleted successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john.doe@student.guc.edu.eg",
    "role": "Student",
    "firstName": "John",
    "lastName": "Doe",
    "updatedAt": "2025-10-17T11:00:00.000Z"
  }
}
```

##### Error Responses

**No Profile Picture (404 Not Found)**
```json
{
  "message": "No profile picture found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Deletion Failed (500 Internal Server Error)**
```json
{
  "message": "Failed to delete profile picture",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X DELETE http://localhost:5000/api/users/me/profile-picture \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using curl with Authorization header
```bash
curl -X DELETE http://localhost:5000/api/users/me/profile-picture \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using Postman
1. Create a new DELETE request to `http://localhost:5000/api/users/me/profile-picture`
2. Ensure your JWT token is set in cookies or Authorization header
3. Click "Send"

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Profile picture deleted successfully |
| 404 | Not Found - User has no profile picture to delete |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Deletion failed or server error |

#### Behavior

- **Complete Removal**: Deletes image from both Cloudinary and database
- **Field Removal**: Uses MongoDB `$unset` operator to completely remove the `profilePicture` field from the user document
- **Idempotent**: Calling multiple times returns 404 after first successful deletion

#### Notes

- **Cloudinary Cleanup**:
  - Image is permanently deleted from Cloudinary storage
  - Uses the stored `publicId` to identify the image
  - Cloudinary errors are caught and logged but don't fail the operation (database field is still removed)
- **Database Update**:
  - Uses MongoDB `$unset` operator to completely remove the field
  - Not just setting to `null` or `undefined` - the field is removed entirely
- **Security**:
  - Users can only delete their own profile picture
  - Authentication required
- **Error Handling**:
  - Returns 404 if user has no profile picture
  - Gracefully handles Cloudinary deletion errors
  - Ensures database is updated even if Cloudinary deletion fails

---

### PATCH /users/:userId/role

Updates a user's role. Only accessible by Admin users. Cannot change your own role to prevent accidental lockout.

**Endpoint:** `PATCH /api/users/:userId/role`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to update |

#### Request Body

```json
{
  "role": "EventOffice"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `role` | string | ✅ | New role for the user | `Student`, `Staff`, `TA`, `Professor`, `Vendor`, `Admin`, `EventOffice` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "User role updated successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "jane.smith@guc.edu.eg",
    "role": "EventOffice",
    "status": "Active",
    "adminName": "Jane Smith",
    "updatedAt": "2025-10-17T12:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Role is required"
}
```
```json
{
  "message": "Invalid role. Must be one of: Student, Staff, TA, Professor, Vendor, Admin, EventOffice"
}
```
```json
{
  "message": "Invalid user ID format"
}
```

**Self-Update Attempt (403 Forbidden)**
```json
{
  "message": "You cannot change your own role"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to update user role",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Promote user to EventOffice
```bash
curl -X PATCH http://localhost:5000/api/users/507f1f77bcf86cd799439011/role \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "role": "EventOffice"
  }'
```

##### Change role to Professor
```bash
curl -X PATCH http://localhost:5000/api/users/507f1f77bcf86cd799439012/role \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "role": "Professor"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User role updated successfully |
| 400 | Bad Request - Validation error or invalid user ID |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - Not authorized or attempting self-update |
| 404 | Not Found - User with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only Admin users can update user roles
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Self-Update Prevention**:
  - Admins cannot change their own role
  - Prevents accidental lockout or privilege escalation issues
  - Returns 403 Forbidden if attempted
- **Valid Roles**:
  - Must be one of the predefined roles
  - Case-sensitive validation
- **Security**:
  - Protected fields (password, status) cannot be changed through this endpoint
  - Uses separate service method with explicit `allowRoleUpdate` flag
  - Password is never returned in responses
- **Audit Trail**:
  - Updates the `updatedAt` timestamp automatically
  - Consider implementing logging for role changes (future enhancement)

---

### PATCH /users/:userId/status

Updates a user's account status (Active or Blocked). Only accessible by Admin users. Cannot change your own status to prevent accidental lockout.

**Endpoint:** `PATCH /api/users/:userId/status`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to update |

#### Request Body

```json
{
  "status": "Blocked"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `status` | string | ✅ | New status for the user | `Active`, `Blocked` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "User status updated successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john.doe@student.guc.edu.eg",
    "role": "Student",
    "status": "Blocked",
    "firstName": "John",
    "lastName": "Doe",
    "updatedAt": "2025-10-17T12:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Status is required"
}
```
```json
{
  "message": "Invalid status. Must be either Active or Blocked"
}
```
```json
{
  "message": "Invalid user ID format"
}
```

**Self-Update Attempt (403 Forbidden)**
```json
{
  "message": "You cannot change your own status"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: EventOffice"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to update user status",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Block a user
```bash
curl -X PATCH http://localhost:5000/api/users/507f1f77bcf86cd799439011/status \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "Blocked"
  }'
```

##### Unblock (activate) a user
```bash
curl -X PATCH http://localhost:5000/api/users/507f1f77bcf86cd799439012/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "status": "Active"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User status updated successfully |
| 400 | Bad Request - Validation error or invalid user ID |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - Not authorized or attempting self-update |
| 404 | Not Found - User with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Status Effects

| Status | Effect |
|--------|--------|
| `Active` | User can login and use the system normally |
| `Blocked` | User cannot login. Existing sessions are invalidated. |

#### Notes

- **Authentication**:
  - Only Admin users can update user status
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Self-Update Prevention**:
  - Admins cannot change their own status
  - Prevents accidental lockout
  - Returns 403 Forbidden if attempted
- **Valid Statuses**:
  - Only `Active` and `Blocked` are valid
  - Case-sensitive validation
- **Login Implications**:
  - Blocked users cannot login even with correct credentials
  - The login endpoint checks status before creating session
  - Consider invalidating existing sessions when blocking (future enhancement)
- **Security**:
  - Protected fields (password, role) cannot be changed through this endpoint
  - Uses separate service method with explicit `allowStatusUpdate` flag
  - Password is never returned in responses
- **Use Cases**:
  - Block abusive or policy-violating users
  - Temporarily suspend accounts pending investigation
  - Reactivate previously blocked accounts
- **Audit Trail**:
  - Updates the `updatedAt` timestamp automatically
  - Consider implementing logging for status changes (future enhancement)

---

### DELETE /users/:userId

Soft deletes a user account. Only accessible by Admin users. Cannot delete your own account to prevent accidental lockout. The user is marked as deleted but not permanently removed from the database.

**Endpoint:** `DELETE /api/users/:userId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | ✅ | MongoDB ObjectId of the user to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "User deleted successfully",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john.doe@student.guc.edu.eg",
    "role": "Student",
    "firstName": "John",
    "lastName": "Doe",
    "deletedAt": "2025-10-17T13:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Invalid user ID format"
}
```

**Self-Deletion Attempt (403 Forbidden)**
```json
{
  "message": "You cannot delete your own account"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**User Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to delete user",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Delete a user
```bash
curl -X DELETE http://localhost:5000/api/users/507f1f77bcf86cd799439011 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X DELETE http://localhost:5000/api/users/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - User deleted successfully |
| 400 | Bad Request - Invalid user ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - Not authorized or attempting self-deletion |
| 404 | Not Found - User with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Soft Delete Behavior

- **Not Permanent**: User is not removed from database
- **Marked as Deleted**: `deletedAt` timestamp is set to current date/time
- **Query Exclusion**: Soft-deleted users are automatically excluded from queries
- **Data Preservation**: All user data remains in database for audit/recovery
- **Can Be Restored**: Future functionality can restore deleted users (requires separate endpoint)

#### Effects of Deletion

| Effect | Description |
|--------|-------------|
| Login | Cannot login (treated as non-existent account) |
| API Queries | Excluded from all user list endpoints |
| Relationships | Related data (events, registrations) remains intact |
| Email | Email becomes available for new registration |

#### Notes

- **Authentication**:
  - Only Admin users can delete user accounts
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Self-Deletion Prevention**:
  - Admins cannot delete their own account
  - Prevents accidental lockout from the system
  - Returns 403 Forbidden if attempted
- **Soft Delete vs Hard Delete**:
  - Soft delete preserves data integrity and audit trails
  - Hard delete would permanently remove the user and could break relationships
  - Recommended for most use cases to maintain historical data
- **Data Cleanup**:
  - User's events remain in the system (with creator reference intact)
  - User's registrations remain in the system
  - User's applications remain in the system
  - Consider implementing cascade deletion rules if needed (future enhancement)
- **Restoration**:
  - Deleted users can potentially be restored by clearing the `deletedAt` field
  - Requires separate admin endpoint (future enhancement)
- **Email Reuse**:
  - Since soft-deleted users are excluded from email uniqueness checks
  - The email becomes available for new registrations
  - Consider warning if email was previously used
- **Use Cases**:
  - Remove inactive or policy-violating accounts
  - GDPR/privacy compliance (right to be forgotten)
  - Administrative cleanup of test or duplicate accounts
- **Audit Trail**:
  - `deletedAt` timestamp provides deletion record
  - Consider logging which admin performed the deletion (future enhancement)

---

## Vendor Endpoints

### GET /vendor/bazaars

Retrieves a list of upcoming bazaar events with pagination. Only accessible by users with Vendor role.

**Endpoint:** `GET /api/vendor/bazaars`

**Authentication:** Required  
**Roles Allowed:** `Vendor`  

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `page` | integer | ❌ | 1 | Page number for pagination |
| `limit` | integer | ❌ | 10 | Number of bazaars per page |

#### Response

**Success (200 OK)**
```json
{
  "message": "Upcoming bazaars retrieved successfully",
  "data": [
    {
      "_id": "67012d4c9f4a1c001d567890",
      "name": "Spring Craft Bazaar",
      "startDate": "2025-11-15T09:00:00.000Z",
      "endDate": "2025-11-15T18:00:00.000Z",
      "location": "Main Campus Square",
      "description": "A vibrant spring bazaar featuring local artisans and vendors",
      "vendors": [
        "Acme Crafts",
        "Tech Solutions Inc.",
        "Green Market Co."
      ]
    },
    {
      "_id": "67012d4c9f4a1c001d567891",
      "name": "Tech Startup Showcase",
      "startDate": "2025-12-01T10:00:00.000Z",
      "endDate": "2025-12-01T17:00:00.000Z",
      "location": "Innovation Hub",
      "description": "Showcase of the latest tech startups and innovations",
      "vendors": []
    }
  ],
  "pagination": {
    "total": 15,
    "page": 1,
    "limit": 10,
    "pages": 2
  }
}
```

#### Notes

- The `vendors` field is an array of company names (strings) for vendors with approved booth applications for that bazaar.
- The list is deduplicated and may be empty if no vendors are approved yet.

### GET /vendor/me/applications

Retrieve a vendor's booth applications. The endpoint supports filtering by application status and pagination. If `status` is omitted, all applications for the vendor are returned.

**Endpoint:** `GET /api/vendor/me/applications`

**Authentication:** Required  
**Roles Allowed:** `Vendor`

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `status` | string | ❌ | - | Filter by application status. Allowed values: `pending`, `approved`, `rejected` |
| `page` | integer | ❌ | 1 | Page number for pagination |
| `limit` | integer | ❌ | 10 | Number of applications per page |

#### Response

**Success (200 OK)**
```json
{
  "message": "Vendor applications retrieved successfully",
  "data": [
    {
      "_id": "6501d4c9f4a1c001d567890",
      "vendor": { "_id": "64f...", "firstName": "Ali", "lastName": "Khan", "CompanyName": "ACME" },
      "event": { "_id":"67012d...","name":"Spring Craft Bazaar" },
      "boothSize": "3x3",
      "attendees": [{ "name": "Ali", "email": "ali@example.com" }],
      "status": "pending",
      "submittedAt": "2025-10-07T09:00:00.000Z",
      "setupDuration": null,
      "setupLocation": null
    }
  ],
  "pagination": {
    "total": 4,
    "page": 1,
    "limit": 10,
    "pages": 1
  }
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "No applications found"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation failed",
  "errors": ["Status must be one of pending, approved, rejected"]
}
```

---

### DELETE /vendor/me/applications/:id

Cancel a booth application. Vendors can only cancel their own applications and only if the participation fee has NOT been paid. Applications that have already been paid for cannot be cancelled through this endpoint.

**Endpoint:** `DELETE /api/vendor/me/applications/:id`

**Authentication:** Required  
**Roles Allowed:** `Vendor`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the booth application to cancel |

#### Response

**Success (200 OK)**
```json
{
  "message": "Application cancelled successfully",
  "data": {
    "applicationId": "6501d4c9f4a1c001d567890",
    "status": "pending",
    "eventName": "Spring Craft Bazaar",
    "cancelledAt": "2025-11-28T15:30:00.000Z"
  }
}
```

**Application Already Paid (400 Bad Request)**
```json
{
  "message": "Cannot cancel application - participation fee has already been paid. Please contact admin for refund."
}
```

**Cannot Cancel Rejected Application (400 Bad Request)**
```json
{
  "message": "Cannot cancel a rejected application"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Application not found or you do not have permission to cancel it"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to cancel application"
}
```

#### Example Requests

##### Using curl
```bash
curl -X DELETE http://localhost:5000/api/vendor/me/applications/6501d4c9f4a1c001d567890 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X DELETE http://localhost:5000/api/vendor/me/applications/6501d4c9f4a1c001d567890 \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript (fetch)
```javascript
const applicationId = '6501d4c9f4a1c001d567890';

const response = await fetch(`http://localhost:5000/api/vendor/me/applications/${applicationId}`, {
  method: 'DELETE',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer YOUR_JWT_TOKEN'
  }
});

const data = await response.json();
console.log(data.message);
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Application cancelled successfully |
| 400 | Bad Request - Payment already made or rejected application |
| 401 | Unauthorized - Missing or invalid authentication token |
| 404 | Not Found - Application not found or not owned by vendor |
| 500 | Internal Server Error - Server-side error occurred |

#### Business Rules

**CAN Cancel:**
- ✅ Pending applications (not paid)
- ✅ Approved applications (not paid yet)
- ✅ On-hold applications (not paid)

**CANNOT Cancel:**
- ❌ Rejected applications (already processed by admin)
- ❌ Any application where payment has been made
- ❌ Applications that don't belong to the vendor

#### Notes

- **Payment Verification**:
  - System checks Transaction model for any payment records
  - If payment found, cancellation is blocked
  - Prevents revenue loss and maintains payment integrity
  
- **Ownership Validation**:
  - Vendors can only cancel their own applications
  - Application ID must match the authenticated vendor's ID
  
- **Application Deletion**:
  - Successful cancellation permanently deletes the application
  - Cannot be recovered after deletion
  - Booth slot becomes available again for other vendors
  
- **Status Restrictions**:
  - Rejected applications cannot be cancelled (already final)
  - Encourages vendors to cancel unwanted applications before admin review
  
- **Payment Deadline**:
  - If approved, vendors have 3 days to pay (see `paymentDeadline` field)
  - Can cancel anytime within those 3 days before payment
  - After payment, must contact admin for refund
  
- **Use Cases**:
  - Vendor changed mind before payment
  - Applied to wrong event
  - Found better booth opportunity
  - Company policy changed
  
- **Frontend Integration**:
  - Show "Cancel" button only for unpaid applications
  - Hide button for rejected or paid applications
  - Confirm cancellation before API call
  - Refresh application list after successful cancellation

---

### GET /vendor/me/documents

Retrieves the authenticated vendor's uploaded documents including tax card, company logo, and profile picture. This endpoint returns the Cloudinary URLs and public IDs for each document if they have been uploaded.

**Endpoint:** `GET /api/vendor/me/documents`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Vendor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Vendor documents retrieved successfully",
  "data": {
    "taxCard": {
      "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/vendors/tax-cards/vendor_123_taxcard.pdf",
      "publicId": "vendors/tax-cards/vendor_123_taxcard"
    },
    "companyLogo": {
      "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/vendors/logos/vendor_123_logo.png",
      "publicId": "vendors/logos/vendor_123_logo"
    },
    "profilePicture": {
      "url": "https://res.cloudinary.com/demo/image/upload/v1234567890/vendors/profiles/vendor_123_profile.jpg",
      "publicId": "vendors/profiles/vendor_123_profile"
    }
  }
}
```

**Note:** Any document that hasn't been uploaded will have `undefined` or `null` values.

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Access denied. User is not a vendor"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "User not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Internal server error while fetching vendor documents"
}
```

#### Example Requests

##### Using curl
```bash
curl -X GET http://localhost:5000/api/vendor/me/documents \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X GET http://localhost:5000/api/vendor/me/documents \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript (fetch)
```javascript
const response = await fetch('http://localhost:5000/api/vendor/me/documents', {
  method: 'GET',
  credentials: 'include', // Include cookies
  headers: {
    'Authorization': 'Bearer YOUR_JWT_TOKEN'
  }
});

const data = await response.json();
console.log(data.data.taxCard.url);
```

##### Using PowerShell
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_JWT_TOKEN"
}

$response = Invoke-RestMethod -Uri "http://localhost:5000/api/vendor/me/documents" `
    -Method Get `
    -Headers $headers

$response.data.companyLogo.url
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Documents retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not a vendor |
| 404 | Not Found - User not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Vendor-Only Access**:
  - Only users with `Vendor` role can access this endpoint
  - Returns 403 error if non-vendor user attempts access
- **Document Fields**:
  - `taxCard`: Tax registration document (PDF or image)
  - `companyLogo`: Company logo image (PNG, JPG, etc.)
  - `profilePicture`: Vendor profile picture (PNG, JPG, etc.)
- **Cloudinary URLs**:
  - All URLs are secure HTTPS links from Cloudinary CDN
  - `publicId` can be used for document updates or deletion
- **Optional Documents**:
  - Documents are optional during vendor signup
  - Missing documents will be returned as `undefined` or `null`
  - Vendors can update documents later via PATCH endpoint
- **Security**:
  - URLs are publicly accessible once retrieved (for display purposes)
  - Only the vendor who owns the documents can retrieve them
- **Use Cases**:
  - Display vendor documents in profile settings
  - Verify uploaded documents before booth applications
  - Check which documents need to be uploaded

---

**No Content (404 Not Found)**
```json
{
  "message": "No upcoming bazaars found",
  "data": []
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | Success - Upcoming bazaars retrieved |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - User role not authorized (must be Vendor) |
| 404 | Not Found - No upcoming bazaars available |
| 500 | Internal Server Error |

#### Example Request

```bash
curl -X GET http://localhost:5000/api/vendor/bazaars?page=1&limit=5 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Notes

- Only bazaar events with `type: 'Bazaar'` are returned
- Only events with `status: 'Published'` are included
- Only events with `startDate` in the future are shown
- Results are sorted by `startDate` in ascending order (earliest first)
- Returns only essential bazaar information: name, dates, location, and description

### POST /vendor/applications

Unified endpoint for vendor booth applications. Allows a vendor to apply for either a bazaar booth (tied to a specific event) or a platform booth (not tied to any event) based on the `type` field in the request body. Only accessible by users with Vendor role.

**Upon successful submission, all EventsOffice and Admin users will receive a notification about the new pending vendor application (Requirement 74).**

**Endpoint:** `POST /api/vendor/applications`

**Authentication:** Required  
**Roles Allowed:** `Vendor`  
**Content-Type:** `application/json` or `multipart/form-data` (when uploading attendee IDs)

#### Request Body

The request body varies based on the application type (`bazaar` or `booth`):

##### For Bazaar Applications (`type: "bazaar"`)
```json
{
  "type": "bazaar",
  "eventId": "67012d4c9f4a1c001d567890",
  "attendees": [
    {
      "name": "John Doe",
      "email": "john.doe@company.com"
    },
    {
      "name": "Jane Smith", 
      "email": "jane.smith@company.com"
    }
  ],
  "boothSize": "3x3m"
}
```

##### For Platform Booth Applications (`type: "booth"`)
```json
{
  "type": "booth",
  "attendees": [
    {
      "name": "John Doe",
      "email": "john.doe@company.com"
    },
    {
      "name": "Jane Smith",
      "email": "jane.smith@company.com"
    }
  ],
  "boothSize": "4x4m",
  "setupDuration": 6,
  "setupLocation": "Hall A, Zone 3"
}
```

##### Attendee ID Document Uploads (Optional)

For both bazaar and platform booth applications, you can optionally upload ID documents for each attendee by sending the request as `multipart/form-data`:

**Form Fields:**
- `attendeeIds[]`: Image files (JPG, PNG, etc.) containing ID documents
- All other fields: Include as form data fields

**File Requirements:**
- **Format:** JPG, PNG, GIF, WebP images or PDF documents
- **Size:** Maximum 5MB per file
- **Limit:** Up to 5 attendee ID files (matching the attendee limit)
- **Organization:** Files are uploaded to Cloudinary folder: `nazamly/booth-applications/{applicationId}/attendees/`

**Example with cURL:**
```bash
curl -X POST "http://localhost:5000/api/vendor/applications" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "type=bazaar" \
  -F "eventId=67012d4c9f4a1c001d567890" \
  -F "attendees[0][name]=John Doe" \
  -F "attendees[0][email]=john@company.com" \
  -F "attendees[1][name]=Jane Smith" \
  -F "attendees[1][email]=jane@company.com" \
  -F "boothSize=3x3m" \
  -F "attendeeIds[0]=@/path/to/john_id.jpg" \
  -F "attendeeIds[1]=@/path/to/jane_id.jpg"
```

#### Request Body Parameters

| Parameter | Type | Required | Description | Constraints |
|-----------|------|----------|-------------|-------------|
| `type` | string | ✅ | Application type | Must be `"bazaar"` or `"booth"` |
| `eventId` | string | ✅* | MongoDB ObjectId of the bazaar event | *Required only for `type: "bazaar"` |
| `attendees` | array | ✅ | List of people attending | Max 5 attendees |
| `attendees[].name` | string | ✅ | Full name of attendee | Non-empty string |
| `attendees[].email` | string | ✅ | Email address of attendee | Valid email format |
| `boothSize` | string | ✅ | Requested booth size | Non-empty string |
| `setupDuration` | number | ✅** | Setup duration in hours | **Required only for `type: "booth"`. Min 1, Max 4 weeks |
| `setupLocation` | string | ✅** | Preferred setup location | **Required only for `type: "booth"`. Non-empty string |
| `attendeeIds[]` | files | ❌ | ID documents for attendees | Optional image files, max 5 files |

#### Response

**Success (201 Created) - Bazaar Application**
```json
{
  "message": "Bazaar booth application submitted successfully",
  "data": {
    "applicationId": "67012d4c9f4a1c001d567892",
    "applicationType": "bazaar",
    "status": "pending",
    "submittedAt": "2025-10-05T14:30:00.000Z",
    "event": {
      "_id": "67012d4c9f4a1c001d567890",
      "name": "Spring Craft Bazaar",
      "startDate": "2025-11-15T09:00:00.000Z",
      "endDate": "2025-11-15T18:00:00.000Z",
      "location": "Main Campus Square"
    },
    "attendees": [
      {
        "name": "John Doe",
        "email": "john.doe@company.com",
        "idDocument": {
          "url": "https://res.cloudinary.com/nazamly/image/upload/v123/nazamly/booth-applications/67012d4c9f4a1c001d567892/attendees/attendee_0_id_1697123456789.jpg",
          "publicId": "nazamly/booth-applications/67012d4c9f4a1c001d567892/attendees/attendee_0_id_1697123456789"
        }
      },
      {
        "name": "Jane Smith",
        "email": "jane.smith@company.com",
        "idDocument": {
          "url": "https://res.cloudinary.com/nazamly/image/upload/v124/nazamly/booth-applications/67012d4c9f4a1c001d567892/attendees/attendee_1_id_1697123456790.jpg",
          "publicId": "nazamly/booth-applications/67012d4c9f4a1c001d567892/attendees/attendee_1_id_1697123456790"
        }
      }
    ],
    "boothSize": "3x3m"
  }
}
```

> **Note:** The `idDocument` field is only present for attendees who had ID documents uploaded during application submission.

**Success (201 Created) - Platform Booth Application**
```json
{
  "message": "Platform booth application submitted successfully",
  "data": {
    "applicationId": "67012d4c9f4a1c001d567893",
    "applicationType": "platform",
    "status": "pending",
    "submittedAt": "2025-10-05T15:45:00.000Z",
    "attendees": [
      {
        "name": "John Doe",
        "email": "john.doe@company.com"
      },
      {
        "name": "Jane Smith",
        "email": "jane.smith@company.com"
      }
    ],
    "boothSize": "4x4m",
    "setupDuration": 6,
    "setupLocation": "Hall A, Zone 3",
    "event": null
  }
}
```

#### Error Responses

**Missing Type Field (400 Bad Request)**
```json
{
  "message": "Application type is required",
  "error": "Please specify type as \"bazaar\" or \"booth\" in request body"
}
```

**Invalid Type (400 Bad Request)**
```json
{
  "message": "Invalid application type",
  "error": "Type must be either \"bazaar\" or \"booth\""
}
```

**Missing Event ID for Bazaar (400 Bad Request)**
```json
{
  "message": "Event ID is required for bazaar applications",
  "error": "Please provide eventId in request body for bazaar applications"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation failed",
  "errors": ["Event ID must be exactly 24 characters long"]
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Duplicate Application (409 Conflict)**
```json
{
  "message": "You have already applied to this bazaar",
  "applicationId": "67012d4c9f4a1c001d567892",
  "status": "pending"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Application submitted successfully |
| 400 | Bad Request - Invalid data, missing required fields, or validation constraints not met |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - User role not authorized (must be Vendor) |
| 404 | Not Found - Event not found (for bazaar applications) |
| 409 | Conflict - Vendor already applied to this bazaar or has pending platform application |
| 500 | Internal Server Error |

#### Example Requests

##### Apply to Bazaar Event
```bash
curl -X POST http://localhost:5000/api/vendor/applications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "bazaar",
    "eventId": "67012d4c9f4a1c001d567890",
    "attendees": [
      {
        "name": "John Doe",
        "email": "john.doe@company.com"
      },
      {
        "name": "Jane Smith",
        "email": "jane.smith@company.com"
      }
    ],
    "boothSize": "3x3m"
  }'
```

##### Apply for Platform Booth
```bash
curl -X POST http://localhost:5000/api/vendor/applications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "booth",
    "attendees": [
      {
        "name": "John Doe",
        "email": "john.doe@company.com"
      },
      {
        "name": "Jane Smith",
        "email": "jane.smith@company.com"
      }
    ],
    "boothSize": "4x4m",
    "setupDuration": 6,
    "setupLocation": "Hall A, Zone 3"
  }'
```

#### Validation Rules

##### Bazaar Applications (`type: "bazaar"`)
- **Event Constraints**:
  - `eventId` must be provided and valid (24-character hex string)
  - Event must exist and be of type 'Bazaar'
  - Event must have status 'Published'
  - Event start date must be in the future
  - Registration deadline (if set) must not have passed
  
- **Application Constraints**:
  - Vendor can only have one application per bazaar
  - At least 1 attendee required, maximum 5 attendees
  - All attendees must have valid name and email
  - Booth size is required and cannot be empty

##### Platform Booth Applications (`type: "booth"`)
- **Booth Constraints**:
  - Booth size is required and cannot be empty
  - Setup duration must be between 1 and 4 weeks
  - Setup location is required and cannot be empty

- **Application Constraints**:
  - Vendor can only have one pending platform booth application at a time
  - Platform booths are independent of events
  - Returns 409 Conflict if vendor already has a pending platform application

##### Common Validation
- **Attendee Constraints**:
  - At least 1 attendee required, maximum 5 attendees
  - All attendees must have valid name and email
  - Email must be in valid format

#### Notes

- **Unified Endpoint**: Single endpoint handles both bazaar and platform booth applications based on `type` field
- **Type-Specific Validation**: Different validation rules apply based on application type
- **Response Format**: All responses include `applicationType` field to clarify the type of application created
- **Backward Compatibility**: This replaces the separate `/vendor/bazaars/:eventId/apply` and `/vendor/platform/apply` endpoints
- **Platform vs Event Booths**: Platform booths are permanent installations not tied to specific events, unlike bazaar booths which are event-specific

---

## Payment Endpoints

### POST /payments/stripe/intent/:eventId

Create a Stripe payment intent for event registration (card payment). Returns client secret for frontend to process payment.

**Endpoint:** `POST /api/payments/stripe/intent/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Payment intent created successfully",
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_1234567890",
  "amount": 50,
  "currency": "usd",
  "eventName": "React Workshop"
}
```

##### Error Responses

**Free Event (400 Bad Request)**
```json
{
  "message": "This event is free. No payment required."
}
```

**Already Registered (400 Bad Request)**
```json
{
  "message": "You are already registered for this event"
}
```

#### Notes
- Use `clientSecret` in frontend to process payment with Stripe
- Payment intent amount is in event's price (converted to cents internally)
- After payment succeeds, call `/payments/stripe/finalize` to complete registration

---

### POST /payments/stripe/finalize

Finalize Stripe payment and create event registration after successful payment.

**Endpoint:** `POST /api/payments/stripe/finalize`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "paymentIntentId": "pi_1234567890"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `paymentIntentId` | string | ✅ | Stripe payment intent ID | Must start with 'pi_' |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Registration completed successfully",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "price": 50
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    },
    "registrationData": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@student.guc.edu.eg",
      "universityId": "12345",
      "role": "Student"
    },
    "paymentDetails": {
      "amount": 50,
      "method": "Card",
      "transactionId": "pi_1234567890",
      "status": "Completed",
      "paidAt": "2025-11-23T10:30:00.000Z"
    },
    "status": "Registered",
    "registeredAt": "2025-11-23T10:30:00.000Z"
  },
  "paymentIntentId": "pi_1234567890"
}
```

##### Already Processed (200 OK)

```json
{
  "message": "Registration already processed",
  "registration": { /* registration object */ }
}
```

##### Error Responses

**Payment Not Completed (400 Bad Request)**
```json
{
  "message": "Payment not completed. Status: requires_payment_method"
}
```

**Invalid Payment Intent (400 Bad Request)**
```json
{
  "message": "Must be a valid Stripe payment intent ID (starts with pi_)"
}
```

#### Notes
- Verifies payment status with Stripe before creating registration
- Idempotent: Safe to call multiple times (checks for existing registration)
- Creates transaction record for audit trail

---

## Wallet Endpoints

The wallet system allows users to store funds for event payments and receive refunds. All wallet endpoints require authentication.

### GET /wallet/balance

Get the authenticated user's wallet balance.

**Endpoint:** `GET /api/wallet/balance`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Wallet balance retrieved successfully",
  "walletBalance": 500,
  "currency": "USD"
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/wallet/balance \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Wallet balance retrieved |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- Returns current wallet balance
- Wallet balance can be used for event registration payments
- Balance is updated automatically on payments and refunds

---

### GET /wallet/transactions

Get the authenticated user's wallet transaction history with pagination and filtering.

**Endpoint:** `GET /api/wallet/transactions`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |
| `type` | string | - | Filter by transaction type | `PAYMENT`, `REFUND`, `DEPOSIT` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Transaction history retrieved successfully",
  "transactions": [
    {
      "_id": "507f1f77bcf86cd799439030",
      "user": "507f1f77bcf86cd799439011",
      "amount": -50,
      "type": "PAYMENT",
      "description": "Paid for React Workshop",
      "metadata": {
        "event": "507f1f77bcf86cd799439013",
        "registration": "507f1f77bcf86cd799439020",
        "eventName": "React Workshop",
        "paymentMethod": "Wallet"
      },
      "balanceBefore": 500,
      "balanceAfter": 450,
      "createdAt": "2025-10-05T14:30:00.000Z"
    },
    {
      "_id": "507f1f77bcf86cd799439031",
      "user": "507f1f77bcf86cd799439011",
      "amount": 50,
      "type": "REFUND",
      "description": "Refund for Node.js Workshop (cancelled more than 14 days before event)",
      "metadata": {
        "event": "507f1f77bcf86cd799439014",
        "registration": "507f1f77bcf86cd799439021",
        "eventName": "Node.js Workshop"
      },
      "balanceBefore": 450,
      "balanceAfter": 500,
      "createdAt": "2025-10-06T10:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 15,
    "page": 1,
    "limit": 20,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

#### Example Requests

##### Get all transactions
```bash
curl -X GET http://localhost:5000/api/wallet/transactions \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by transaction type
```bash
curl -X GET "http://localhost:5000/api/wallet/transactions?type=REFUND&page=1&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Transactions retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- **Transaction Types**:
  - `PAYMENT`: Deduction for event registration (negative amount)
  - `REFUND`: Refund from cancelled registration (positive amount)
- **Amount Sign**: Negative = deduction, Positive = addition
- **Balance Tracking**: Each transaction records balance before and after

---

### GET /wallet/refunds

Get the authenticated user's refund history (convenience endpoint - transactions filtered by REFUND type).

**Endpoint:** `GET /api/wallet/refunds`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Refund history retrieved successfully",
  "refunds": [
    {
      "_id": "507f1f77bcf86cd799439031",
      "user": "507f1f77bcf86cd799439011",
      "amount": 50,
      "type": "REFUND",
      "description": "Refund for Node.js Workshop (cancelled more than 14 days before event)",
      "metadata": {
        "event": "507f1f77bcf86cd799439014",
        "registration": "507f1f77bcf86cd799439021",
        "eventName": "Node.js Workshop"
      },
      "balanceBefore": 450,
      "balanceAfter": 500,
      "createdAt": "2025-10-06T10:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 20,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/wallet/refunds \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Refund history retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- This is a convenience endpoint equivalent to `GET /api/wallet/transactions?type=REFUND`
- Shows all refunds from cancelled event registrations
- Refunds are credited to wallet regardless of original payment method (Card or Wallet)

---

### GET /wallet/payments

Get the authenticated user's payment history (convenience endpoint - transactions filtered by PAYMENT type).

**Endpoint:** `GET /api/wallet/payments`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Payment history retrieved successfully",
  "payments": [
    {
      "_id": "507f1f77bcf86cd799439030",
      "user": "507f1f77bcf86cd799439011",
      "amount": -50,
      "type": "PAYMENT",
      "description": "Paid for React Workshop",
      "metadata": {
        "event": "507f1f77bcf86cd799439013",
        "registration": "507f1f77bcf86cd799439020",
        "eventName": "React Workshop",
        "paymentMethod": "Wallet"
      },
      "balanceBefore": 500,
      "balanceAfter": 450,
      "createdAt": "2025-10-05T14:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 10,
    "page": 1,
    "limit": 20,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/wallet/payments \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Payment history retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- This is a convenience endpoint equivalent to `GET /api/wallet/transactions?type=PAYMENT`
- Shows all payments for event registrations
- Includes both Wallet and Card payments

---

### POST /wallet/deposit

Create a Stripe payment intent for wallet top-up. Returns client secret for frontend to process payment.

**Endpoint:** `POST /api/wallet/deposit`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "amount": 100
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `amount` | number | ✅ | Amount to deposit | Min: 1, Max: 10000 |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Deposit payment intent created successfully",
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_1234567890",
  "amount": 100,
  "currency": "usd"
}
```

##### Error Responses

**Invalid Amount (400 Bad Request)**
```json
{
  "message": "Minimum deposit amount is $1"
}
```
```json
{
  "message": "Maximum deposit amount is $10,000"
}
```

#### Example Request

```bash
curl -X POST http://localhost:5000/api/wallet/deposit \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{"amount": 100}'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Payment intent created successfully |
| 400 | Bad Request - Invalid amount |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- Use `clientSecret` in frontend to process payment with Stripe Elements
- After payment succeeds in Stripe, call `/wallet/deposit/finalize` to complete the deposit
- Minimum deposit: $1, Maximum deposit: $10,000

---

### POST /wallet/deposit/finalize

Finalize wallet deposit after successful Stripe payment. Updates wallet balance and creates transaction record.

**Endpoint:** `POST /api/wallet/deposit/finalize`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "paymentIntentId": "pi_1234567890"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `paymentIntentId` | string | ✅ | Stripe payment intent ID | Must start with 'pi_' |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Deposit completed successfully",
  "depositAmount": 100,
  "previousBalance": 50,
  "newBalance": 150,
  "currency": "USD"
}
```

##### Error Responses

**Invalid Payment Intent (400 Bad Request)**
```json
{
  "message": "Valid payment intent ID is required"
}
```

**Payment Not Completed (400 Bad Request)**
```json
{
  "message": "Payment not completed. Status: requires_payment_method"
}
```

**Invalid Type (400 Bad Request)**
```json
{
  "message": "Invalid payment intent type"
}
```

**Wrong User (403 Forbidden)**
```json
{
  "message": "Payment intent does not belong to this user"
}
```

#### Example Request

```bash
curl -X POST http://localhost:5000/api/wallet/deposit/finalize \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{"paymentIntentId": "pi_1234567890"}'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Deposit completed successfully |
| 400 | Bad Request - Invalid payment intent or payment not completed |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Payment intent belongs to another user |
| 500 | Internal Server Error |

#### Notes

- Verifies payment status with Stripe before updating balance
- Creates a DEPOSIT transaction record for audit trail
- Returns previous and new balance for frontend display

---

## Registration Endpoints

### POST /registrations/:eventId

Register for a workshop or trip event. Supports free events and wallet payments. For card payments, use payment endpoints instead.

**Endpoint:** `POST /api/registrations/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to register for |

#### Request Body

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@student.guc.edu.eg",
  "universityId": "12345",
  "paymentMethod": "Wallet"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `firstName` | string | ✅ | User's first name | Min: 2 chars, Max: 50 chars |
| `lastName` | string | ✅ | User's last name | Min: 2 chars, Max: 50 chars |
| `email` | string | ✅ | User's email address | Must be valid email format |
| `universityId` | string | ✅ | University/Staff ID | Required for record-keeping |
| `paymentMethod` | string | ❌ | Payment method | 'Wallet' for wallet payment, omit for free events |

#### Responses

##### Success Response - Free Event (201 Created)

```json
{
  "message": "Successfully registered for event",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-11-15T14:00:00.000Z",
      "endDate": "2025-11-15T17:00:00.000Z",
      "price": 0
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    },
    "registrationData": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@student.guc.edu.eg",
      "universityId": "12345",
      "role": "Student"
    },
    "status": "Registered",
    "registeredAt": "2025-10-05T14:30:00.000Z",
    "createdAt": "2025-10-05T14:30:00.000Z",
    "updatedAt": "2025-10-05T14:30:00.000Z"
  }
}
```

##### Success Response - Wallet Payment (201 Created)

```json
{
  "message": "Successfully registered for event",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "price": 50
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    },
    "registrationData": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@student.guc.edu.eg",
      "universityId": "12345",
      "role": "Student"
    },
    "paymentDetails": {
      "amount": 50,
      "method": "Wallet",
      "transactionId": "507f1f77bcf86cd799439025",
      "status": "Completed",
      "paidAt": "2025-10-05T14:30:00.000Z"
    },
    "status": "Registered",
    "registeredAt": "2025-10-05T14:30:00.000Z"
  },
  "walletBalance": 450
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "First name is required"
}
```
```json
{
  "message": "Please provide a valid email address"
}
```

**Payment Required (400 Bad Request)**
```json
{
  "message": "Paid events require payment. Use wallet payment or /payments/stripe endpoints."
}
```

**Insufficient Wallet Balance (400 Bad Request)**
```json
{
  "message": "Insufficient wallet balance. Required: 50, Available: 30"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Invalid Event Type (400 Bad Request)**
```json
{
  "message": "Registration is only available for Workshops and Trips"
}
```

**Event Not Published (400 Bad Request)**
```json
{
  "message": "Registration is only allowed for published events"
}
```

**Registration Closed (400 Bad Request)**
```json
{
  "message": "Registration deadline has passed"
}
```

**Event Started (400 Bad Request)**
```json
{
  "message": "Cannot register for events that have already started"
}
```

**Already Registered (400 Bad Request)**
```json
{
  "message": "You are already registered for this event"
}
```

**Event Full (400 Bad Request)**
```json
{
  "message": "Event has reached maximum capacity"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

#### Example Requests

##### Using curl with cookie
```bash
curl -X POST http://localhost:5000/api/registrations/507f1f77bcf86cd799439013 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@student.guc.edu.eg",
    "universityId": "12345"
  }'
```

##### Using curl with Authorization header
```bash
curl -X POST http://localhost:5000/api/registrations/507f1f77bcf86cd799439013 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "firstName": "Jane",
    "lastName": "Smith",
    "email": "jane.smith@guc.edu.eg",
    "universityId": "67890"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Successfully registered for event |
| 400 | Bad Request - Validation error, already registered, capacity full, etc. |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Event not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Allowed Event Types**: Only Workshops and Trips allow registration
- **Automatic Role Detection**: User's role is automatically added from JWT token
- **Capacity Check**: System checks if event has reached maximum capacity
- **Deadline Enforcement**: Registrations blocked after deadline or event start
- **Duplicate Prevention**: Users cannot register twice for the same event
- **Record Keeping**: Registration data is stored separately for historical purposes

---

### DELETE /registrations/:eventId

Cancel registration for an event. Only accessible by Students, Staff, TAs, and Professors.

**Endpoint:** `DELETE /api/registrations/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Responses

##### Success Response - No Refund (200 OK)

```json
{
  "message": "Registration cancelled successfully",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-11-15T14:00:00.000Z",
      "endDate": "2025-11-15T17:00:00.000Z",
      "price": 0
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    },
    "status": "Cancelled",
    "cancelledAt": "2025-10-06T10:00:00.000Z",
    "updatedAt": "2025-10-06T10:00:00.000Z"
  }
}
```

##### Success Response - With Refund (200 OK)

```json
{
  "message": "Registration cancelled successfully. Refund of 50 EGP has been added to your wallet.",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "price": 50,
      "startDate": "2025-11-15T14:00:00.000Z"
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "john.doe@student.guc.edu.eg",
      "role": "Student"
    },
    "paymentDetails": {
      "amount": 50,
      "method": "Wallet",
      "status": "Refunded",
      "paidAt": "2025-10-05T14:30:00.000Z",
      "refundedAt": "2025-10-06T10:00:00.000Z"
    },
    "status": "Cancelled",
    "cancelledAt": "2025-10-06T10:00:00.000Z"
  },
  "refundAmount": 50,
  "walletBalance": 500
}
```

##### Error Responses

**Not Registered (404 Not Found)**
```json
{
  "message": "No active registration found for this event"
}
```

**Event Started (400 Bad Request)**
```json
{
  "message": "Cannot cancel registration for events that have already started"
}
```

**Cancellation Too Late (400 Bad Request)**
```json
{
  "message": "Cancellations must be made at least 14 days before the event. No refund available."
}
```

#### Example Request

```bash
curl -X DELETE http://localhost:5000/api/registrations/507f1f77bcf86cd799439013 \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registration cancelled successfully |
| 400 | Bad Request - Event has started |
| 401 | Unauthorized - Authentication required |
| 404 | Not Found - No active registration found |
| 500 | Internal Server Error |

#### Notes

- **Cancellation Policy**: 
  - Cannot cancel after event has started
  - For paid events, refund is only available if cancelled at least 14 days before event start
  - All refunds are credited to wallet balance regardless of original payment method
- **Status Update**: Registration status changes from 'Registered' to 'Cancelled'
- **Refund Processing**: Automatic refund to wallet for eligible cancellations
- **Capacity Release**: Cancelled registrations free up event capacity

---

### GET /registrations/my-registrations

Get the authenticated user's own event registrations with pagination and filtering.

**Endpoint:** `GET /api/registrations/my-registrations`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 10 | Number of items per page | Min: 1, Max: 100 |
| `status` | string | - | Filter by registration status | `Registered`, `Cancelled`, `Attended`, `NoShow` |
| `eventId` | string | - | Filter by specific event ID | Valid MongoDB ObjectId |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Registrations retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "event": {
        "_id": "507f1f77bcf86cd799439013",
        "name": "React Workshop",
        "type": "Workshop",
        "location": "Computer Lab A",
        "startDate": "2025-11-15T14:00:00.000Z",
        "endDate": "2025-11-15T17:00:00.000Z",
        "price": 50,
        "capacity": 30,
        "professorName": "Dr. Sarah Johnson"
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@student.guc.edu.eg",
        "universityId": "12345",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-10-05T14:30:00.000Z",
      "createdAt": "2025-10-05T14:30:00.000Z",
      "updatedAt": "2025-10-05T14:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "message": "Registrations retrieved successfully",
  "data": [],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "pages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

#### Example Requests

##### Get all registrations
```bash
curl -X GET http://localhost:5000/api/registrations/my-registrations \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by status
```bash
curl -X GET "http://localhost:5000/api/registrations/my-registrations?status=Registered" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Pagination
```bash
curl -X GET "http://localhost:5000/api/registrations/my-registrations?page=2&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registrations retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- **Sorted by Date**: Results sorted by registration date (newest first)
- **Event Details**: Includes full event information with each registration
- **Pagination**: Standard pagination with metadata

---

### GET /registrations/:eventId/check

Check if the authenticated user is registered for a specific event.

**Endpoint:** `GET /api/registrations/:eventId/check`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Responses

##### Registered (200 OK)

```json
{
  "isRegistered": true,
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-11-15T14:00:00.000Z",
      "endDate": "2025-11-15T17:00:00.000Z"
    },
    "status": "Registered",
    "registeredAt": "2025-10-05T14:30:00.000Z"
  }
}
```

##### Not Registered (200 OK)

```json
{
  "isRegistered": false,
  "registration": null
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/check \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Check completed successfully |
| 400 | Bad Request - Invalid event ID |
| 401 | Unauthorized - Authentication required |
| 500 | Internal Server Error |

#### Notes

- **Quick Check**: Efficient endpoint for UI to check registration status
- **Excludes Cancelled**: Only returns active registrations
- **Use Case**: Display "Register" vs "Already Registered" button

---

### GET /registrations/event/:eventId

Get all registrations for a specific event with statistics. Admin and EventOffice only.

**Endpoint:** `GET /api/registrations/event/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin`, `EventOffice`

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 10 | Number of items per page | Min: 1, Max: 100 |
| `status` | string | - | Filter by registration status | `Registered`, `Cancelled`, `Attended`, `NoShow` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event registrations retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "user": {
        "_id": "507f1f77bcf86cd799439011",
        "email": "john.doe@student.guc.edu.eg",
        "role": "Student",
        "firstName": "John",
        "lastName": "Doe",
        "universityId": "12345"
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@student.guc.edu.eg",
        "universityId": "12345",
        "role": "Student"
      },
      "status": "Registered",
      "registeredAt": "2025-10-05T14:30:00.000Z",
      "createdAt": "2025-10-05T14:30:00.000Z",
      "updatedAt": "2025-10-05T14:30:00.000Z"
    }
  ],
  "stats": {
    "total": 25,
    "registered": 20,
    "cancelled": 3,
    "attended": 0,
    "noShow": 2
  },
  "pagination": {
    "total": 25,
    "page": 1,
    "limit": 10,
    "pages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

#### Example Requests

##### Get all registrations for an event
```bash
curl -X GET http://localhost:5000/api/registrations/event/507f1f77bcf86cd799439013 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by status
```bash
curl -X GET "http://localhost:5000/api/registrations/event/507f1f77bcf86cd799439013?status=Registered" \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Registrations retrieved successfully |
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 500 | Internal Server Error |

#### Notes

- **Admin Only**: Only Admin and EventOffice roles can access
- **Statistics**: Includes breakdown of registration statuses
- **Export Ready**: Data suitable for attendance tracking and exports
- **Sorted by Date**: Results sorted by registration date (newest first)

---

### POST /registrations/:eventId/rate

Rate an event that the user attended. Only accessible by Students, Staff, TAs, and Professors who are registered for the event.

**Endpoint:** `POST /api/registrations/:eventId/rate`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to rate |

#### Request Body

```json
{
  "rating": 5,
  "review": "Excellent workshop! Learned a lot about React hooks and state management."
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `rating` | number | ✅ | Rating value from 1 to 5 | Must be integer between 1-5 |
| `review` | string | ❌ | Optional review text | Max: 1000 characters, can be empty or null |

#### Business Rules

Users can rate an event if:
- ✅ They are registered for the event
- ✅ They have not cancelled their registration
- ✅ The event has ended (current date > event's end date)
- ✅ They have not rated this event before

Users **cannot** rate if:
- ❌ Not registered for the event
- ❌ Cancelled their registration
- ❌ Event has not ended yet
- ❌ Already rated this event (one rating per user)

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event rated successfully",
  "registration": {
    "_id": "507f1f77bcf86cd799439020",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-10-11T14:54:00.000Z",
      "endDate": "2025-10-11T17:54:00.000Z",
      "averageRating": 4.5,
      "totalRatings": 12
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "email": "student@student.guc.edu.eg",
      "role": "Student",
      "firstName": "John",
      "lastName": "Doe"
    },
    "rating": 5,
    "review": "Excellent workshop! Learned a lot about React hooks and state management.",
    "ratedAt": "2025-11-15T19:30:00.000Z",
    "status": "Registered",
    "registeredAt": "2025-10-05T14:30:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Rating must be at least 1"
}
```
```json
{
  "message": "Rating must be at most 5"
}
```
```json
{
  "message": "Review must not exceed 1000 characters"
}
```

**Not Registered (404 Not Found)**
```json
{
  "message": "You are not registered for this event"
}
```

**Cancelled Registration (400 Bad Request)**
```json
{
  "message": "Cannot rate an event you cancelled"
}
```

**Event Not Ended (400 Bad Request)**
```json
{
  "message": "Cannot rate an event that has not ended yet"
}
```

**Already Rated (400 Bad Request)**
```json
{
  "message": "You have already rated this event. Each user can only rate once."
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

#### Example Requests

##### Rate with review
```bash
curl -X POST http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/rate \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "rating": 5,
    "review": "Great workshop! Very informative and well-organized."
  }'
```

##### Rate without review
```bash
curl -X POST http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/rate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "rating": 4
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event rated successfully |
| 400 | Bad Request - Validation error or business rule violation |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Event or registration not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **One Rating Per User**: Each user can only rate an event once
- **Post-Event Only**: Ratings can only be submitted after the event has ended
- **Automatic Aggregation**: Event's average rating is automatically calculated and updated
- **Average Rating Precision**: Rounded to 1 decimal place (e.g., 4.5, 3.7)
- **Review Optional**: Users can rate without writing a review
- **Character Limit**: Reviews are limited to 1000 characters

---

### GET /registrations/:eventId/ratings

Get all ratings and reviews for a specific event. Public endpoint - no authentication required.

**Endpoint:** `GET /api/registrations/:eventId/ratings`

#### Authentication

**Required:** No  
**Access:** Public (anyone can view ratings)

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 10 | Number of items per page | Min: 1, Max: 100 |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Ratings retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "rating": 5,
      "review": "Excellent workshop! Learned a lot about React hooks.",
      "ratedAt": "2025-11-15T19:30:00.000Z",
      "user": {
        "_id": "507f1f77bcf86cd799439011",
        "firstName": "John",
        "lastName": "Doe",
        "role": "Student"
      },
      "registrationData": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "student@student.guc.edu.eg",
        "role": "Student"
      }
    },
    {
      "_id": "507f1f77bcf86cd799439021",
      "rating": 4,
      "review": "Good content, but could be more hands-on.",
      "ratedAt": "2025-11-14T15:20:00.000Z",
      "user": {
        "_id": "507f1f77bcf86cd799439012",
        "firstName": "Jane",
        "lastName": "Smith",
        "role": "Staff"
      },
      "registrationData": {
        "firstName": "Jane",
        "lastName": "Smith",
        "email": "jane.smith@guc.edu.eg",
        "role": "Staff"
      }
    },
    {
      "_id": "507f1f77bcf86cd799439022",
      "rating": 5,
      "review": null,
      "ratedAt": "2025-11-13T10:15:00.000Z",
      "user": {
        "_id": "507f1f77bcf86cd799439013",
        "firstName": "Ahmed",
        "lastName": "Hassan",
        "role": "TA"
      },
      "registrationData": {
        "firstName": "Ahmed",
        "lastName": "Hassan",
        "email": "ahmed.hassan@guc.edu.eg",
        "role": "TA"
      }
    }
  ],
  "pagination": {
    "total": 25,
    "page": 1,
    "limit": 10,
    "pages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "message": "Ratings retrieved successfully",
  "data": [],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "pages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching ratings"
}
```

#### Example Requests

##### Get first page of ratings
```bash
curl -X GET http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/ratings
```

##### Get ratings with pagination
```bash
curl -X GET "http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/ratings?page=2&limit=20"
```

##### Using fetch in JavaScript
```javascript
fetch('http://localhost:5000/api/registrations/507f1f77bcf86cd799439013/ratings?limit=10')
  .then(response => response.json())
  .then(data => console.log(data.data))
  .catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Ratings retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid event ID format |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Public Access**: No authentication required - anyone can view ratings
- **Sorted by Date**: Results sorted by rating date (newest first)
- **User Privacy**: Only includes user's first name, last name, and role
- **Null Reviews**: Some ratings may not have review text (shown as null)
- **Pagination**: Use pagination for events with many ratings
- **Use Case**: Display ratings on event details page for all visitors

---

## Comment Endpoints

### POST /comments/event/:eventId

Add a comment to an event. Only accessible by Students, Staff, TAs, and Professors who attended the event.

**Endpoint:** `POST /api/comments/event/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to comment on |

#### Request Body

```json
{
  "comment": "This was an excellent workshop! Learned a lot about React hooks and state management."
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `comment` | string | ✅ | Comment text | Min: 1 character, Max: 2000 characters |

#### Business Rules

Users can comment on an event if:
- ✅ They are registered for the event
- ✅ They have not cancelled their registration
- ✅ The event has ended (current date > event's end date)

Users **cannot** comment if:
- ❌ Not registered for the event
- ❌ Cancelled their registration
- ❌ Event has not ended yet

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Comment added successfully",
  "comment": {
    "_id": "673abc123def456789012345",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-10-11T14:54:00.000Z",
      "endDate": "2025-10-11T17:54:00.000Z"
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "email": "student@student.guc.edu.eg",
      "role": "Student"
    },
    "comment": "This was an excellent workshop! Learned a lot about React hooks and state management.",
    "createdAt": "2025-11-16T10:30:00.000Z",
    "updatedAt": "2025-11-16T10:30:00.000Z",
    "editedAt": null
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Comment cannot be empty"
}
```
```json
{
  "message": "Comment must not exceed 2000 characters"
}
```

**Not Registered (400 Bad Request)**
```json
{
  "message": "You must be registered for this event to comment"
}
```

**Cancelled Registration (400 Bad Request)**
```json
{
  "message": "Cannot comment on an event you cancelled"
}
```

**Event Not Ended (400 Bad Request)**
```json
{
  "message": "Cannot comment on an event that has not ended yet"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

#### Example Requests

##### Add a comment
```bash
curl -X POST http://localhost:5000/api/comments/event/507f1f77bcf86cd799439013 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "comment": "Great workshop! Very informative and well-organized."
  }'
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/comments/event/507f1f77bcf86cd799439013', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  credentials: 'include',
  body: JSON.stringify({
    comment: 'Great workshop! Very informative and well-organized.'
  })
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Comment added successfully |
| 400 | Bad Request - Validation error or business rule violation |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Event not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Post-Event Only**: Comments can only be added after the event has ended
- **Multiple Comments**: Users can add multiple comments to the same event
- **Character Limit**: Comments are limited to 2000 characters
- **Edit Support**: Comments can be edited later via PUT endpoint
- **Soft Delete**: Deleted comments are soft-deleted, not permanently removed

---

### GET /comments/event/:eventId

Get all comments for a specific event. Public endpoint - no authentication required.

**Endpoint:** `GET /api/comments/event/:eventId`

#### Authentication

**Required:** No  
**Access:** Public (anyone can view comments)

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |
| `sortOrder` | string | desc | Sort order by creation date | `asc`, `desc` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comments retrieved successfully",
  "data": [
    {
      "_id": "673abc123def456789012345",
      "comment": "Excellent workshop! Learned a lot about React hooks.",
      "user": {
        "_id": "507f1f77bcf86cd799439011",
        "firstName": "John",
        "lastName": "Doe",
        "role": "Student"
      },
      "createdAt": "2025-11-16T10:30:00.000Z",
      "updatedAt": "2025-11-16T10:30:00.000Z",
      "editedAt": null
    },
    {
      "_id": "673abc123def456789012346",
      "comment": "Good content, but could be more hands-on. Overall great experience!",
      "user": {
        "_id": "507f1f77bcf86cd799439012",
        "firstName": "Jane",
        "lastName": "Smith",
        "role": "Staff"
      },
      "createdAt": "2025-11-15T15:20:00.000Z",
      "updatedAt": "2025-11-15T18:45:00.000Z",
      "editedAt": "2025-11-15T18:45:00.000Z"
    }
  ],
  "pagination": {
    "total": 35,
    "page": 1,
    "limit": 20,
    "pages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "message": "Comments retrieved successfully",
  "data": [],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 20,
    "pages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching comments"
}
```

#### Example Requests

##### Get comments (first page)
```bash
curl -X GET http://localhost:5000/api/comments/event/507f1f77bcf86cd799439013
```

##### Get comments with pagination and sorting
```bash
curl -X GET "http://localhost:5000/api/comments/event/507f1f77bcf86cd799439013?page=2&limit=10&sortOrder=asc"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/comments/event/507f1f77bcf86cd799439013?limit=10')
  .then(response => response.json())
  .then(data => console.log(data.data))
  .catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comments retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid event ID format |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Public Access**: No authentication required - anyone can view comments
- **Sorted by Date**: Results sorted by creation date (newest first by default)
- **User Privacy**: Only includes user's first name, last name, and role
- **Edit Indicator**: `editedAt` field shows if comment was edited
- **Pagination**: Use pagination for events with many comments

---

### GET /comments/my-comments

Get the authenticated user's own comments across all events.

**Endpoint:** `GET /api/comments/my-comments`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |
| `sortOrder` | string | desc | Sort order by creation date | `asc`, `desc` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comments retrieved successfully",
  "data": [
    {
      "_id": "673abc123def456789012345",
      "comment": "Excellent workshop! Learned a lot.",
      "event": {
        "_id": "507f1f77bcf86cd799439013",
        "name": "React Workshop",
        "type": "Workshop",
        "location": "Computer Lab A",
        "startDate": "2025-10-11T14:54:00.000Z",
        "endDate": "2025-10-11T17:54:00.000Z"
      },
      "createdAt": "2025-11-16T10:30:00.000Z",
      "updatedAt": "2025-11-16T10:30:00.000Z",
      "editedAt": null
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 20,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching comments"
}
```

#### Example Requests

```bash
curl -X GET http://localhost:5000/api/comments/my-comments \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comments retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

---

### PUT /comments/:commentId

Update a comment. Only the comment author can edit their own comments.

**Endpoint:** `PUT /api/comments/:commentId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor` (author only)  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `commentId` | string | ✅ | MongoDB ObjectId of the comment to update |

#### Request Body

```json
{
  "comment": "Updated: This was an excellent workshop! Learned a lot about React hooks, state management, and best practices."
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `comment` | string | ✅ | Updated comment text | Min: 1 character, Max: 2000 characters |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comment updated successfully",
  "comment": {
    "_id": "673abc123def456789012345",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-10-11T14:54:00.000Z",
      "endDate": "2025-10-11T17:54:00.000Z"
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "email": "student@student.guc.edu.eg",
      "role": "Student"
    },
    "comment": "Updated: This was an excellent workshop! Learned a lot about React hooks, state management, and best practices.",
    "createdAt": "2025-11-16T10:30:00.000Z",
    "updatedAt": "2025-11-16T11:15:00.000Z",
    "editedAt": "2025-11-16T11:15:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Comment cannot be empty"
}
```
```json
{
  "message": "Comment must not exceed 2000 characters"
}
```

**Not Author (400 Bad Request)**
```json
{
  "message": "You can only edit your own comments"
}
```

**Comment Deleted (400 Bad Request)**
```json
{
  "message": "Cannot edit a deleted comment"
}
```

**Comment Not Found (404 Not Found)**
```json
{
  "message": "Comment not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

#### Example Requests

```bash
curl -X PUT http://localhost:5000/api/comments/673abc123def456789012345 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "comment": "Updated: Great workshop with hands-on examples!"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comment updated successfully |
| 400 | Bad Request - Validation error or not comment author |
| 401 | Unauthorized - Missing or invalid authentication token |
| 404 | Not Found - Comment not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Author Only**: Users can only edit their own comments
- **Edit Timestamp**: `editedAt` field is automatically updated
- **No Time Limit**: Comments can be edited at any time after creation
- **Deleted Comments**: Cannot edit soft-deleted comments

---

### DELETE /comments/:commentId

Delete a comment (soft delete). Only the comment author can delete their own comments.

**Endpoint:** `DELETE /api/comments/:commentId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor` (author only)  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `commentId` | string | ✅ | MongoDB ObjectId of the comment to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comment deleted successfully"
}
```

##### Error Responses

**Not Author (400 Bad Request)**
```json
{
  "message": "You can only delete your own comments"
}
```

**Already Deleted (400 Bad Request)**
```json
{
  "message": "Comment is already deleted"
}
```

**Comment Not Found (404 Not Found)**
```json
{
  "message": "Comment not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

#### Example Requests

```bash
curl -X DELETE http://localhost:5000/api/comments/673abc123def456789012345 \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comment deleted successfully |
| 400 | Bad Request - Not comment author or already deleted |
| 401 | Unauthorized - Missing or invalid authentication token |
| 404 | Not Found - Comment not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Soft Delete**: Comments are not permanently removed from database
- **Author Only**: Users can only delete their own comments
- **Hidden from Views**: Deleted comments won't appear in GET requests
- **No Time Limit**: Comments can be deleted at any time

---

### DELETE /comments/admin/:commentId

Admin delete any inappropriate comment (Requirement 18). Admins can delete any comment regardless of author. A warning email is automatically sent to the comment author (Requirement 21).

**Endpoint:** `DELETE /api/comments/admin/:commentId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Admin` only  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `commentId` | string | ✅ | MongoDB ObjectId of the comment to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comment deleted successfully by admin"
}
```

##### Error Responses

**Already Deleted (400 Bad Request)**
```json
{
  "message": "Comment is already deleted"
}
```

**Comment Not Found (404 Not Found)**
```json
{
  "message": "Comment not found"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

#### Example Requests

```bash
# Delete inappropriate comment as admin
curl -X DELETE http://localhost:5000/api/comments/admin/673abc123def456789012345 \
  -H "Cookie: token=<admin-jwt-token>"
```

```bash
# Using Authorization header
curl -X DELETE http://localhost:5000/api/comments/admin/673abc123def456789012345 \
  -H "Authorization: Bearer <admin-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comment deleted successfully by admin |
| 400 | Bad Request - Comment already deleted |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not an admin |
| 404 | Not Found - Comment not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Admin Privilege**: Only admins can use this endpoint
- **No Author Check**: Admins can delete any comment, regardless of who created it
- **Automatic Email Notification**: A warning email is sent to the comment author notifying them of the deletion (Requirement 21)
- **Email Content**: Includes the deleted comment text, event name, community guidelines, and warning about repeated violations
- **Moderation Tool**: Use to remove inappropriate or offensive comments
- **Soft Delete**: Comments are soft-deleted, not permanently removed
- **Audit Trail**: Deletion timestamp recorded for accountability
- **Use Cases**:
  - Remove spam or abusive content
  - Delete inappropriate language
  - Moderate event discussions
  - Enforce community guidelines


---

### GET /comments/comment/:commentId

Get a single comment by its ID. Public endpoint - no authentication required.

**Endpoint:** `GET /api/comments/comment/:commentId`

#### Authentication

**Required:** No  
**Access:** Public (anyone can view individual comments)

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `commentId` | string | ✅ | MongoDB ObjectId of the comment |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Comment retrieved successfully",
  "comment": {
    "_id": "673abc123def456789012345",
    "comment": "Excellent workshop! Learned a lot.",
    "event": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "React Workshop",
      "type": "Workshop",
      "location": "Computer Lab A",
      "startDate": "2025-10-11T14:54:00.000Z",
      "endDate": "2025-10-11T17:54:00.000Z"
    },
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "email": "student@student.guc.edu.eg",
      "role": "Student"
    },
    "createdAt": "2025-11-16T10:30:00.000Z",
    "updatedAt": "2025-11-16T10:30:00.000Z",
    "editedAt": null
  }
}
```

##### Error Responses

**Invalid Comment ID (400 Bad Request)**
```json
{
  "message": "Invalid comment ID format"
}
```

**Comment Not Found (404 Not Found)**
```json
{
  "message": "Comment not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Comment not found"
}
```

#### Example Requests

```bash
curl -X GET http://localhost:5000/api/comments/comment/673abc123def456789012345
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Comment retrieved successfully |
| 400 | Bad Request - Invalid comment ID format |
| 404 | Not Found - Comment not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Public Access**: No authentication required
- **Full Details**: Returns complete comment with event and user info
- **Use Case**: Direct linking to specific comments

---

## Favorite Endpoints

### POST /favorites/:eventId

Add an event to user's favorites list. Only accessible by Students, Staff, TAs, and Professors.

**Endpoint:** `POST /api/favorites/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to add to favorites |

#### Request Body

No request body required.

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Event added to favorites successfully",
  "favorite": {
    "_id": "691f93a45e50bf05f4d72be6",
    "user": "68e3a0789d4d43bbcaf9a9d1",
    "event": {
      "_id": "68e3a3bc7126756bf38a5192",
      "name": "Advanced AI Workshop",
      "type": "Workshop",
      "description": "Deep dive into machine learning and neural networks",
      "location": "GUC Cairo",
      "startDate": "2025-12-11T09:00:00.000Z",
      "endDate": "2025-12-11T15:00:00.000Z",
      "status": "Published",
      "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed"
    },
    "addedAt": "2025-11-20T22:18:12.398Z",
    "createdAt": "2025-11-20T22:18:12.403Z",
    "updatedAt": "2025-11-20T22:18:12.403Z"
  }
}
```

##### Error Responses

**Event Already Favorited (400 Bad Request)**
```json
{
  "message": "Event is already in your favorites"
}
```

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

#### Example Requests

##### Add event to favorites
```bash
curl -X POST http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192 \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Event added to favorites successfully |
| 400 | Bad Request - Already favorited or validation error |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Event not found |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Unique Constraint**: Users can only favorite an event once
- **No Duplicates**: Attempting to favorite again returns an error
- **Event Details**: Response includes full event information
- **Timestamp**: `addedAt` tracks when the favorite was created

---

### GET /favorites

Get the authenticated user's favorite events with pagination and filtering.

**Endpoint:** `GET /api/favorites`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 20 | Number of items per page | Min: 1, Max: 100 |
| `type` | string | - | Filter by event type | `Workshop`, `Trip`, `Bazaar`, `Conference`, `GymSession` |
| `status` | string | - | Filter by event status | `Pending`, `Published`, `Cancelled`, `Rejected` |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Favorites retrieved successfully",
  "data": [
    {
      "_id": "691f93e25e50bf05f4d72c01",
      "user": "68e3a0789d4d43bbcaf9a9d1",
      "event": {
        "_id": "68e3a2d17126756bf38a517b",
        "name": "Advanced AI Workshop",
        "type": "Workshop",
        "description": "Deep dive into machine learning and neural networks",
        "location": "GUC Cairo",
        "startDate": "2025-12-10T09:00:00.000Z",
        "endDate": "2025-12-10T15:00:00.000Z",
        "status": "Published",
        "professorName": "Dr. Ahmed Hassan, Dr. Sara Mohamed",
        "capacity": 50,
        "price": null,
        "averageRating": 0,
        "totalRatings": 0
      },
      "addedAt": "2025-11-20T22:19:14.785Z",
      "createdAt": "2025-11-20T22:19:14.786Z",
      "updatedAt": "2025-11-20T22:19:14.786Z"
    },
    {
      "_id": "691f93e15e50bf05f4d72bfa",
      "user": "68e3a0789d4d43bbcaf9a9d1",
      "event": {
        "_id": "68e3a3bc7126756bf38a5192",
        "name": "React Advanced Workshop",
        "type": "Workshop",
        "description": "Advanced React patterns and best practices",
        "location": "Computer Lab B",
        "startDate": "2025-12-15T09:00:00.000Z",
        "endDate": "2025-12-15T17:00:00.000Z",
        "status": "Published",
        "professorName": "Dr. Sarah Johnson",
        "capacity": 30,
        "averageRating": 4.5,
        "totalRatings": 12
      },
      "addedAt": "2025-11-20T22:19:13.780Z",
      "createdAt": "2025-11-20T22:19:13.781Z",
      "updatedAt": "2025-11-20T22:19:13.781Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 20,
    "pages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Empty Results (200 OK)

```json
{
  "message": "Favorites retrieved successfully",
  "data": [],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 20,
    "pages": 0,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

**Invalid Query Parameters (400 Bad Request)**
```json
{
  "message": "Invalid query parameters",
  "errors": ["limit must be less than or equal to 100"]
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error while fetching favorites"
}
```

#### Example Requests

##### Get all favorites
```bash
curl -X GET http://localhost:5000/api/favorites \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Get favorites with pagination
```bash
curl -X GET "http://localhost:5000/api/favorites?page=1&limit=10" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Filter favorites by type
```bash
curl -X GET "http://localhost:5000/api/favorites?type=Workshop" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Filter by type and status
```bash
curl -X GET "http://localhost:5000/api/favorites?type=Trip&status=Published" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/favorites?type=Workshop&limit=10', {
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => console.log(data.data))
.catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Favorites retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Sorted by Date**: Results sorted by when added to favorites (newest first)
- **Full Event Details**: Includes all event information including ratings
- **Filter Support**: Can filter by event type and status
- **Pagination**: Use pagination for users with many favorites
- **Deleted Events**: Events that were deleted won't appear in results

---

### GET /favorites/:eventId/check

Check if a specific event is in the user's favorites list.

**Endpoint:** `GET /api/favorites/:eventId/check`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to check |

#### Responses

##### Success Response - Event is Favorited (200 OK)

```json
{
  "isFavorited": true,
  "favorite": {
    "_id": "691f93a45e50bf05f4d72be6",
    "user": "68e3a0789d4d43bbcaf9a9d1",
    "event": "68e3a3bc7126756bf38a5192",
    "addedAt": "2025-11-20T22:18:12.398Z",
    "createdAt": "2025-11-20T22:18:12.403Z",
    "updatedAt": "2025-11-20T22:18:12.403Z"
  }
}
```

##### Success Response - Event is Not Favorited (200 OK)

```json
{
  "isFavorited": false,
  "favorite": null
}
```

##### Error Responses

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error"
}
```

#### Example Requests

##### Check if event is favorited
```bash
curl -X GET http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192/check \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192/check', {
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  if (data.isFavorited) {
    console.log('Event is in favorites!');
  } else {
    console.log('Event is not in favorites');
  }
})
.catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Check completed successfully |
| 400 | Bad Request - Invalid event ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Boolean Response**: `isFavorited` is always a boolean
- **Favorite Details**: When favorited, includes full favorite object
- **Use Case**: Perfect for UI to show/hide favorite button state
- **Fast Check**: Efficient query for real-time UI updates

---

### DELETE /favorites/:eventId

Remove an event from user's favorites list.

**Endpoint:** `DELETE /api/favorites/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event to remove from favorites |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Event removed from favorites successfully"
}
```

##### Error Responses

**Event Not in Favorites (404 Not Found)**
```json
{
  "message": "Event is not in your favorites"
}
```

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

#### Example Requests

##### Remove event from favorites
```bash
curl -X DELETE http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192 \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/favorites/68e3a3bc7126756bf38a5192', {
  method: 'DELETE',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => console.log(data.message))
.catch(error => console.error('Error:', error));
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Event removed from favorites successfully |
| 400 | Bad Request - Invalid event ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Event is not in favorites |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Permanent Removal**: Favorite is deleted from database
- **Not an Error**: Returns 404 if event wasn't favorited
- **Idempotent**: Can be called multiple times safely
- **Use Case**: Unfavorite button in UI

---

## Court Endpoints

### GET /courts

Get all courts with their availability information. Authenticated users can view all courts (basketball, tennis, football) and their available time slots.

**Endpoint:** `GET /api/courts`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

| Parameter | Type | Required | Description | Valid Values |
|-----------|------|----------|-------------|--------------|
| `type` | string | No | Filter by court type | `Basketball`, `Tennis`, `Football` |
| `status` | string | No | Filter by court status | `Active`, `Maintenance`, `Closed` |
| `date` | string | No | Filter courts with available slots on this date | ISO date format (YYYY-MM-DD) |
| `page` | integer | No | Page number (default: 1) | Minimum: 1 |
| `limit` | integer | No | Items per page (default: 10) | 1-100 |

#### Success Response (200 OK)

```json
{
  "courts": [
    {
      "_id": "64f0c8e2a1b2c3d4e5f6a7b8",
      "name": "Main Basketball Court",
      "type": "Basketball",
      "location": "Sports Complex - Ground Floor",
      "capacity": 20,
      "amenities": ["Night lighting", "Scoreboard", "Seating area"],
      "status": "Active",
      "createdAt": "2025-10-01T10:00:00.000Z",
      "updatedAt": "2025-10-15T08:30:00.000Z"
    },
    {
      "_id": "64f0c8e2a1b2c3d4e5f6a7b9",
      "name": "Tennis Court 1",
      "type": "Tennis",
      "location": "Outdoor Sports Area",
      "capacity": 4,
      "amenities": ["Night lighting", "Net", "Seating"],
      "status": "Active",
      "createdAt": "2025-10-01T10:00:00.000Z",
      "updatedAt": "2025-10-10T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalCount": 8,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: Vendor"
}
```

**Invalid Type (400 Bad Request)**

```json
{
  "message": "Type must be one of: Basketball, Tennis, Football",
  "errors": ["Type must be one of: Basketball, Tennis, Football"]
}
```

**Invalid Date Format (400 Bad Request)**

```json
{
  "message": "Date must be in ISO format (YYYY-MM-DD)",
  "errors": ["Date must be in ISO format (YYYY-MM-DD)"]
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get all courts
```bash
curl -X GET http://localhost:5000/api/courts \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter basketball courts
```bash
curl -X GET "http://localhost:5000/api/courts?type=Basketball" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Filter by type and status
```bash
curl -X GET "http://localhost:5000/api/courts?type=Tennis&status=Active" \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Courts retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error |

#### Notes

- **Authentication Required**: All court endpoints require authentication
- **Authorized Roles**: Student, Staff, TA, Professor, and EventOffice can access
- **Static Information**: Returns only court facility information (no reservation data)
- **Reservation Availability**: Use the `/:courtId/available-slots` endpoint to check specific dates
- **Filtering**: Supports filtering by type and status
- **Pagination**: Results are paginated for better performance

---

### GET /courts/:courtId

Get detailed information about a specific court including its static facility information.

**Endpoint:** `GET /api/courts/:courtId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `courtId` | string | ✅ | Court ObjectId (24 hex characters) |

#### Success Response (200 OK)

```json
{
  "court": {
    "_id": "64f0c8e2a1b2c3d4e5f6a7b8",
    "name": "Main Basketball Court",
    "type": "Basketball",
    "location": "Sports Complex - Ground Floor",
    "capacity": 20,
    "amenities": ["Night lighting", "Scoreboard", "Seating area"],
    "status": "Active",
    "createdAt": "2025-10-01T10:00:00.000Z",
    "updatedAt": "2025-10-15T08:30:00.000Z"
  }
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: Vendor"
}
```

**Invalid Court ID (400 Bad Request)**

```json
{
  "message": "Invalid court ID format"
}
```

**Court Not Found (404 Not Found)**

```json
{
  "message": "Court not found"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/courts/64f0c8e2a1b2c3d4e5f6a7b8 \
  -H "Cookie: token=<your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Court retrieved successfully |
| 400 | Bad Request - Invalid court ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Court does not exist |
| 500 | Internal Server Error |

---

### GET /courts/:courtId/available-slots

Get all university time slots for a specific court on a specific date, showing which are available or booked. All slots follow the official university lecture schedule (90-minute slots).

**Endpoint:** `GET /api/courts/:courtId/available-slots`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `courtId` | string | ✅ | Court ObjectId (24 hex characters) |

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `date` | string | ✅ | Date for availability check (ISO format YYYY-MM-DD) |

#### University Time Slots

All slots are 90 minutes long, following the university lecture schedule:

| Slot | Start Time | End Time | Duration |
|------|------------|----------|----------|
| 1 | 08:15 | 09:45 | 90 min |
| 2 | 10:00 | 11:30 | 90 min |
| 3 | 11:45 | 13:15 | 90 min |
| 4 | 13:45 | 15:15 | 90 min |
| 5 | 15:45 | 17:15 | 90 min |

**Note:** Gaps between slots are operational buffers and are NOT bookable.

#### Success Response (200 OK)

```json
{
  "courtId": "64f0c8e2a1b2c3d4e5f6a7b8",
  "date": "2025-11-20",
  "slots": [
    {
      "startTime": "08:15",
      "endTime": "09:45",
      "duration": 90,
      "isAvailable": true,
      "status": "Available"
    },
    {
      "startTime": "10:00",
      "endTime": "11:30",
      "duration": 90,
      "isAvailable": false,
      "status": "Booked"
    },
    {
      "startTime": "11:45",
      "endTime": "13:15",
      "duration": 90,
      "isAvailable": true,
      "status": "Available"
    },
    {
      "startTime": "13:45",
      "endTime": "15:15",
      "duration": 90,
      "isAvailable": true,
      "status": "Available"
    },
    {
      "startTime": "15:45",
      "endTime": "17:15",
      "duration": 90,
      "isAvailable": false,
      "status": "Booked"
    }
  ],
  "totalSlots": 5,
  "availableCount": 3
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**

```json
{
  "message": "Forbidden: Vendor"
}
```

**Missing Parameters (400 Bad Request)**

```json
{
  "message": "Date is required",
  "errors": ["Date is required"]
}
```

**Invalid Date Format (400 Bad Request)**

```json
{
  "message": "Date must be in ISO format (YYYY-MM-DD)",
  "errors": ["Date must be in ISO format (YYYY-MM-DD)"]
}
```

**Invalid Court ID (400 Bad Request)**

```json
{
  "message": "Invalid court ID format"
}
```

**Court Not Found (404 Not Found)**

```json
{
  "message": "Court not found"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Check availability for a specific date
```bash
curl -X GET "http://localhost:5000/api/courts/64f0c8e2a1b2c3d4e5f6a7b8/available-slots?date=2025-11-20" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X GET "http://localhost:5000/api/courts/64f0c8e2a1b2c3d4e5f6a7b8/available-slots?date=2025-11-21" \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Slots retrieved successfully |
| 400 | Bad Request - Invalid date format or missing date parameter |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Court does not exist |
| 500 | Internal Server Error |

#### Notes

- **University Schedule**: Always returns all 5 official time slots for the specified date
- **Fixed Slots**: All slots are 90 minutes long following university lecture schedule
- **Gaps Not Bookable**: Gaps between slots are for operational transitions only
- **Real-time Availability**: Queries the CourtReservation collection for current bookings
- **Status Indicator**: Each slot shows whether it's `Available` or `Booked`
- **Performance**: Optimized with database indexes for fast queries

---

### POST /courts/:courtId/reserve

Create a new court reservation for a specific time slot. Users can only book from the 5 official university time slots.

**Endpoint:** `POST /api/courts/:courtId/reserve`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `Student`, `Staff`, `TA`, `Professor`, `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `courtId` | string | ✅ | Court ObjectId (24 hex characters) |

#### Request Body

```json
{
  "date": "2025-11-20",
  "startTime": "10:00"
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `date` | string | ✅ | Reservation date | ISO format (YYYY-MM-DD), cannot be in the past |
| `startTime` | string | ✅ | Start time | Must be one of: `08:15`, `10:00`, `11:45`, `13:45`, `15:45` |

**Note:** The `endTime` is automatically calculated (startTime + 90 minutes). You don't need to provide it.

#### Success Response (201 Created)

```json
{
  "message": "Reservation created successfully",
  "reservation": {
    "_id": "64b2c3d4e5f6g7h8i9j0k1l2",
    "court": {
      "_id": "64a1b2c3d4e5f6g7h8i9j0k1",
      "name": "Main Basketball Court",
      "type": "Basketball",
      "location": "Sports Complex - Ground Floor"
    },
    "user": {
      "_id": "64c3d4e5f6g7h8i9j0k1l2m3",
      "name": "John Doe",
      "email": "john.doe@student.guc.edu.eg"
    },
    "date": "2025-11-20T00:00:00.000Z",
    "startTime": "10:00",
    "endTime": "11:30",
    "status": "Confirmed",
    "createdAt": "2025-11-19T15:30:00.000Z",
    "updatedAt": "2025-11-19T15:30:00.000Z"
  }
}
```

#### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Date is required",
  "errors": ["Date is required"]
}
```
```json
{
  "message": "Start time must be one of the university time slots: 08:15, 10:00, 11:45, 13:45, 15:45",
  "errors": ["Start time must be one of the university time slots: 08:15, 10:00, 11:45, 13:45, 15:45"]
}
```
```json
{
  "message": "Cannot book reservations in the past",
  "errors": ["Cannot book reservations in the past"]
}
```

**Invalid Start Time (400 Bad Request)**
```json
{
  "message": "Invalid start time. Must be one of: 08:15, 10:00, 11:45, 13:45, 15:45"
}
```

**Court Not Active (400 Bad Request)**
```json
{
  "message": "Court is currently maintenance and cannot be booked"
}
```

**Court Not Found (400 Bad Request)**
```json
{
  "message": "Court not found"
}
```

**Invalid Court ID (400 Bad Request)**
```json
{
  "message": "Invalid court ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Vendor"
}
```

**Time Slot Conflict (409 Conflict)**
```json
{
  "message": "This time slot is already booked"
}
```

**Race Condition (409 Conflict)**
```json
{
  "message": "This time slot was just booked by another user. Please choose a different slot."
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Reserve morning slot
```bash
curl -X POST http://localhost:5000/api/courts/64f0c8e2a1b2c3d4e5f6a7b8/reserve \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "date": "2025-11-20",
    "startTime": "08:15"
  }'
```

##### Reserve afternoon slot with Bearer token
```bash
curl -X POST http://localhost:5000/api/courts/64f0c8e2a1b2c3d4e5f6a7b8/reserve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "date": "2025-11-21",
    "startTime": "13:45"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Reservation successful |
| 400 | Bad Request - Invalid input or court not available for booking |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 409 | Conflict - Time slot already booked (race condition or duplicate booking) |
| 500 | Internal Server Error |

#### Workflow

1. **User checks availability** - Calls `GET /:courtId/available-slots` with desired date
2. **User selects slot** - Chooses an available start time from the 5 university slots
3. **User creates reservation** - Calls this endpoint with court ID, date, and start time
4. **System validates** - Checks if start time is valid, court is active, date not in past
5. **System checks conflicts** - Queries Reservation collection for overlapping bookings
6. **Reservation created** - If no conflicts, creates confirmed reservation
7. **User receives confirmation** - Gets reservation details with populated court and user info

#### Notes

- **Fixed Time Slots**: Only the 5 official university time slots are valid
- **Auto-calculated End Time**: System automatically adds 90 minutes to start time
- **Race Condition Protection**: Database unique constraint prevents double-booking
- **Conflict Detection**: Checks for overlapping reservations before creating
- **Court Status Check**: Only Active courts can be booked
- **Past Date Validation**: Cannot book reservations for dates that have passed
- **User Association**: Reservation is automatically linked to authenticated user
- **Populated Response**: Includes populated court and user details for confirmation
- **Status**: All new reservations have status `Confirmed` by default

---

## Gym Endpoints

### GET /gym/schedule

Get the gym session schedule for a specific month. Shows all gym sessions like yoga, pilates, aerobics, Zumba, cross circuit, and kick-boxing.

**Endpoint:** `GET /api/gym/schedule`

#### Authentication

**Required:** No  
**Access:** Public (all users)

#### Query Parameters

| Parameter | Type | Required | Description | Valid Values |
|-----------|------|----------|-------------|--------------|
| `month` | integer | ✅ | Month number | 1-12 |
| `year` | integer | ✅ | Year | 2020-2100 |
| `sessionType` | string | No | Filter by session type | e.g., `yoga`, `pilates`, `aerobics`, `zumba` |
| `status` | string | No | Filter by status (default: Published) | `Pending`, `Published`, `Cancelled`, `Rejected` |

#### Success Response (200 OK)

```json
{
  "month": 10,
  "year": 2025,
  "totalSessions": 24,
  "sessionTypeCounts": {
    "Yoga": 6,
    "Pilates": 4,
    "Aerobics": 5,
    "Zumba": 4,
    "Cross Circuit": 3,
    "Kick-Boxing": 2
  },
  "schedule": {
    "2025-10-20": [
      {
        "_id": "64f0c8e2a1b2c3d4e5f6a7d1",
        "name": "Morning Yoga Session",
        "type": "GymSession",
        "sessionType": "Yoga",
        "description": "Relaxing morning yoga session for all levels",
        "location": "Gym Studio A",
        "startDate": "2025-10-20T08:00:00.000Z",
        "endDate": "2025-10-20T09:00:00.000Z",
        "durationMinutes": 60,
        "maxParticipants": 20,
        "status": "Published",
        "creator": {
          "_id": "60d5f483b60a2c1f8c9e4d2b",
          "email": "eventoffice@guc.edu.eg",
          "adminName": "Sarah Johnson"
        },
        "createdAt": "2025-09-15T10:00:00.000Z",
        "updatedAt": "2025-09-15T10:00:00.000Z"
      },
      {
        "_id": "64f0c8e2a1b2c3d4e5f6a7d2",
        "name": "Evening Zumba",
        "type": "GymSession",
        "sessionType": "Zumba",
        "description": "High-energy Zumba dance workout",
        "location": "Gym Studio B",
        "startDate": "2025-10-20T18:00:00.000Z",
        "endDate": "2025-10-20T19:00:00.000Z",
        "durationMinutes": 60,
        "maxParticipants": 30,
        "status": "Published",
        "creator": {
          "_id": "60d5f483b60a2c1f8c9e4d2b",
          "email": "eventoffice@guc.edu.eg",
          "adminName": "Sarah Johnson"
        },
        "createdAt": "2025-09-15T10:00:00.000Z",
        "updatedAt": "2025-09-15T10:00:00.000Z"
      }
    ],
    "2025-10-21": [
      {
        "_id": "64f0c8e2a1b2c3d4e5f6a7d3",
        "name": "Pilates Core Strength",
        "type": "GymSession",
        "sessionType": "Pilates",
        "description": "Core strengthening pilates class",
        "location": "Gym Studio A",
        "startDate": "2025-10-21T10:00:00.000Z",
        "endDate": "2025-10-21T11:00:00.000Z",
        "durationMinutes": 60,
        "maxParticipants": 15,
        "status": "Published",
        "creator": {
          "_id": "60d5f483b60a2c1f8c9e4d2b",
          "email": "eventoffice@guc.edu.eg",
          "adminName": "Sarah Johnson"
        },
        "createdAt": "2025-09-15T10:00:00.000Z",
        "updatedAt": "2025-09-15T10:00:00.000Z"
      }
    ]
  },
  "sessions": [
    "... flat array of all sessions ..."
  ]
}
```

#### Error Responses

**Missing Parameters (400 Bad Request)**

```json
{
  "message": "Month is required",
  "errors": ["Month is required"]
}
```

**Invalid Month (400 Bad Request)**

```json
{
  "message": "Month must be between 1 and 12",
  "errors": ["Month must be between 1 and 12"]
}
```

**Invalid Year (400 Bad Request)**

```json
{
  "message": "Year must be between 2020 and 2100",
  "errors": ["Year must be between 2020 and 2100"]
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get October 2025 schedule
```bash
curl -X GET "http://localhost:5000/api/gym/schedule?month=10&year=2025"
```

##### Filter by session type
```bash
curl -X GET "http://localhost:5000/api/gym/schedule?month=10&year=2025&sessionType=yoga"
```

##### Include pending sessions
```bash
curl -X GET "http://localhost:5000/api/gym/schedule?month=10&year=2025&status=Pending"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Schedule retrieved successfully |
| 400 | Bad Request - Invalid parameters |
| 500 | Internal Server Error |

#### Notes

- **Public Access**: No authentication required
- **Grouped by Date**: Sessions are organized by date for easy display
- **Statistics**: Includes total sessions and breakdown by session type
- **Flat Array**: Also includes a flat `sessions` array for alternative processing
- **Time Zone**: All dates are in UTC (ISO 8601 format)

---

### GET /gym/upcoming

Get upcoming gym sessions starting from the current date and time.

**Endpoint:** `GET /api/gym/upcoming`

#### Authentication

**Required:** No  
**Access:** Public (all users)

#### Query Parameters

| Parameter | Type | Required | Description | Valid Values |
|-----------|------|----------|-------------|--------------|
| `limit` | integer | No | Maximum number of sessions (default: 20) | 1-100 |
| `sessionType` | string | No | Filter by session type | e.g., `yoga`, `pilates`, `aerobics` |

#### Success Response (200 OK)

```json
{
  "count": 12,
  "sessions": [
    {
      "_id": "64f0c8e2a1b2c3d4e5f6a7d1",
      "name": "Morning Yoga Session",
      "type": "GymSession",
      "sessionType": "Yoga",
      "description": "Relaxing morning yoga session for all levels",
      "location": "Gym Studio A",
      "startDate": "2025-10-20T08:00:00.000Z",
      "endDate": "2025-10-20T09:00:00.000Z",
      "durationMinutes": 60,
      "maxParticipants": 20,
      "status": "Published",
      "creator": {
        "_id": "60d5f483b60a2c1f8c9e4d2b",
        "email": "eventoffice@guc.edu.eg",
        "adminName": "Sarah Johnson"
      },
      "createdAt": "2025-09-15T10:00:00.000Z",
      "updatedAt": "2025-09-15T10:00:00.000Z"
    }
  ]
}
```

#### Error Responses

**Invalid Limit (400 Bad Request)**

```json
{
  "message": "Limit must be between 1 and 100",
  "errors": ["Limit must be between 1 and 100"]
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Get next 20 sessions
```bash
curl -X GET http://localhost:5000/api/gym/upcoming
```

##### Get next 10 yoga sessions
```bash
curl -X GET "http://localhost:5000/api/gym/upcoming?limit=10&sessionType=yoga"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Upcoming sessions retrieved successfully |
| 400 | Bad Request - Invalid parameters |
| 500 | Internal Server Error |

#### Notes

- **Sorted by Date**: Results sorted by start date (earliest first)
- **Published Only**: Only returns published sessions
- **Future Sessions**: Only includes sessions with start date >= current time

---

### GET /gym/session-types

Get all available gym session types (e.g., yoga, pilates, aerobics, etc.).

**Endpoint:** `GET /api/gym/session-types`

#### Authentication

**Required:** No  
**Access:** Public (all users)

#### Success Response (200 OK)

```json
{
  "count": 6,
  "sessionTypes": [
    "Yoga",
    "Pilates",
    "Aerobics",
    "Zumba",
    "Cross Circuit",
    "Kick-Boxing"
  ]
}
```

#### Error Responses

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/gym/session-types
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Session types retrieved successfully |
| 500 | Internal Server Error |

#### Notes

- **Dynamic List**: Returns session types from actual published sessions
- **Useful for Filters**: Can be used to populate filter dropdowns in UI

---

### GET /gym/sessions/:sessionId

Get detailed information about a specific gym session.

**Endpoint:** `GET /api/gym/sessions/:sessionId`

#### Authentication

**Required:** No  
**Access:** Public (all users)

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | string | ✅ | Gym session ObjectId (24 hex characters) |

#### Success Response (200 OK)

```json
{
  "session": {
    "_id": "64f0c8e2a1b2c3d4e5f6a7d1",
    "name": "Morning Yoga Session",
    "type": "GymSession",
    "sessionType": "Yoga",
    "description": "Relaxing morning yoga session for all levels",
    "location": "Gym Studio A",
    "startDate": "2025-10-20T08:00:00.000Z",
    "endDate": "2025-10-20T09:00:00.000Z",
    "durationMinutes": 60,
    "maxParticipants": 20,
    "status": "Published",
    "creator": {
      "_id": "60d5f483b60a2c1f8c9e4d2b",
      "email": "eventoffice@guc.edu.eg",
      "adminName": "Sarah Johnson"
    },
    "createdAt": "2025-09-15T10:00:00.000Z",
    "updatedAt": "2025-09-15T10:00:00.000Z"
  }
}
```

#### Error Responses

**Invalid Session ID (400 Bad Request)**

```json
{
  "message": "Invalid session ID format"
}
```

**Session Not Found (404 Not Found)**

```json
{
  "message": "Gym session not found"
}
```

**Server Error (500 Internal Server Error)**

```json
{
  "message": "Server error",
  "error": "Detailed error message"
}
```

#### Example Request

```bash
curl -X GET http://localhost:5000/api/gym/sessions/64f0c8e2a1b2c3d4e5f6a7d1
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Session retrieved successfully |
| 400 | Bad Request - Invalid session ID format |
| 404 | Not Found - Session does not exist |
| 500 | Internal Server Error |

---

### POST /gym/sessions

Create a new gym session (e.g., yoga, pilates, aerobics, Zumba, cross circuit, kick-boxing). This endpoint is restricted to the Events Office.

**Endpoint:** `POST /api/gym/sessions`

#### Authentication

**Required:** Yes  
**Access:** EventOffice only (must provide a valid JWT; cookie `token` also supported)

#### Request Body

```json
{
  "date": "2025-10-20T08:00:00.000Z",
  "durationMinutes": 60,
  "type": "yoga",
  "maxParticipants": 20
}
```

#### Request Body Schema

| Field | Type | Required | Description | Valid Values |
|-------|------|----------|-------------|--------------|
| `date` | string (ISO 8601) | ✅ | Session date and time (UTC) | e.g., `2025-10-20T08:00:00.000Z` |
| `durationMinutes` | integer | ✅ | Duration in minutes | 15–360 |
| `type` | string | ✅ | Session type | `yoga`, `pilates`, `aerobics`, `zumba`, `cross circuit`, `kick-boxing` |
| `maxParticipants` | integer | No | Maximum number of participants | ≥ 0 (default: 0) |

#### Success Response (201 Created)

```json
{
  "message": "Gym session created successfully",
  "data": {
    "id": "64f0c8e2a1b2c3d4e5f6a7d1",
    "date": "2025-10-20T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 20
  }
}
```

#### Error Responses

**Unauthorized (401 Unauthorized)**

```json
{ "message": "Authentication required" }
```

**Forbidden (403 Forbidden)**

```json
{ "message": "Forbidden: <role>" }
```

**Validation Error (400 Bad Request)**

```json
{
  "message": "durationMinutes must be at least 15",
  "errors": ["durationMinutes must be at least 15"]
}
```

**Server Error (500 Internal Server Error)**

```json
{ "message": "Server error", "error": "Detailed error message" }
```

#### Example Request (curl)

```bash
curl -X POST "http://localhost:5000/api/gym/sessions" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <EVENT_OFFICE_JWT_TOKEN>" \
  -d '{
    "date": "2025-10-20T08:00:00.000Z",
    "durationMinutes": 60,
    "type": "yoga",
    "maxParticipants": 20
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Session created successfully |
| 400 | Bad Request - Validation error |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - User does not have EventOffice role |
| 500 | Internal Server Error |

#### Notes

- This endpoint is restricted to users with the `EventOffice` role.
- The response includes the newly created session’s identifier and core fields.
- Times are returned as ISO 8601 strings in UTC.


## Poll Endpoints

### POST /polls

Creates a new poll for vendor booth selection. Only accessible to EventOffice users. The poll allows users with specified roles to vote on which vendor applications should be approved for booth spaces.

**Endpoint:** `POST /api/polls`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "title": "Main Hall Booth Selection - November 2025",
  "description": "Vote for your preferred vendor booths for the upcoming bazaar in the main hall.",
  "eventDuration": {
    "startDate": "2025-11-20T09:00:00Z",
    "endDate": "2025-11-20T18:00:00Z"
  },
  "votingPeriod": {
    "startDate": "2025-11-10T00:00:00Z",
    "endDate": "2025-11-15T23:59:59Z"
  },
  "options": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012",
    "507f1f77bcf86cd799439013"
  ],
  "status": "active",
  "allowedVoters": ["Student", "Staff", "TA"]
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `title` | string | ✅ | Poll title | 2-200 characters |
| `description` | string | ❌ | Poll description | Max 2000 characters |
| `eventDuration` | object | ✅ | Duration the booth will exist | Contains `startDate` and `endDate` |
| `eventDuration.startDate` | string | ✅ | Event start date/time | ISO 8601 format |
| `eventDuration.endDate` | string | ✅ | Event end date/time | ISO 8601 format, must be after `startDate` |
| `votingPeriod` | object | ❌ | Duration the poll is open | Contains `startDate` and `endDate`, both optional |
| `votingPeriod.startDate` | string | ❌ | Voting start date/time | ISO 8601 format |
| `votingPeriod.endDate` | string | ❌ | Voting end date/time | ISO 8601 format, must be before event start |
| `options` | array | ✅ | Vendor application IDs | Array of MongoDB ObjectIds, min 2 required |
| `status` | string | ❌ | Initial poll status | `draft` or `active` (default: `draft`) |
| `allowedVoters` | array | ✅ | Roles that can vote | Array of role strings, min 1 required |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Poll created successfully",
  "poll": {
    "_id": "507f1f77bcf86cd799439021",
    "title": "Main Hall Booth Selection - November 2025",
    "description": "Vote for your preferred vendor booths for the upcoming bazaar in the main hall.",
    "eventDuration": {
      "startDate": "2025-11-20T09:00:00.000Z",
      "endDate": "2025-11-20T18:00:00.000Z"
    },
    "votingPeriod": {
      "startDate": "2025-11-10T00:00:00.000Z",
      "endDate": "2025-11-15T23:59:59.000Z"
    },
    "options": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "vendor": {
          "_id": "507f1f77bcf86cd799439001",
          "CompanyName": "Tech Solutions Inc.",
          "firstName": "Alice",
          "lastName": "Vendor",
          "email": "alice@techsolutions.com"
        },
        "boothCode": "A5",
        "boothSize": "3x3m",
        "status": "pending",
        "submittedAt": "2025-10-15T10:30:00.000Z"
      },
      {
        "_id": "507f1f77bcf86cd799439012",
        "vendor": {
          "_id": "507f1f77bcf86cd799439002",
          "CompanyName": "Creative Crafts Ltd.",
          "firstName": "Bob",
          "lastName": "Craftsman",
          "email": "bob@creativecrafts.com"
        },
        "boothCode": "B3",
        "boothSize": "2x2m",
        "status": "pending",
        "submittedAt": "2025-10-16T14:20:00.000Z"
      }
    ],
    "status": "active",
    "allowedVoters": ["Student", "Staff", "TA"],
    "createdBy": {
      "_id": "507f1f77bcf86cd799439030",
      "firstName": "Jane",
      "lastName": "Events",
      "email": "events@guc.edu.eg",
      "role": "EventOffice"
    },
    "resultsCache": [],
    "createdAt": "2025-11-01T10:00:00.000Z",
    "updatedAt": "2025-11-01T10:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation error",
  "errors": "Poll title is required"
}
```
```json
{
  "message": "Validation error",
  "errors": "At least 2 vendor applications are required for a poll"
}
```

**Invalid Vendor Applications (400 Bad Request)**
```json
{
  "message": "Vendor applications not found: 507f1f77bcf86cd799439099"
}
```
```json
{
  "message": "All vendor applications must have 'pending' status. Found: 507f1f77bcf86cd799439011 (approved)"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to create poll",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Create active poll
```bash
curl -X POST http://localhost:5000/api/polls \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "title": "Main Hall Booth Selection - November 2025",
    "description": "Vote for your preferred vendor booths.",
    "eventDuration": {
      "startDate": "2025-11-20T09:00:00Z",
      "endDate": "2025-11-20T18:00:00Z"
    },
    "votingPeriod": {
      "startDate": "2025-11-10T00:00:00Z",
      "endDate": "2025-11-15T23:59:59Z"
    },
    "options": [
      "507f1f77bcf86cd799439011",
      "507f1f77bcf86cd799439012"
    ],
    "status": "active",
    "allowedVoters": ["Student", "Staff"]
  }'
```

##### Create draft poll (minimal)
```bash
curl -X POST http://localhost:5000/api/polls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "title": "Booth Selection Poll",
    "eventDuration": {
      "startDate": "2025-12-01T09:00:00Z",
      "endDate": "2025-12-01T18:00:00Z"
    },
    "options": [
      "507f1f77bcf86cd799439011",
      "507f1f77bcf86cd799439012",
      "507f1f77bcf86cd799439013"
    ],
    "allowedVoters": ["Student"]
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Poll created successfully |
| 400 | Bad Request - Validation error or invalid vendor applications |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only EventOffice users can create polls
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Vendor Application Validation**:
  - All provided application IDs must exist in the database
  - All applications must have `pending` status
  - Applications with `approved`, `rejected`, or `on-hold` status cannot be added to a poll
  - At least 2 vendor applications are required
- **Status Values**:
  - `draft` - Poll is not yet visible to voters
  - `active` - Poll is live and voters can cast their votes
  - `closed` - Cannot be set on creation (use PATCH endpoint to close)
- **Allowed Voters**:
  - Must specify at least one role
  - Valid roles: `Student`, `Staff`, `TA`, `Professor`, `Vendor`, `Admin`, `EventOffice`
  - Only users with these roles will be able to vote on the poll
- **Voting Period**:
  - Optional - poll can be created without specific voting dates
  - If provided, voting end date must be before event start date
  - This ensures voting closes before the actual booth event begins
- **Response Data**:
  - Poll is populated with vendor details (company name, contact info)
  - Creator (EventOffice user) details are included
  - Each option shows the associated booth application details

---

### GET /polls

Retrieves polls with filtering and pagination. Access is role-based:
- **EventOffice**: Can see all polls (draft, active, closed)
- **Other Users**: Can only see active polls where their role is in `allowedVoters`

**Endpoint:** `GET /api/polls`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

All query parameters are optional.

| Parameter | Type | Default | Description | Valid Values |
|-----------|------|---------|-------------|--------------|
| `page` | number | 1 | Page number for pagination | Min: 1 |
| `limit` | number | 10 | Number of items per page | Min: 1, Max: 100 |
| `status` | string | - | Filter by poll status | `draft`, `active`, `closed` (EventOffice only) |
| `createdBy` | string | - | Filter by creator user ID | Valid MongoDB ObjectId |
| `votingStartFrom` | string | - | Filter polls with voting starting from this date | ISO 8601 format |
| `votingStartTo` | string | - | Filter polls with voting starting until this date | ISO 8601 format |
| `votingEndFrom` | string | - | Filter polls with voting ending from this date | ISO 8601 format |
| `votingEndTo` | string | - | Filter polls with voting ending until this date | ISO 8601 format |
| `eventStartFrom` | string | - | Filter polls with event starting from this date | ISO 8601 format |
| `eventStartTo` | string | - | Filter polls with event starting until this date | ISO 8601 format |
| `eventEndFrom` | string | - | Filter polls with event ending from this date | ISO 8601 format |
| `eventEndTo` | string | - | Filter polls with event ending until this date | ISO 8601 format |
| `search` | string | - | Search in poll title (case-insensitive) | Max 200 characters |
| `sortBy` | string | `createdAt` | Field to sort by | `title`, `createdAt`, `votingPeriod.startDate`, `votingPeriod.endDate`, `eventDuration.startDate`, `eventDuration.endDate` |
| `sortOrder` | string | `desc` | Sort order | `asc`, `desc` |

#### Responses

##### Success Response - EventOffice User (200 OK)

```json
{
  "polls": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "title": "Main Hall Booth Selection - November 2025",
      "description": "Vote for your preferred vendor booths.",
      "eventDuration": {
        "startDate": "2025-11-20T09:00:00.000Z",
        "endDate": "2025-11-20T18:00:00.000Z"
      },
      "votingPeriod": {
        "startDate": "2025-11-10T00:00:00.000Z",
        "endDate": "2025-11-15T23:59:59.000Z"
      },
      "options": [
        {
          "_id": "507f1f77bcf86cd799439011",
          "vendor": {
            "_id": "507f1f77bcf86cd799439001",
            "CompanyName": "Tech Solutions Inc.",
            "email": "alice@techsolutions.com"
          },
          "boothCode": "A5",
          "boothSize": "3x3m",
          "status": "pending",
          "voteCount": 45
        },
        {
          "_id": "507f1f77bcf86cd799439012",
          "vendor": {
            "_id": "507f1f77bcf86cd799439002",
            "CompanyName": "Creative Crafts Ltd.",
            "email": "bob@creativecrafts.com"
          },
          "boothCode": "B3",
          "boothSize": "2x2m",
          "status": "pending",
          "voteCount": 32
        }
      ],
      "status": "active",
      "allowedVoters": ["Student", "Staff", "TA"],
      "createdBy": {
        "_id": "507f1f77bcf86cd799439030",
        "firstName": "Jane",
        "lastName": "Events",
        "email": "events@guc.edu.eg",
        "role": "EventOffice"
      },
      "totalVotes": 77,
      "createdAt": "2025-11-01T10:00:00.000Z",
      "updatedAt": "2025-11-01T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 15,
    "pages": 2
  }
}
```

##### Success Response - Regular User (200 OK)

```json
{
  "polls": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "title": "Main Hall Booth Selection - November 2025",
      "description": "Vote for your preferred vendor booths.",
      "eventDuration": {
        "startDate": "2025-11-20T09:00:00.000Z",
        "endDate": "2025-11-20T18:00:00.000Z"
      },
      "votingPeriod": {
        "startDate": "2025-11-10T00:00:00.000Z",
        "endDate": "2025-11-15T23:59:59.000Z"
      },
      "options": [
        {
          "_id": "507f1f77bcf86cd799439011",
          "vendor": {
            "CompanyName": "Tech Solutions Inc."
          },
          "boothCode": "A5",
          "voteCount": 45
        },
        {
          "_id": "507f1f77bcf86cd799439012",
          "vendor": {
            "CompanyName": "Creative Crafts Ltd."
          },
          "boothCode": "B3",
          "voteCount": 32
        }
      ],
      "status": "active",
      "allowedVoters": ["Student", "Staff", "TA"],
      "totalVotes": 77,
      "userVoted": true,
      "userVotedFor": "507f1f77bcf86cd799439011",
      "createdAt": "2025-11-01T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "pages": 1
  }
}
```

##### Success Response - Closed Poll with Results (200 OK)

```json
{
  "polls": [
    {
      "_id": "507f1f77bcf86cd799439022",
      "title": "October Bazaar Booth Selection",
      "status": "closed",
      "options": [
        {
          "_id": "507f1f77bcf86cd799439015",
          "vendor": {
            "CompanyName": "Food Delights"
          },
          "voteCount": 120
        }
      ],
      "totalVotes": 250,
      "results": [
        {
          "application": "507f1f77bcf86cd799439015",
          "voteCount": 120
        },
        {
          "application": "507f1f77bcf86cd799439016",
          "voteCount": 130
        }
      ],
      "userVoted": true,
      "userVotedFor": "507f1f77bcf86cd799439016"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "pages": 1
  }
}
```

##### Empty Results (200 OK)

```json
{
  "polls": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "pages": 0
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation error",
  "errors": "\"page\" must be greater than or equal to 1"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to fetch polls"
}
```

#### Example Requests

##### Get all polls (default - newest first)
```bash
curl -X GET http://localhost:5000/api/polls \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by status (EventOffice only)
```bash
curl -X GET "http://localhost:5000/api/polls?status=active" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Search by title
```bash
curl -X GET "http://localhost:5000/api/polls?search=November" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Filter by voting period
```bash
curl -X GET "http://localhost:5000/api/polls?votingEndFrom=2025-11-01&votingEndTo=2025-11-30" \
  -H "Authorization: Bearer <your-jwt-token>"
```

##### Pagination
```bash
curl -X GET "http://localhost:5000/api/polls?page=2&limit=20" \
  -H "Cookie: token=<your-jwt-token>"
```

##### Complex query
```bash
curl -X GET "http://localhost:5000/api/polls?status=active&sortBy=votingPeriod.endDate&sortOrder=asc&limit=15" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Polls retrieved successfully (even if empty) |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Role-Based Access**:
  - **EventOffice**: Can see all polls regardless of status or allowed voters
  - **Other Users**: Only see active polls where their role is in `allowedVoters`
  - Status filter is ignored for non-EventOffice users
- **Vote Information**:
  - Each option includes current `voteCount`
  - `totalVotes` shows total votes cast across all options
  - For non-EventOffice users:
    - `userVoted`: Boolean indicating if the current user has voted
    - `userVotedFor`: ObjectId of the application the user voted for (if voted)
- **Closed Polls**:
  - Include `results` array with cached vote counts
  - Results are only shown for closed polls
  - Results are cached when poll is closed to preserve final counts
- **Performance**:
  - Query is optimized to avoid N+1 problem
  - Vote counts fetched in bulk for all polls on the page
  - User votes fetched in a single query
- **Pagination**:
  - Default page size is 10
  - Maximum page size is 100
  - Default sort is by creation date, newest first
- **Search**:
  - Searches only in poll title
  - Case-insensitive partial matching
- **Date Filters**:
  - Can filter by voting period dates
  - Can filter by event duration dates
  - Date filters can be combined for range queries
- **Empty Results**:
  - Returns 200 OK with empty array if no polls match
  - Not treated as an error condition

---

### PATCH /polls/:id

Updates an existing poll. Only accessible to EventOffice users. Allows updating poll details and managing status transitions.

**Endpoint:** `PATCH /api/polls/:id`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the poll to update |

#### Request Body

All fields are optional. Include only the fields you want to update.

```json
{
  "title": "Updated Poll Title",
  "description": "Updated description",
  "eventDuration": {
    "startDate": "2025-11-25T09:00:00Z",
    "endDate": "2025-11-25T18:00:00Z"
  },
  "votingPeriod": {
    "startDate": "2025-11-12T00:00:00Z",
    "endDate": "2025-11-18T23:59:59Z"
  },
  "options": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012"
  ],
  "status": "active",
  "allowedVoters": ["Student", "Staff", "TA", "Professor"]
}
```

#### Request Body Schema

| Field | Type | Required | Description | Notes |
|-------|------|----------|-------------|-------|
| `title` | string | ❌ | Poll title | 2-200 characters |
| `description` | string | ❌ | Poll description | Max 2000 characters |
| `eventDuration` | object | ❌ | Duration the booth will exist | Contains `startDate` and `endDate` |
| `eventDuration.startDate` | string | ✅* | Event start date/time | ISO 8601 format, required if `eventDuration` provided |
| `eventDuration.endDate` | string | ✅* | Event end date/time | ISO 8601 format, must be after `startDate` |
| `votingPeriod` | object | ❌ | Duration the poll is open | Contains `startDate` and `endDate` |
| `votingPeriod.startDate` | string | ❌ | Voting start date/time | ISO 8601 format |
| `votingPeriod.endDate` | string | ❌ | Voting end date/time | ISO 8601 format |
| `options` | array | ❌ | Vendor application IDs | Array of MongoDB ObjectIds, min 2, cannot change after votes cast |
| `status` | string | ❌ | Poll status | `draft`, `active`, or `closed` - must follow valid transitions |
| `allowedVoters` | array | ❌ | Roles that can vote | Array of role strings, cannot change after votes cast |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Poll updated successfully",
  "poll": {
    "_id": "507f1f77bcf86cd799439021",
    "title": "Updated Poll Title",
    "description": "Updated description",
    "eventDuration": {
      "startDate": "2025-11-25T09:00:00.000Z",
      "endDate": "2025-11-25T18:00:00.000Z"
    },
    "votingPeriod": {
      "startDate": "2025-11-12T00:00:00.000Z",
      "endDate": "2025-11-18T23:59:59.000Z"
    },
    "options": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "vendor": {
          "_id": "507f1f77bcf86cd799439001",
          "CompanyName": "Tech Solutions Inc.",
          "email": "alice@techsolutions.com"
        },
        "boothCode": "A5",
        "boothSize": "3x3m",
        "status": "pending"
      }
    ],
    "status": "active",
    "allowedVoters": ["Student", "Staff", "TA", "Professor"],
    "createdBy": {
      "_id": "507f1f77bcf86cd799439030",
      "firstName": "Jane",
      "lastName": "Events",
      "email": "events@guc.edu.eg",
      "role": "EventOffice"
    },
    "resultsCache": [],
    "createdAt": "2025-11-01T10:00:00.000Z",
    "updatedAt": "2025-11-10T14:30:00.000Z"
  }
}
```

##### Success Response - Closing Poll (200 OK)

When closing a poll (`status: "closed"`), the results are automatically cached:

```json
{
  "message": "Poll updated successfully",
  "poll": {
    "_id": "507f1f77bcf86cd799439021",
    "title": "Main Hall Booth Selection",
    "status": "closed",
    "options": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "vendor": {
          "CompanyName": "Tech Solutions Inc."
        },
        "boothCode": "A5"
      },
      {
        "_id": "507f1f77bcf86cd799439012",
        "vendor": {
          "CompanyName": "Creative Crafts Ltd."
        },
        "boothCode": "B3"
      }
    ],
    "resultsCache": [
      {
        "application": "507f1f77bcf86cd799439011",
        "voteCount": 45
      },
      {
        "application": "507f1f77bcf86cd799439012",
        "voteCount": 32
      }
    ],
    "createdAt": "2025-11-01T10:00:00.000Z",
    "updatedAt": "2025-11-15T18:00:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation error",
  "errors": "At least one field must be provided for update"
}
```
```json
{
  "message": "Validation error",
  "errors": "Poll title must be at least 2 characters"
}
```

**Invalid Poll ID (400 Bad Request)**
```json
{
  "message": "Invalid poll ID format"
}
```

**Closed Poll Modification (400 Bad Request)**
```json
{
  "message": "Closed polls cannot be modified"
}
```

**Invalid Status Transition (400 Bad Request)**
```json
{
  "message": "Invalid status transition: draft → closed. Allowed: draft → active, closed"
}
```
```json
{
  "message": "Invalid status transition: active → draft. Allowed: active → closed"
}
```

**Modification After Votes Cast (400 Bad Request)**
```json
{
  "message": "Cannot change poll options after votes have been cast"
}
```
```json
{
  "message": "Cannot change allowed voters after votes have been cast"
}
```

**Invalid Vendor Applications (400 Bad Request)**
```json
{
  "message": "Vendor applications not found: 507f1f77bcf86cd799439099"
}
```
```json
{
  "message": "All vendor applications must have 'pending' status. Found: 507f1f77bcf86cd799439011 (approved)"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Poll not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to update poll",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Update poll title and description
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "title": "Updated Booth Selection Poll",
    "description": "New description with more details"
  }'
```

##### Activate a draft poll
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "status": "active"
  }'
```

##### Close an active poll (automatically caches results)
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "status": "closed"
  }'
```

##### Update voting period
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "votingPeriod": {
      "startDate": "2025-11-15T00:00:00Z",
      "endDate": "2025-11-20T23:59:59Z"
    }
  }'
```

##### Update poll options (before any votes)
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "options": [
      "507f1f77bcf86cd799439015",
      "507f1f77bcf86cd799439016",
      "507f1f77bcf86cd799439017"
    ]
  }'
```

##### Multiple field updates
```bash
curl -X PATCH http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "title": "Final Booth Selection",
    "status": "active",
    "allowedVoters": ["Student", "Staff", "TA"]
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Poll updated successfully |
| 400 | Bad Request - Validation error, invalid transition, or invalid state |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Poll with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only EventOffice users can update polls
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Status Transitions**:
  - Valid transitions: `draft` → `active` → `closed`
  - Cannot revert from `active` back to `draft`
  - Cannot reopen a `closed` poll
  - Each status can only move forward in the workflow
- **Closed Polls**:
  - Closed polls cannot be modified in any way
  - Attempting to update a closed poll returns 400 error
  - Use this as a final state to lock the poll
- **Vote Protection**:
  - Once votes are cast, `options` and `allowedVoters` cannot be changed
  - Prevents manipulation of poll after users have voted
  - Other fields (title, description, dates, status) can still be updated
- **Automatic Result Caching**:
  - When status changes to `closed`, vote counts are automatically calculated
  - Results are stored in `resultsCache` array
  - Each entry contains application ID and vote count
  - Preserves final results even if votes are later modified
- **Vendor Application Validation**:
  - When updating `options`, all applications must exist and have `pending` status
  - Same validation rules as poll creation
  - Applications with other statuses cannot be added
- **Partial Updates**:
  - Only provided fields are updated
  - At least one field must be provided
  - Omitted fields remain unchanged
- **Response Data**:
  - Updated poll is populated with vendor and creator details
  - Includes all nested information for immediate use
  - `updatedAt` timestamp reflects the modification time

---

### DELETE /polls/:id

Soft deletes a poll and all its associated votes. Only accessible to EventOffice users. Can delete polls in any status and with any number of votes.

**Endpoint:** `DELETE /api/polls/:id`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | ✅ | MongoDB ObjectId of the poll to delete |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Poll deleted successfully",
  "deletedPoll": {
    "id": "507f1f77bcf86cd799439021",
    "title": "Main Hall Booth Selection - November 2025",
    "status": "active",
    "deletedAt": "2025-11-16T15:30:00.000Z"
  }
}
```

##### Error Responses

**Invalid Poll ID (400 Bad Request)**
```json
{
  "message": "Invalid poll ID format"
}
```

**Already Deleted (400 Bad Request)**
```json
{
  "message": "Poll is already deleted"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Admin"
}
```

**Not Found (404 Not Found)**
```json
{
  "message": "Poll not found"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to delete poll",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Delete a poll
```bash
curl -X DELETE http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using Authorization header
```bash
curl -X DELETE http://localhost:5000/api/polls/507f1f77bcf86cd799439021 \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Poll deleted successfully |
| 400 | Bad Request - Invalid poll ID format or already deleted |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice) |
| 404 | Not Found - Poll with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - Only EventOffice users can delete polls
  - Any EventOffice user can delete any poll (not restricted to creator)
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Soft Delete**:
  - Poll is not permanently removed from database
  - Sets `deletedAt` timestamp on the poll document
  - Soft-deleted polls are automatically excluded from queries
  - Can be restored if needed (requires separate restore functionality)
  - Maintains data integrity and audit trail
- **No Restrictions**:
  - Can delete polls in any status (draft, active, closed)
  - Can delete polls that have votes already cast
  - Can delete polls at any time
- **Cascade Delete - Votes**:
  - All votes associated with this poll are permanently deleted (hard delete)
  - This prevents orphaned votes in the database
  - Vote deletion is automatic and cannot be prevented
- **Booth Applications**:
  - Vendor applications referenced in the poll's `options` remain untouched
  - Applications are independent entities and are not affected
  - Applications can still be viewed, approved, or rejected separately
- **Idempotency**:
  - Attempting to delete an already-deleted poll returns 400 error
  - Not idempotent - second delete attempt will fail
- **Response Data**:
  - Returns basic poll information (id, title, status)
  - Includes `deletedAt` timestamp
  - Does not return full poll details to save bandwidth

---

## Vote Endpoints

### POST /votes

Casts a vote on a poll or updates an existing vote. Users can only vote on active polls where their role is included in the poll's `allowedVoters` array. Users can change their vote at any time before the poll closes.

**Endpoint:** `POST /api/votes`

#### Authentication

**Required:** Yes  
**Roles Allowed:** All authenticated users (subject to poll's `allowedVoters`)  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Request Body

```json
{
  "poll": "507f1f77bcf86cd799439021",
  "votedForApplication": "507f1f77bcf86cd799439011"
}
```

#### Request Body Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `poll` | string | ✅ | Poll ID (MongoDB ObjectId) |
| `votedForApplication` | string | ✅ | BoothApplication ID to vote for (MongoDB ObjectId) |

#### Responses

##### Success Response - New Vote (201 Created)

```json
{
  "message": "Vote cast successfully",
  "vote": {
    "_id": "507f1f77bcf86cd799439031",
    "poll": {
      "_id": "507f1f77bcf86cd799439021",
      "title": "Main Hall Booth Selection - November 2025",
      "status": "active"
    },
    "user": "507f1f77bcf86cd799439005",
    "votedForApplication": {
      "_id": "507f1f77bcf86cd799439011",
      "vendor": "507f1f77bcf86cd799439001",
      "boothCode": "A5",
      "boothSize": "3x3m"
    },
    "createdAt": "2025-11-16T10:30:00.000Z",
    "updatedAt": "2025-11-16T10:30:00.000Z"
  }
}
```

##### Success Response - Updated Vote (200 OK)

```json
{
  "message": "Vote updated successfully",
  "vote": {
    "_id": "507f1f77bcf86cd799439031",
    "poll": {
      "_id": "507f1f77bcf86cd799439021",
      "title": "Main Hall Booth Selection - November 2025",
      "status": "active"
    },
    "user": "507f1f77bcf86cd799439005",
    "votedForApplication": {
      "_id": "507f1f77bcf86cd799439012",
      "vendor": "507f1f77bcf86cd799439002",
      "boothCode": "B3",
      "boothSize": "2x2m"
    },
    "createdAt": "2025-11-16T10:30:00.000Z",
    "updatedAt": "2025-11-16T15:45:00.000Z"
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation error",
  "errors": "Poll ID is required"
}
```
```json
{
  "message": "Validation error",
  "errors": "Invalid poll ID format"
}
```

**Invalid ID Format (400 Bad Request)**
```json
{
  "message": "Invalid poll ID format"
}
```
```json
{
  "message": "Invalid application ID format"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden - Role Not Allowed (403 Forbidden)**
```json
{
  "message": "Your role (Vendor) is not allowed to vote on this poll"
}
```

**Forbidden - Poll Not Active (403 Forbidden)**
```json
{
  "message": "Cannot vote on draft polls. Only active polls accept votes."
}
```
```json
{
  "message": "Cannot vote on closed polls. Only active polls accept votes."
}
```

**Forbidden - Voting Period (403 Forbidden)**
```json
{
  "message": "Voting has not started yet"
}
```
```json
{
  "message": "Voting period has ended"
}
```

**Forbidden - Invalid Option (403 Forbidden)**
```json
{
  "message": "The selected application is not a valid option for this poll"
}
```

**Poll Not Found (404 Not Found)**
```json
{
  "message": "Poll not found"
}
```

**Conflict (409 Conflict)**
```json
{
  "message": "You have already voted on this poll. Please refresh and try again."
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to cast vote",
  "error": "Detailed error message"
}
```

#### Example Requests

##### Cast a new vote
```bash
curl -X POST http://localhost:5000/api/votes \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your-jwt-token>" \
  -d '{
    "poll": "507f1f77bcf86cd799439021",
    "votedForApplication": "507f1f77bcf86cd799439011"
  }'
```

##### Change an existing vote
```bash
curl -X POST http://localhost:5000/api/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "poll": "507f1f77bcf86cd799439021",
    "votedForApplication": "507f1f77bcf86cd799439012"
  }'
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - New vote cast successfully |
| 200 | OK - Existing vote updated successfully |
| 400 | Bad Request - Validation error or invalid ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User not allowed to vote (role, status, period, or option restrictions) |
| 404 | Not Found - Poll does not exist |
| 409 | Conflict - Race condition (rare, retry request) |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Authentication**:
  - All authenticated users can access this endpoint
  - Role-based access is validated against poll's `allowedVoters`
  - JWT token required via httpOnly cookie (preferred) or Authorization header
- **Role-Based Access**:
  - User's role must be in the poll's `allowedVoters` array
  - Example: If poll allows `["Student", "Staff"]`, only Students and Staff can vote
  - EventOffice and Admins cannot vote (unless explicitly in `allowedVoters`)
- **Poll Status Validation**:
  - Only 'active' polls accept votes
  - Cannot vote on 'draft' polls (not yet open)
  - Cannot vote on 'closed' polls (voting ended)
- **Voting Period Validation**:
  - If poll has `votingPeriod.startDate`, voting is only allowed after that time
  - If poll has `votingPeriod.endDate`, voting is only allowed before that time
  - Current server time is used for comparison
  - Returns 403 if outside the allowed period
- **Application Validation**:
  - `votedForApplication` must be one of the IDs in poll's `options` array
  - Does not validate if the application still exists or its status
  - Prevents voting for applications not part of this poll
- **Vote Change (Update)**:
  - Users can change their vote by submitting a new vote for the same poll
  - System automatically detects existing vote and updates it
  - Returns 200 status code for updates (vs 201 for new votes)
  - `updatedAt` timestamp reflects when vote was changed
  - No limit on number of changes (until poll closes)
- **One Vote Per User Per Poll**:
  - Database enforces unique constraint on (poll, user) combination
  - Users cannot have multiple votes on the same poll
  - Attempting to create duplicate votes returns 409 (handled by update logic)
- **Vote Anonymity**:
  - Vote results are aggregated and counted
  - Individual votes are stored but typically not exposed in public APIs
  - Admin/EventOffice may have access to individual vote data
- **Response Data**:
  - Returns the created/updated vote with populated poll and application details
  - Includes poll title and status
  - Includes application booth details
  - `createdAt` shows when vote was first cast
  - `updatedAt` shows when vote was last modified

---

### POST /vendor/loyalty-program/apply

Apply to participate in the GUC loyalty program. Vendors immediately join upon application with a discount rate, promo code, and terms and conditions. Vendors can only have one active participation at a time.

**Upon successful application, all Student/Staff/TA/Professor users will receive a notification about the new loyalty partner (Requirement 73).**

**Endpoint:** `POST /api/vendor/loyalty-program/apply`

**Authentication:** Required  
**Roles Allowed:** `Vendor`

#### Request Body

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `discountRate` | number | ✅ | 0.01-100, max 2 decimal places | Percentage discount offered to GUC community (e.g., 15 for 15%) |
| `promoCode` | string | ✅ | 3-20 characters, uppercase letters and numbers only | Unique promo code for the discount (automatically converted to uppercase) |
| `termsAndConditions` | string | ✅ | 10-2000 characters | Detailed terms and conditions for the loyalty program offer |

#### Example Request Body

```json
{
  "discountRate": 15,
  "promoCode": "GUCVENDOR2024",
  "termsAndConditions": "Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester."
}
```

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Successfully joined the loyalty program!",
  "data": {
    "vendor": {
      "_id": "6910e740f4aa0b6d11fba357",
      "email": "vendor@example.com",
      "CompanyName": "Tech Solutions Inc."
    },
    "discountRate": 15,
    "promoCode": "GUCVENDOR2024",
    "termsAndConditions": "Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester.",
    "deletedAt": null,
    "_id": "69206409ff3687ad5436a50f",
    "createdAt": "2025-11-21T13:07:21.696Z",
    "updatedAt": "2025-11-21T13:07:21.696Z",
    "__v": 0
  }
}
```

##### Error Responses

**Validation Error (400 Bad Request)**
```json
{
  "message": "Validation failed",
  "errors": [
    "Discount rate must be greater than 0",
    "Promo code must be at least 3 characters long"
  ]
}
```

**Duplicate Participation (409 Conflict)**
```json
{
  "message": "You are already participating in the loyalty program"
}
```

**Duplicate Promo Code (409 Conflict)**
```json
{
  "message": "This promo code is already in use. Please choose a different one."
}
```

**Unauthorized (401)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403)**
```json
{
  "message": "Access denied. Vendor role required."
}
```

#### Example Requests

##### Using curl
```bash
curl -X POST http://localhost:5000/api/vendor/loyalty-program/apply \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "discountRate": 15,
    "promoCode": "GUCVENDOR2024",
    "termsAndConditions": "Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester."
  }'
```

##### Using JavaScript (fetch)
```javascript
const response = await fetch('http://localhost:5000/api/vendor/loyalty-program/apply', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    discountRate: 15,
    promoCode: 'GUCVENDOR2024',
    termsAndConditions: 'Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester.'
  })
});

const data = await response.json();
console.log(data);
```

##### Using PowerShell
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_JWT_TOKEN"
    "Content-Type" = "application/json"
}

$body = @{
    discountRate = 15
    promoCode = "GUCVENDOR2024"
    termsAndConditions = "Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester."
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/api/vendor/loyalty-program/apply" `
    -Method POST `
    -Headers $headers `
    -Body $body

$response.data | Format-List
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Application submitted successfully |
| 400 | Bad Request - Validation error (invalid discount rate, promo code, or terms) |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not a vendor |
| 409 | Conflict - Duplicate application or promo code already exists |
| 500 | Internal Server Error - Server-side error occurred |

#### Validation Rules

- **Discount Rate**:
  - Must be a number between 0.01 and 100
  - Maximum 2 decimal places (e.g., 15.50 is valid, 15.555 is invalid)
  - Required field

- **Promo Code**:
  - Length: 3-20 characters
  - Allowed characters: uppercase letters (A-Z) and numbers (0-9) only
  - Automatically converted to uppercase
  - Must be unique across all pending and approved applications
  - Required field

- **Terms and Conditions**:
  - Length: 10-2000 characters
  - Plain text describing the offer terms
  - Required field

#### Notes

- **One Application Per Vendor**: Vendors can only have one pending or approved application at a time
- **Promo Code Uniqueness**: Each promo code must be unique across all active applications
- **Application Status**: New applications start with "Pending" status
- **Admin Review**: Applications require admin/EventOffice approval before becoming active
- **Automatic Uppercase**: Promo codes are automatically converted to uppercase for consistency
- **Reapplication**: Vendors with rejected applications can submit a new application with different details

---

### GET /vendor/loyalty-program/applications

Retrieve the vendor's loyalty program participation. Returns the current active participation for the authenticated vendor, or null if not participating.

**Endpoint:** `GET /api/vendor/loyalty-program/applications`

**Authentication:** Required  
**Roles Allowed:** `Vendor`

#### Query Parameters

None

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Loyalty program participation retrieved successfully",
  "data": {
    "participation": {
      "_id": "69206409ff3687ad5436a50f",
      "vendor": {
        "_id": "6910e740f4aa0b6d11fba357",
        "email": "vendor@example.com",
        "CompanyName": "Tech Solutions Inc."
      },
      "discountRate": 15,
      "promoCode": "GUCVENDOR2024",
      "termsAndConditions": "Valid for all GUC students and staff. Discount applies to regular-priced items only. Cannot be combined with other offers. Valid until end of semester.",
      "deletedAt": null,
      "createdAt": "2025-11-21T13:07:21.696Z",
      "updatedAt": "2025-11-21T13:07:21.696Z",
      "__v": 0
    }
  }
}
```

##### Not Participating Response (404 Not Found)

```json
{
  "message": "Not currently participating in loyalty program",
  "data": null
}
```

##### Error Responses

**Unauthorized (401)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403)**
```json
{
  "message": "Access denied. Vendor role required."
}
```

#### Example Requests

##### Using curl
```bash
curl -X GET http://localhost:5000/api/vendor/loyalty-program/applications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

##### Using JavaScript (fetch)
```javascript
const response = await fetch('http://localhost:5000/api/vendor/loyalty-program/applications', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const data = await response.json();
console.log(data.data); // Array of applications
```

##### Using PowerShell
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_JWT_TOKEN"
}

$response = Invoke-RestMethod -Uri "http://localhost:5000/api/vendor/loyalty-program/applications" `
    -Method GET `
    -Headers $headers

# Display applications in a table
$response.data | Format-Table -AutoSize -Property status, discountRate, promoCode, createdAt

# View full details of each application
$response.data | ForEach-Object {
    Write-Host "`nApplication ID: $($_._id)" -ForegroundColor Cyan
    Write-Host "Status: $($_.status)" -ForegroundColor Yellow
    Write-Host "Discount: $($_.discountRate)%" -ForegroundColor Green
    Write-Host "Promo Code: $($_.promoCode)" -ForegroundColor Magenta
    Write-Host "Terms: $($_.termsAndConditions.Substring(0, [Math]::Min(80, $_.termsAndConditions.Length)))..."
    if ($_.rejectionReason) {
        Write-Host "Rejection Reason: $($_.rejectionReason)" -ForegroundColor Red
    }
    Write-Host "Created: $($_.createdAt)"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Applications retrieved successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not a vendor |
| 404 | Not Found - No applications found for this vendor |
| 500 | Internal Server Error - Server-side error occurred |

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `_id` | string | Unique participation identifier |
| `vendor` | object | Vendor details (id, email, company name) |
| `discountRate` | number | Percentage discount offered |
| `promoCode` | string | Unique promo code (uppercase) |
| `termsAndConditions` | string | Full terms and conditions text |
| `deletedAt` | date/null | Cancellation timestamp (null if active) |
| `createdAt` | date | Participation start timestamp |
| `updatedAt` | date | Last update timestamp |

#### Usage Scenarios

**Check Active Participation**:
```powershell
$response = Invoke-RestMethod -Uri "http://localhost:5000/api/vendor/loyalty-program/applications" `
    -Method GET `
    -Headers @{ "Authorization" = "Bearer $token" }

if ($response.data.participation) {
    Write-Host "`nActive Loyalty Program:" -ForegroundColor Green
    Write-Host "  Promo Code: $($response.data.participation.promoCode)"
    Write-Host "  Discount: $($response.data.participation.discountRate)%"
    Write-Host "  Terms: $($response.data.participation.termsAndConditions)"
} else {
    Write-Host "Not currently participating in loyalty program" -ForegroundColor Yellow
}
```

**Display Participation Details**:
```javascript
const response = await fetch('http://localhost:5000/api/vendor/loyalty-program/applications', {
  credentials: 'include'
});
const result = await response.json();

if (result.data.participation) {
  console.log('Your Loyalty Program:');
  console.log(`Promo Code: ${result.data.participation.promoCode}`);
  console.log(`Discount: ${result.data.participation.discountRate}%`);
  console.log(`Active since: ${new Date(result.data.participation.createdAt).toLocaleDateString()}`);
}
```

#### Notes

- **Single Participation**: Vendors can only have one active participation at a time
- **Immediate Access**: Promo code is active immediately after application
- **Populated Fields**: Vendor details are automatically populated for convenience
- **Cancellation**: Use the cancel endpoint to leave the program

---

### DELETE /vendor/loyalty-program/cancel

Cancel/leave the loyalty program. Vendors can withdraw their participation at any time. This performs a soft delete, maintaining historical records while making the promo code inactive.

**Endpoint:** `DELETE /api/vendor/loyalty-program/cancel`

**Authentication:** Required  
**Roles Allowed:** `Vendor`

#### Request Body

None

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Successfully left the loyalty program",
  "data": {
    "applicationId": "69206409ff3687ad5436a50f",
    "cancelledAt": "2025-11-22T14:30:00.000Z"
  }
}
```

##### Error Responses

**Not Participating (404 Not Found)**
```json
{
  "message": "No active loyalty program participation found"
}
```

**Unauthorized (401)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403)**
```json
{
  "message": "Access denied. Vendor role required."
}
```

**Server Error (500)**
```json
{
  "message": "Internal server error while cancelling loyalty program"
}
```

#### Example Requests

##### Using curl
```bash
curl -X DELETE http://localhost:5000/api/vendor/loyalty-program/cancel \
  -H "Cookie: token=<your-jwt-token>"
```

##### Using JavaScript fetch
```javascript
const response = await fetch('http://localhost:5000/api/vendor/loyalty-program/cancel', {
  method: 'DELETE',
  credentials: 'include', // Include cookies
  headers: {
    'Content-Type': 'application/json'
  }
});

const result = await response.json();
console.log(result.message);
```

##### Using PowerShell
```powershell
$response = Invoke-RestMethod -Uri "http://localhost:5000/api/vendor/loyalty-program/cancel" `
    -Method DELETE `
    -Headers @{ "Authorization" = "Bearer $token" }

Write-Host $response.message -ForegroundColor Green
Write-Host "Cancelled at: $($response.data.cancelledAt)"
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Successfully cancelled participation |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be Vendor) |
| 404 | Not Found - No active participation to cancel |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Soft Delete**: Participation is soft-deleted (not permanently removed) for historical tracking
- **Promo Code Deactivation**: Promo code becomes inactive immediately after cancellation
- **Re-joining**: Vendors can apply again later with a new promo code
- **Historical Record**: Cancelled participations remain in database with `deletedAt` timestamp
- **Idempotency**: Attempting to cancel when not participating returns 404 error
- **No Confirmation Required**: Cancellation is immediate without additional confirmation

---

## Error Handling

All API endpoints follow consistent error response format:

```json
{
  "message": "Human-readable error message",
  "error": "Detailed technical error (optional)"
}
```

Common HTTP status codes used:
- `200` - Success
- `201` - Created
- `202` - Accepted
- `400` - Bad Request
- `401` - Unauthorized  
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `500` - Internal Server Error

---

## Report Endpoints

### GET /reports/attendance

Generate attendance report for all events showing total number of attendees (Requirement 52). EventsOffice and Admin can view comprehensive attendance statistics across all events with optional filtering by event name, event type, and date (Requirement 53).

**Endpoint:** `GET /api/reports/attendance`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

All query parameters are optional for filtering the report.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventName` | string | ❌ | Filter by event name (case-insensitive partial match, e.g., `Bazaar` matches `Spring Bazaar 2025`) |
| `eventType` | string | ❌ | Filter by event type: `Bazaar`, `Workshop`, `Conference`, `Trip`, `GymSession`, `Booth` |
| `status` | string | ❌ | Filter by event status: `Published`, `Pending`, `Cancelled`, `Rejected` |
| `startDate` | string (ISO 8601) | ❌ | Filter events starting from this date (e.g., `2025-01-01`) |
| `endDate` | string (ISO 8601) | ❌ | Filter events ending before this date (e.g., `2025-12-31`) |
| `page` | number | ❌ | Page number for pagination (default: 1) |
| `limit` | number | ❌ | Number of events per page (default: 20, max: 100) |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "summary": {
    "totalEvents": 15,
    "totalEventsInDb": 150,
    "totalAttendees": 342,
    "totalRegistrations": 458,
    "totalNoShows": 89,
    "totalCancelled": 27,
    "averageAttendanceRate": "74.67"
  },
  "events": [
    {
      "eventId": "673abc123def456789012345",
      "eventName": "Spring Bazaar 2025",
      "eventType": "Bazaar",
      "location": "GUC Main Campus",
      "startDate": "2025-03-15T09:00:00.000Z",
      "endDate": "2025-03-15T17:00:00.000Z",
      "status": "Published",
      "totalRegistrations": 125,
      "totalAttendees": 98,
      "totalNoShows": 22,
      "totalCancelled": 5,
      "attendanceRate": "78.40"
    },
    {
      "eventId": "673def456abc789012345678",
      "eventName": "AI Workshop",
      "eventType": "Workshop",
      "location": "C7.304",
      "startDate": "2025-02-20T14:00:00.000Z",
      "endDate": "2025-02-20T16:00:00.000Z",
      "status": "Published",
      "totalRegistrations": 45,
      "totalAttendees": 42,
      "totalNoShows": 2,
      "totalCancelled": 1,
      "attendanceRate": "93.33"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  },
  "filters": {
    "eventName": null,
    "eventType": "All",
    "startDate": null,
    "endDate": null,
    "status": "All"
  },
  "generatedAt": "2025-11-23T15:30:00.000Z"
}
```

**Response Fields:**

**Summary Object:**
- `totalEvents`: Number of events matching filters (in current page)
- `totalEventsInDb`: Total events matching filters across all pages
- `totalAttendees`: Total users who attended (status = 'Attended')
- `totalRegistrations`: Total active registrations (excluding cancelled)
- `totalNoShows`: Total users who didn't show up (status = 'NoShow')
- `totalCancelled`: Total cancelled registrations
- `averageAttendanceRate`: Percentage of attendees vs registrations across all events

**Events Array:**
- `eventId`: Event MongoDB ObjectId
- `eventName`: Name of the event
- `eventType`: Type of event
- `location`: Event location
- `startDate`, `endDate`: Event dates
- `status`: Current event status
- `totalRegistrations`: Active registrations for this event
- `totalAttendees`: Number who attended this event
- `totalNoShows`: Number who registered but didn't attend
- `totalCancelled`: Number who cancelled registration
- `attendanceRate`: Percentage attendance for this event

**Pagination Object:**
- `page`: Current page number
- `limit`: Number of events per page
- `total`: Total number of events matching filters
- `pages`: Total number of pages available

**Filters Object:**
- `eventName`: Applied event name filter or null
- `eventType`: Applied event type filter or 'All'
- `startDate`, `endDate`: Applied date range filters or null
- `status`: Applied status filter or 'All'

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to generate attendance report",
  "error": "Error details"
}
```

#### Example Requests

##### Get all events attendance report
```bash
curl -X GET http://localhost:5000/api/reports/attendance \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Filter by event name (Requirement 53)
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?eventName=Bazaar" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Filter by event type (Requirement 53)
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?eventType=Workshop" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Filter by date range (Requirement 53)
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?startDate=2025-01-01&endDate=2025-06-30" \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Combine multiple filters (event name + type + date)
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?eventName=Spring&eventType=Bazaar&startDate=2025-03-01" \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Filter by status and type
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?status=Published&eventType=Bazaar" \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Get second page with 10 events per page
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?page=2&limit=10" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Combine filters with pagination
```bash
curl -X GET "http://localhost:5000/api/reports/attendance?eventType=Workshop&page=1&limit=15" \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/reports/attendance?eventType=Bazaar', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  console.log('Total Events:', data.summary.totalEvents);
  console.log('Total Attendees:', data.summary.totalAttendees);
  console.log('Average Attendance Rate:', data.summary.averageAttendanceRate + '%');
  
  // Display each event
  data.events.forEach(event => {
    console.log(`${event.eventName}: ${event.totalAttendees}/${event.totalRegistrations} (${event.attendanceRate}%)`);
  });
});
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Report generated successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice or Admin) |
| 500 | Internal Server Error - Server-side error occurred |

#### Report Statistics

**Attendance Statuses:**
- **Attended**: User successfully attended the event (counted in totalAttendees)
- **Registered**: User registered but event hasn't occurred or status not updated
- **NoShow**: User registered but didn't attend (counted in totalNoShows)
- **Cancelled**: User cancelled their registration (excluded from statistics)

**Attendance Rate Calculation:**
```
Attendance Rate = (Total Attendees / Total Active Registrations) × 100
```
- Active Registrations = All registrations except those with 'Cancelled' status
- Returns "0" if no active registrations exist

#### Notes

- **Use Cases**:
  - Monitor overall event attendance trends
  - Identify events with low attendance rates
  - Generate reports for stakeholders
  - Plan resource allocation for future events
  - Evaluate event success metrics
  - Compare attendance across event types
  - Search for specific events by name
- **Filtering Capabilities (Requirement 53)**:
  - **Event Name**: Case-insensitive partial match (e.g., "Spring" matches "Spring Bazaar 2025")
  - **Event Type**: Filter by specific type or view all types
  - **Date Range**: Filter for specific periods (semester, month, academic year, etc.)
  - **Status**: Focus on published/active events or include all statuses
  - **Combine Filters**: Mix multiple filters for precise analysis (e.g., "Bazaar" events in "March 2025")
- **Event Name Search**:
  - Uses regex for flexible matching
  - Case-insensitive (matches "bazaar", "Bazaar", "BAZAAR")
  - Partial matches work ("AI" matches "AI Workshop", "AI Conference")
  - Special characters automatically escaped
- **Data Accuracy**:
  - Statistics calculated from EventRegistration model
  - Excludes soft-deleted events
  - Real-time data (not cached)
  - Uses MongoDB aggregation for performance
- **Performance**:
  - Efficient aggregation pipeline
  - Single database query for all statistics
  - Handles hundreds of events efficiently
  - Results sorted by event start date (newest first)
  - Event name filter uses indexed field for speed
- **Empty Results**:
  - Returns zero statistics if no events match filters
  - Safe to call even with restrictive filters
  - Always returns valid summary object
- **Soft-Deleted Events**:
  - Automatically excluded from report
  - Only active events included
  - Ensures data integrity

---

### GET /reports/attendance/:eventId

Generate detailed attendance report for a single event showing comprehensive attendee information and statistics.

**Endpoint:** `GET /api/reports/attendance/:eventId`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventId` | string | ✅ | MongoDB ObjectId of the event |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "event": {
    "id": "673abc123def456789012345",
    "name": "Spring Bazaar 2025",
    "type": "Bazaar",
    "location": "GUC Main Campus",
    "startDate": "2025-03-15T09:00:00.000Z",
    "endDate": "2025-03-15T17:00:00.000Z",
    "status": "Published",
    "capacity": 150
  },
  "statistics": {
    "totalRegistrations": 125,
    "totalAttendees": 98,
    "totalNoShows": 22,
    "totalCancelled": 5,
    "totalRegistered": 5,
    "attendanceRate": "78.40"
  },
  "roleBreakdown": {
    "Student": {
      "total": 95,
      "attended": 72,
      "noShow": 18,
      "registered": 5
    },
    "Staff": {
      "total": 20,
      "attended": 18,
      "noShow": 2,
      "registered": 0
    },
    "TA": {
      "total": 8,
      "attended": 7,
      "noShow": 1,
      "registered": 0
    },
    "Professor": {
      "total": 2,
      "attended": 1,
      "noShow": 1,
      "registered": 0
    }
  },
  "registrations": [
    {
      "userId": "673user123abc456789012345",
      "firstName": "Ahmed",
      "lastName": "Hassan",
      "email": "ahmed.hassan@guc.edu.eg",
      "role": "Student",
      "status": "Attended",
      "registeredAt": "2025-03-01T10:30:00.000Z",
      "cancelledAt": null
    },
    {
      "userId": "673user456def789012345678",
      "firstName": "Sara",
      "lastName": "Mohamed",
      "email": "sara.mohamed@guc.edu.eg",
      "role": "Student",
      "status": "NoShow",
      "registeredAt": "2025-03-02T14:15:00.000Z",
      "cancelledAt": null
    }
  ],
  "generatedAt": "2025-11-23T15:45:00.000Z"
}
```

**Response Fields:**

**Event Object:**
- Complete event details including capacity

**Statistics Object:**
- `totalRegistrations`: Active registrations (excluding cancelled)
- `totalAttendees`: Number who attended
- `totalNoShows`: Number who didn't show up
- `totalCancelled`: Number who cancelled
- `totalRegistered`: Number still in 'Registered' status (event hasn't occurred)
- `attendanceRate`: Percentage of attendees vs active registrations

**Role Breakdown Object:**
- Breakdown by user role (Student, Staff, TA, Professor)
- Each role shows: total, attended, noShow, registered counts
- Useful for analyzing attendance patterns by role

**Registrations Array:**
- Complete list of all registrations (including cancelled)
- User details from registration data (historical accuracy)
- Status and timestamp information

##### Error Responses

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Invalid Event ID (400 Bad Request)**
```json
{
  "message": "Invalid event id"
}
```

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to generate event attendance report",
  "error": "Error details"
}
```

#### Example Requests

##### Get detailed report for specific event
```bash
curl -X GET http://localhost:5000/api/reports/attendance/673abc123def456789012345 \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Using Authorization header
```bash
curl -X GET http://localhost:5000/api/reports/attendance/673abc123def456789012345 \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Using JavaScript fetch
```javascript
fetch('http://localhost:5000/api/reports/attendance/673abc123def456789012345', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  console.log('Event:', data.event.name);
  console.log('Capacity:', data.event.capacity);
  console.log('Total Attendees:', data.statistics.totalAttendees);
  console.log('Attendance Rate:', data.statistics.attendanceRate + '%');
  
  // Role breakdown
  console.log('Breakdown by Role:');
  Object.entries(data.roleBreakdown).forEach(([role, stats]) => {
    console.log(`  ${role}: ${stats.attended}/${stats.total} attended (${((stats.attended/stats.total)*100).toFixed(1)}%)`);
  });
  
  // List attendees
  const attendees = data.registrations.filter(r => r.status === 'Attended');
  console.log(`\nAttendees (${attendees.length}):`);
  attendees.forEach(a => console.log(`  - ${a.firstName} ${a.lastName} (${a.role})`));
});
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Report generated successfully |
| 400 | Bad Request - Invalid event ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice or Admin) |
| 404 | Not Found - Event with specified ID does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Use Cases**:
  - Detailed post-event analysis
  - Identify no-show patterns
  - Analyze attendance by user role
  - Generate attendance certificates
  - Event capacity planning
  - Follow-up with no-shows
- **Role Breakdown**:
  - Provides insights into which user types attend most
  - Helps plan event targeting and marketing
  - Useful for resource allocation
- **Historical Accuracy**:
  - Uses `registrationData` stored at registration time
  - Ensures data accuracy even if user info changes later
  - Fallback to current user data if registration data unavailable
- **Complete Registration List**:
  - Includes all statuses (Attended, NoShow, Registered, Cancelled)
  - Useful for comprehensive event records
  - Can filter client-side by status as needed
- **Performance**:
  - Single database query with population
  - Efficient even for events with hundreds of registrations
  - Results ready for immediate use
- **Data Privacy**:
  - Only accessible by EventOffice and Admin
  - Contains user email and names
  - Should be handled with appropriate security measures

---

### GET /reports/sales

Generate sales/revenue report for all paid events (Requirement 54). EventsOffice and Admin can view comprehensive revenue statistics from different events with optional filtering by event type and date (Requirement 55) and sorting by revenue (Requirement 56).

**Endpoint:** `GET /api/reports/sales`

#### Authentication

**Required:** Yes  
**Roles Allowed:** `EventOffice`, `Admin`  
**Auth Method:** JWT token in httpOnly cookie or `Authorization: Bearer <token>` header

#### Query Parameters

All query parameters are optional for filtering and sorting the report.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `eventType` | string | ❌ | Filter by event type: `Bazaar`, `Workshop`, `Conference`, `Trip`, `GymSession`, `Booth` |
| `startDate` | string (ISO 8601) | ❌ | Filter events starting from this date (e.g., `2025-01-01`) |
| `endDate` | string (ISO 8601) | ❌ | Filter events ending before this date (e.g., `2025-12-31`) |
| `sortByRevenue` | string | ❌ | Sort events by revenue: `asc` (least to greatest) or `desc` (greatest to least) |
| `page` | number | ❌ | Page number for pagination (default: 1) |
| `limit` | number | ❌ | Number of events per page (default: 20, max: 100) |

#### Request Body

None required.

#### Responses

##### Success Response (200 OK)

```json
{
  "summary": {
    "totalEvents": 8,
    "totalEventsInDb": 45,
    "revenueEvents": 8,
    "totalRevenue": 45250,
    "totalTicketsSold": 523,
    "averageTicketPrice": "86.50",
    "averageRevenuePerEvent": "5656.25"
  },
  "typeBreakdown": {
    "Bazaar": {
      "eventCount": 3,
      "totalRevenue": 18750,
      "totalTicketsSold": 250
    },
    "Workshop": {
      "eventCount": 4,
      "totalRevenue": 21000,
      "totalTicketsSold": 210
    },
    "Conference": {
      "eventCount": 1,
      "totalRevenue": 5500,
      "totalTicketsSold": 63
    }
  },
  "events": [
    {
      "eventId": "673abc123def456789012345",
      "eventName": "Spring Bazaar 2025",
      "eventType": "Bazaar",
      "location": "GUC Main Campus",
      "startDate": "2025-03-15T09:00:00.000Z",
      "endDate": "2025-03-15T17:00:00.000Z",
      "status": "Published",
      "ticketPrice": 75,
      "capacity": 150,
      "ticketsSold": 125,
      "revenue": 9375,
      "occupancyRate": "83.33"
    },
    {
      "eventId": "673def456abc789012345678",
      "eventName": "AI Workshop",
      "eventType": "Workshop",
      "location": "C7.304",
      "startDate": "2025-02-20T14:00:00.000Z",
      "endDate": "2025-02-20T16:00:00.000Z",
      "status": "Published",
      "ticketPrice": 100,
      "capacity": 50,
      "ticketsSold": 45,
      "revenue": 4500,
      "occupancyRate": "90.00"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  },
  "filters": {
    "eventType": "All",
    "startDate": null,
    "endDate": null,
    "sortByRevenue": null,
    "includeZeroRevenue": true
  },
  "generatedAt": "2025-11-23T16:00:00.000Z"
}
```

**Response Fields:**

**Summary Object:**
- `totalEvents`: Number of paid events matching filters (in current page)
- `totalEventsInDb`: Total events matching filters across all pages
- `revenueEvents`: Number of events with revenue data included
- `totalRevenue`: Total revenue from all events (ticketsSold × ticketPrice)
- `totalTicketsSold`: Total number of tickets sold across all events
- `averageTicketPrice`: Average price per ticket across all events
- `averageRevenuePerEvent`: Average revenue generated per event

**Type Breakdown Object** (only when not filtering by specific type):
- Breakdown by event type showing:
  - `eventCount`: Number of events of this type
  - `totalRevenue`: Total revenue from this event type
  - `totalTicketsSold`: Total tickets sold for this type

**Events Array:**
- `eventId`: Event MongoDB ObjectId
- `eventName`: Name of the event
- `eventType`: Type of event
- `location`: Event location
- `startDate`, `endDate`: Event dates
- `status`: Current event status
- `ticketPrice`: Price per ticket/registration
- `capacity`: Maximum capacity of event
- `ticketsSold`: Number of tickets sold (active registrations)
- `revenue`: Total revenue for this event (ticketsSold × ticketPrice)
- `occupancyRate`: Percentage of capacity filled (null if no capacity set)

**Pagination Object:**
- `page`: Current page number
- `limit`: Number of events per page
- `total`: Total number of events matching filters
- `pages`: Total number of pages available

**Filters Object:**
- `eventType`: Applied event type filter or 'All'
- `startDate`, `endDate`: Applied date range filters or null
- `sortByRevenue`: Applied revenue sorting or null (`asc` or `desc`)
- `includeZeroRevenue`: Whether zero-revenue events are included

##### Error Responses

**Unauthorized (401 Unauthorized)**
```json
{
  "message": "Authentication required"
}
```

**Forbidden (403 Forbidden)**
```json
{
  "message": "Forbidden: Student"
}
```

**Server Error (500 Internal Server Error)**
```json
{
  "message": "Failed to generate sales report",
  "error": "Error details"
}
```

#### Example Requests

##### Get all paid events sales report
```bash
curl -X GET http://localhost:5000/api/reports/sales \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Filter by event type (Requirement 55)
```bash
curl -X GET "http://localhost:5000/api/reports/sales?eventType=Workshop" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Filter by date range (Requirement 55)
```bash
curl -X GET "http://localhost:5000/api/reports/sales?startDate=2025-01-01&endDate=2025-06-30" \
  -H "Cookie: token=<eventoffice-jwt-token>"
```

##### Sort by revenue - least to greatest (Requirement 56)
```bash
curl -X GET "http://localhost:5000/api/reports/sales?sortByRevenue=asc" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Sort by revenue - greatest to least (Requirement 56)
```bash
curl -X GET "http://localhost:5000/api/reports/sales?sortByRevenue=desc" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Combine filters with sorting
```bash
curl -X GET "http://localhost:5000/api/reports/sales?eventType=Bazaar&startDate=2025-03-01&endDate=2025-03-31&sortByRevenue=desc" \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Get second page with 15 events per page
```bash
curl -X GET "http://localhost:5000/api/reports/sales?page=2&limit=15" \
  -H "Authorization: Bearer <eventoffice-jwt-token>"
```

##### Combine pagination with filters and sorting
```bash
curl -X GET "http://localhost:5000/api/reports/sales?eventType=Workshop&sortByRevenue=desc&page=1&limit=10" \
  -H "Authorization: Bearer <admin-jwt-token>"
```

##### Using JavaScript fetch with sorting
```javascript
fetch('http://localhost:5000/api/reports/sales?eventType=Workshop&startDate=2025-01-01&sortByRevenue=desc', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer ' + token
  }
})
.then(response => response.json())
.then(data => {
  console.log('Total Revenue:', data.summary.totalRevenue);
  console.log('Total Tickets Sold:', data.summary.totalTicketsSold);
  console.log('Average Revenue Per Event:', data.summary.averageRevenuePerEvent);
  
  // Display type breakdown
  if (data.typeBreakdown) {
    console.log('Revenue by Event Type:');
    Object.entries(data.typeBreakdown).forEach(([type, stats]) => {
      console.log(`  ${type}: $${stats.totalRevenue} (${stats.eventCount} events)`);
    });
  }
  
  // Events are already sorted by revenue (desc) from API
  console.log('Events by Revenue (Highest to Lowest):');
  data.events.forEach(event => {
    console.log(`  ${event.eventName}: $${event.revenue} (${event.ticketsSold} tickets @ $${event.ticketPrice})`);
  });
});
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Report generated successfully |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized (must be EventOffice or Admin) |
| 500 | Internal Server Error - Server-side error occurred |

#### Revenue Calculation

**Revenue Formula:**
```
Event Revenue = Number of Tickets Sold × Ticket Price
Total Revenue = Sum of all Event Revenues
```

**Tickets Sold Calculation:**
- Count of EventRegistration records with status != 'Cancelled'
- Only active registrations contribute to revenue
- Cancelled registrations are excluded

**Events Included:**
- Only events with a price field set (price > 0)
- Free events (price = 0 or null) are automatically excluded
- Soft-deleted events are excluded

#### Notes

- **Use Cases**:
  - Financial reporting and revenue tracking
  - Identify most profitable events and event types
  - Budget planning for future events
  - ROI analysis for different event categories
  - Stakeholder reporting and presentations
  - Revenue forecasting based on historical data
- **Filtering Capabilities (Requirement 55)**:
  - **Event Type**: Filter by specific type to analyze category performance
  - **Date Range**: Analyze revenue for specific periods (quarter, semester, year)
  - **Combine Filters**: Mix type and date for detailed financial analysis
- **Type Breakdown**:
  - Automatically provided when viewing all event types
  - Helps identify which event categories generate most revenue
  - Useful for strategic planning and resource allocation
  - Hidden when filtering by specific event type (redundant)
- **Occupancy Rate**:
  - Shows how well events are selling relative to capacity
  - High occupancy (>90%) may indicate need for larger venue
  - Low occupancy (<50%) may suggest pricing or marketing issues
  - Returns null if event has no capacity set
- **Pricing Insights**:
  - `averageTicketPrice` helps benchmark pricing across events
  - Compare ticket prices against occupancy rates
  - Identify pricing sweet spots for different event types
- **Data Accuracy**:
  - Revenue calculated from active registrations only
  - Real-time data (not cached)
  - Uses MongoDB aggregation for performance
  - Excludes cancelled registrations automatically
- **Performance**:
  - Efficient aggregation pipeline
  - Handles hundreds of paid events
  - Results sorted by event start date (newest first)
  - Type breakdown calculated in single pass
- **Empty Results**:
  - Returns zero statistics if no paid events match filters
  - Safe to call even with restrictive filters
  - Always returns valid summary object
- **Free Events**:
  - Automatically excluded from sales report
  - Only events with price > 0 are included
  - Free events appear in attendance report instead
- **Financial Planning**:
  - Use historical data to forecast future revenue
  - Identify seasonal trends in event sales
  - Plan event calendar based on revenue performance
  - Allocate marketing budget to high-revenue event types
- **Comparison with Attendance Report**:
  - Sales report focuses on revenue and financial metrics
  - Attendance report focuses on participation and engagement
  - Use both together for comprehensive event analysis
  - Sales report only includes paid events
  - Attendance report includes all events (free and paid)

---

## Ushering Form Endpoints

### POST /ushering

Create a new ushering form for an event. Event Office creates forms to recruit student ushers for upcoming events.

**Endpoint:** `POST /api/ushering`

#### Authentication

**Required:** Yes  
**Roles:** Event Office only

#### Request Body

```json
{
  "event": "60d5ec49f1b2c8b1f8e4e1a1",
  "neededUshersNumber": 15,
  "teams": [
    {
      "name": "Registration Team",
      "description": "Help attendees register and check-in at the event entrance",
      "calendarLink": "https://calendly.com/event-office/registration-team"
    },
    {
      "name": "Crowd Control Team",
      "description": "Manage crowd flow and ensure safety during the event",
      "calendarLink": "https://calendly.com/event-office/crowd-control"
    },
    {
      "name": "VIP Assistance Team",
      "description": "Provide dedicated support to VIP guests and speakers",
      "calendarLink": "https://calendly.com/event-office/vip-assistance"
    }
  ],
  "compensation": "50 EGP per hour + event certificate",
  "signupDeadline": "2025-12-20T23:59:59.000Z"
}
```

#### Request Body Schema

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| event | String (ObjectId) | Yes | Must be a valid event ID |
| neededUshersNumber | Number | Yes | Minimum 1 |
| teams | Array | Yes | At least 1 team required |
| teams[].name | String | Yes | 2-100 characters, must be unique within form |
| teams[].description | String | Yes | 5-500 characters |
| teams[].calendarLink | String | Yes | Valid URL for interview booking |
| compensation | String | Yes | 2-200 characters, base rate description |
| signupDeadline | Date (ISO 8601) | Yes | Must be in the future and before event start date |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Ushering form created successfully",
  "data": {
    "_id": "60d5ec49f1b2c8b1f8e4e1a2",
    "event": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a1",
      "name": "Tech Conference 2025",
      "type": "Conference",
      "startDate": "2025-12-25T09:00:00.000Z",
      "location": "GUC Main Hall"
    },
    "neededUshersNumber": 15,
    "teams": [
      {
        "name": "Registration Team",
        "description": "Help attendees register and check-in at the event entrance",
        "calendarLink": "https://calendly.com/event-office/registration-team"
      },
      {
        "name": "Crowd Control Team",
        "description": "Manage crowd flow and ensure safety during the event",
        "calendarLink": "https://calendly.com/event-office/crowd-control"
      },
      {
        "name": "VIP Assistance Team",
        "description": "Provide dedicated support to VIP guests and speakers",
        "calendarLink": "https://calendly.com/event-office/vip-assistance"
      }
    ],
    "compensation": "50 EGP per hour + event certificate",
    "signupDeadline": "2025-12-20T23:59:59.000Z",
    "isSignupOpen": true,
    "createdBy": "60d5ec49f1b2c8b1f8e4e1a3",
    "createdAt": "2025-12-11T10:00:00.000Z",
    "updatedAt": "2025-12-11T10:00:00.000Z"
  }
}
```

##### Error Responses

**Event Not Found (404 Not Found)**
```json
{
  "message": "Event not found"
}
```

**Event Not Published (400 Bad Request)**
```json
{
  "message": "Cannot create ushering form for an event that is not published"
}
```

**Event Already Started (400 Bad Request)**
```json
{
  "message": "Cannot create ushering form for an event that has already started"
}
```

**Signup Deadline After Event Start (400 Bad Request)**
```json
{
  "message": "Signup deadline must be before the event start date"
}
```

**Validation Error (400 Bad Request)**
```json
{
  "message": "Team names must be unique",
  "errors": ["Team names must be unique"]
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Ushering form created successfully |
| 400 | Bad Request - Validation error, event not published, or event already started |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not Event Office |
| 404 | Not Found - Event does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Event Validation**: Event must be Published and not yet started
- **Deadline Validation**: Signup deadline must be before the event start date
- **Team Names**: Must be unique within the form
- **Calendar Links**: External calendar booking links (e.g., Calendly)
- **Compensation**: Free-text description of payment/benefits
- **Deadline**: Students cannot apply after this date
- **Auto-Open**: Forms are created with signups open by default
- **Multiple Forms**: Event Office can create new forms for the same event after deleting old ones

---

### GET /ushering

Get all ushering forms. Response varies based on user role.

**Endpoint:** `GET /api/ushering`

#### Authentication

**Required:** Yes  
**Roles:** Event Office, Student, Admin

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| event | String (ObjectId) | No | Filter by event ID |
| status | String | No | Filter by signup status: `open` or `closed` |
| upcoming | Boolean | No | Filter by upcoming deadline (deadline >= now) |

#### Responses

##### Success Response - Event Office/Admin (200 OK)

```json
{
  "message": "Ushering forms retrieved successfully",
  "data": [
    {
      "_id": "60d5ec49f1b2c8b1f8e4e1a2",
      "event": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a1",
        "name": "Tech Conference 2025",
        "type": "Conference",
        "startDate": "2025-12-25T09:00:00.000Z",
        "endDate": "2025-12-25T17:00:00.000Z",
        "location": "GUC Main Hall"
      },
      "neededUshersNumber": 15,
      "teams": [
        {
          "name": "Registration Team",
          "description": "Help attendees register and check-in",
          "calendarLink": "https://calendly.com/event-office/registration-team"
        }
      ],
      "compensation": "50 EGP per hour + event certificate",
      "signupDeadline": "2025-12-20T23:59:59.000Z",
      "isSignupOpen": true,
      "createdBy": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a3",
        "adminName": "Events Admin",
        "email": "events@guc.edu.eg"
      },
      "createdAt": "2025-12-11T10:00:00.000Z",
      "updatedAt": "2025-12-11T10:00:00.000Z"
    }
  ],
  "total": 1
}
```

##### Success Response - Student (200 OK)

```json
{
  "message": "Ushering forms retrieved successfully",
  "data": [
    {
      "_id": "60d5ec49f1b2c8b1f8e4e1a2",
      "event": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a1",
        "name": "Tech Conference 2025",
        "type": "Conference",
        "startDate": "2025-12-25T09:00:00.000Z",
        "endDate": "2025-12-25T17:00:00.000Z",
        "location": "GUC Main Hall"
      },
      "neededUshersNumber": 15,
      "teams": [
        {
          "name": "Registration Team",
          "description": "Help attendees register and check-in",
          "calendarLink": "https://calendly.com/event-office/registration-team"
        }
      ],
      "compensation": "50 EGP per hour + event certificate",
      "signupDeadline": "2025-12-20T23:59:59.000Z",
      "isSignupOpen": true,
      "createdAt": "2025-12-11T10:00:00.000Z",
      "updatedAt": "2025-12-11T10:00:00.000Z",
      "signedUp": true
    }
  ],
  "total": 1
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Forms retrieved successfully |
| 400 | Bad Request - Invalid query parameters |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Role-Based Response**: Event Office sees creator info, Students see `signedUp` flag
- **signedUp Flag**: Students see `true` if they have an active application for that form
- **Filtering**: All users can filter by event, status, and upcoming deadline
- **Soft Delete**: Only non-deleted forms are returned
- **Sorted**: Results sorted by creation date (newest first)

---

### GET /ushering/:formId

Get ushering form details. Response varies based on user role.

**Endpoint:** `GET /api/ushering/:formId`

#### Authentication

**Required:** Yes  
**Roles:** Event Office, Student, Admin

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Responses

##### Success Response - Event Office/Admin (200 OK)

```json
{
  "message": "Ushering form details retrieved successfully",
  "data": {
    "form": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a2",
      "event": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a1",
        "name": "Tech Conference 2025",
        "type": "Conference",
        "startDate": "2025-12-25T09:00:00.000Z",
        "endDate": "2025-12-25T17:00:00.000Z",
        "location": "GUC Main Hall"
      },
      "neededUshersNumber": 15,
      "teams": [
        {
          "name": "Registration Team",
          "description": "Help attendees register and check-in",
          "calendarLink": "https://calendly.com/event-office/registration-team"
        },
        {
          "name": "Crowd Control Team",
          "description": "Manage crowd flow and ensure safety",
          "calendarLink": "https://calendly.com/event-office/crowd-control"
        }
      ],
      "compensation": "50 EGP per hour + event certificate",
      "signupDeadline": "2025-12-20T23:59:59.000Z",
      "isSignupOpen": true,
      "createdBy": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a3",
        "adminName": "Events Admin",
        "email": "events@guc.edu.eg"
      },
      "createdAt": "2025-12-11T10:00:00.000Z",
      "updatedAt": "2025-12-11T10:00:00.000Z"
    },
    "statistics": {
      "totalApplications": 18,
      "activeApplications": 14,
      "cancelledApplications": 4,
      "perTeamCounts": {
        "Registration Team": {
          "active": 8,
          "cancelled": 2,
          "total": 10
        },
        "Crowd Control Team": {
          "active": 6,
          "cancelled": 2,
          "total": 8
        }
      },
      "totalCapacity": 15,
      "capacityRemaining": 1,
      "isFull": false
    }
  }
}
```

##### Success Response - Student (200 OK)

```json
{
  "message": "Ushering form retrieved successfully",
  "data": {
    "_id": "60d5ec49f1b2c8b1f8e4e1a2",
    "event": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a1",
      "name": "Tech Conference 2025",
      "type": "Conference",
      "startDate": "2025-12-25T09:00:00.000Z",
      "endDate": "2025-12-25T17:00:00.000Z",
      "location": "GUC Main Hall"
    },
    "neededUshersNumber": 15,
    "teams": [
      {
        "name": "Registration Team",
        "description": "Help attendees register and check-in",
        "calendarLink": "https://calendly.com/event-office/registration-team"
      },
      {
        "name": "Crowd Control Team",
        "description": "Manage crowd flow and ensure safety",
        "calendarLink": "https://calendly.com/event-office/crowd-control"
      }
    ],
    "compensation": "50 EGP per hour + event certificate",
    "signupDeadline": "2025-12-20T23:59:59.000Z",
    "isSignupOpen": true,
    "createdAt": "2025-12-11T10:00:00.000Z",
    "updatedAt": "2025-12-11T10:00:00.000Z",
    "hasSignedUp": true,
    "selectedTeam": "Registration Team"
  }
}
```

##### Error Response (404 Not Found)

```json
{
  "message": "Ushering form not found"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Form details retrieved successfully |
| 400 | Bad Request - Invalid form ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User role not authorized |
| 404 | Not Found - Form does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Role-Based Response**: Event Office/Admin get form + statistics, Students get form + hasSignedUp flag
- **hasSignedUp Flag**: `true` if student has an active application, `false` otherwise
- **selectedTeam**: Team name the student applied for (null if not signed up)
- **Statistics**: Only visible to Event Office/Admin, includes application counts and capacity info
- **Student View**: Students don't see creator information or application statistics

---

### PATCH /ushering/:formId/toggle-signup

Toggle signup status for an ushering form (open/close signups).

**Endpoint:** `PATCH /api/ushering/:formId/toggle-signup`

#### Authentication

**Required:** Yes  
**Roles:** Event Office only

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Request Body

```json
{
  "isSignupOpen": false
}
```

#### Request Body Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| isSignupOpen | Boolean | Yes | `true` to open signups, `false` to close |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Signups closed successfully",
  "data": {
    "_id": "60d5ec49f1b2c8b1f8e4e1a2",
    "event": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a1",
      "name": "Tech Conference 2025",
      "type": "Conference",
      "startDate": "2025-12-25T09:00:00.000Z",
      "endDate": "2025-12-25T17:00:00.000Z",
      "location": "GUC Main Hall"
    },
    "neededUshersNumber": 15,
    "isSignupOpen": false,
    "signupDeadline": "2025-12-20T23:59:59.000Z",
    "createdAt": "2025-12-11T10:00:00.000Z",
    "updatedAt": "2025-12-11T15:00:00.000Z"
  }
}
```

##### Error Response (404 Not Found)

```json
{
  "message": "Ushering form not found"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Signup status toggled successfully |
| 400 | Bad Request - Invalid form ID or body |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not Event Office |
| 404 | Not Found - Form does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Manual Control**: Event Office can manually open/close signups anytime
- **Auto-Close**: System auto-closes when capacity is reached
- **Deadline**: Students still cannot apply after deadline even if open
- **Reopen**: Can reopen signups if capacity becomes available

---

### POST /ushering/:formId/apply

Student applies for an ushering position.

**Endpoint:** `POST /api/ushering/:formId/apply`

#### Authentication

**Required:** Yes  
**Roles:** Student only

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Request Body

```json
{
  "firstName": "Ahmed",
  "lastName": "Hassan",
  "email": "ahmed.hassan@student.guc.edu.eg",
  "phoneNumber": "+20 123 456 7890",
  "emergencyContact": "+20 100 111 2222",
  "selectedTeam": "Registration Team"
}
```

#### Request Body Schema

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| firstName | String | Yes | 2-50 characters |
| lastName | String | Yes | 2-50 characters |
| email | String | Yes | Valid email address |
| phoneNumber | String | Yes | 7-20 characters, numbers and phone formatting chars |
| emergencyContact | String | Yes | 7-20 characters, numbers and phone formatting chars |
| selectedTeam | String | Yes | Must match a team name in the form |

#### Responses

##### Success Response (201 Created)

```json
{
  "message": "Application submitted successfully. Check your email for the interview booking link.",
  "data": {
    "_id": "60d5ec49f1b2c8b1f8e4e1a4",
    "usheringForm": "60d5ec49f1b2c8b1f8e4e1a2",
    "student": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a5",
      "firstName": "Ahmed",
      "lastName": "Hassan",
      "email": "ahmed.hassan@student.guc.edu.eg",
      "universityId": "12-3456"
    },
    "studentData": {
      "firstName": "Ahmed",
      "lastName": "Hassan",
      "email": "ahmed.hassan@student.guc.edu.eg",
      "phoneNumber": "+20 123 456 7890",
      "emergencyContact": "+20 100 111 2222"
    },
    "selectedTeam": "Registration Team",
    "status": "Active",
    "appliedAt": "2025-12-11T12:00:00.000Z",
    "createdAt": "2025-12-11T12:00:00.000Z",
    "updatedAt": "2025-12-11T12:00:00.000Z"
  },
  "capacityReached": false
}
```

##### Success Response - Capacity Reached (201 Created)

```json
{
  "message": "Application submitted successfully. Check your email for the interview booking link.",
  "data": { /* ... application data ... */ },
  "capacityReached": true
}
```

##### Error Responses

**Signups Closed (400 Bad Request)**
```json
{
  "message": "Signups are currently closed for this ushering form"
}
```

**Deadline Passed (400 Bad Request)**
```json
{
  "message": "Signup deadline has passed"
}
```

**Already Applied (400 Bad Request)**
```json
{
  "message": "You have already applied for this ushering form"
}
```

**Capacity Full (400 Bad Request)**
```json
{
  "message": "This ushering form has reached maximum capacity"
}
```

**Team Not Found (400 Bad Request)**
```json
{
  "message": "Selected team does not exist in this ushering form"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 201 | Created - Application submitted successfully |
| 400 | Bad Request - Validation error, closed, deadline passed, already applied, or capacity full |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not a Student |
| 404 | Not Found - Form does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Side Effects

1. **Email Sent**: Student receives confirmation email with calendar link for selected team
2. **Auto-Close**: If capacity reached, form auto-closes and Event Office is notified
3. **Notification**: Event Office receives notification when capacity is reached

#### Notes

- **Students Only**: Only users with Student role can apply
- **One Active Application**: Student can only have one active application per form
- **Reapply**: Student can reapply after cancelling previous application
- **Team Selection**: Must select one of the teams defined in the form
- **Calendar Link**: Email contains the calendar link specific to selected team
- **Personal Data**: Phone and emergency contact stored only in application

---

### DELETE /ushering/:formId/application

Cancel student's ushering application.

**Endpoint:** `DELETE /api/ushering/:formId/application`

#### Authentication

**Required:** Yes  
**Roles:** Student only

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Application cancelled successfully",
  "data": {
    "_id": "60d5ec49f1b2c8b1f8e4e1a4",
    "usheringForm": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a2",
      "event": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a1",
        "name": "Tech Conference 2025"
      },
      "neededUshersNumber": 15,
      "compensation": "50 EGP per hour"
    },
    "student": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a5",
      "firstName": "Ahmed",
      "lastName": "Hassan",
      "email": "ahmed.hassan@student.guc.edu.eg",
      "universityId": "12-3456"
    },
    "studentData": {
      "firstName": "Ahmed",
      "lastName": "Hassan",
      "email": "ahmed.hassan@student.guc.edu.eg",
      "phoneNumber": "+20 123 456 7890",
      "emergencyContact": "+20 100 111 2222"
    },
    "selectedTeam": "Registration Team",
    "status": "Cancelled",
    "appliedAt": "2025-12-11T12:00:00.000Z",
    "cancelledAt": "2025-12-11T14:00:00.000Z"
  }
}
```

##### Error Response (404 Not Found)

```json
{
  "message": "Active application not found"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Application cancelled successfully |
| 400 | Bad Request - Invalid form ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not a Student |
| 404 | Not Found - No active application found |
| 500 | Internal Server Error - Server-side error occurred |

#### Side Effects

1. **Notification**: Event Office receives notification about the cancellation
2. **Status Change**: Application status changed to 'Cancelled'
3. **Capacity**: Frees up one slot in the form capacity

#### Notes

- **Own Application**: Student can only cancel their own application
- **Active Only**: Can only cancel applications with 'Active' status
- **Reapply**: Student can reapply after cancelling
- **Event Office Notified**: Event Office receives in-app notification with student and team details

---

### GET /ushering/:formId/applications

Get paginated applications for an ushering form. Event Office only.

**Endpoint:** `GET /api/ushering/:formId/applications`

#### Authentication

**Required:** Yes  
**Roles:** Event Office, Admin

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| page | Number | No | 1 | Page number |
| limit | Number | No | 20 | Items per page (max 100) |
| status | String | No | - | Filter by status: `Active` or `Cancelled` |
| team | String | No | - | Filter by team name |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Applications retrieved successfully",
  "data": [
    {
      "_id": "60d5ec49f1b2c8b1f8e4e1a4",
      "usheringForm": "60d5ec49f1b2c8b1f8e4e1a2",
      "student": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a5",
        "firstName": "Ahmed",
        "lastName": "Hassan",
        "email": "ahmed.hassan@student.guc.edu.eg",
        "universityId": "12-3456"
      },
      "studentData": {
        "firstName": "Ahmed",
        "lastName": "Hassan",
        "email": "ahmed.hassan@student.guc.edu.eg",
        "phoneNumber": "+20 123 456 7890",
        "emergencyContact": "+20 100 111 2222"
      },
      "selectedTeam": "Registration Team",
      "status": "Active",
      "appliedAt": "2025-12-11T12:00:00.000Z",
      "createdAt": "2025-12-11T12:00:00.000Z",
      "updatedAt": "2025-12-11T12:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalCount": 42,
    "limit": 20,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Applications retrieved successfully |
| 400 | Bad Request - Invalid query parameters or form ID |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not Event Office/Admin |
| 404 | Not Found - Form does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Notes

- **Pagination**: Default 20 items per page, max 100
- **Filtering**: Can filter by status and/or team
- **Student Details**: Includes both User profile and application-specific data
- **Contact Info**: Phone and emergency contact available for Event Office
- **Sorted**: Applications sorted by application date (newest first)
- **Export Ready**: Data suitable for creating contact lists or reports

---

### DELETE /ushering/:formId

Delete an ushering form (soft delete). Event Office only.

**Endpoint:** `DELETE /api/ushering/:formId`

#### Authentication

**Required:** Yes  
**Roles:** Event Office only

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| formId | String (ObjectId) | Yes | Ushering form ID |

#### Responses

##### Success Response (200 OK)

```json
{
  "message": "Ushering form deleted successfully",
  "data": {
    "form": {
      "_id": "60d5ec49f1b2c8b1f8e4e1a2",
      "event": {
        "_id": "60d5ec49f1b2c8b1f8e4e1a1",
        "name": "Tech Conference 2025",
        "type": "Conference",
        "startDate": "2025-12-25T09:00:00.000Z",
        "location": "GUC Main Hall"
      },
      "neededUshersNumber": 15,
      "deletedAt": "2025-12-11T16:00:00.000Z"
    },
    "notifiedStudents": 12
  }
}
```

##### Error Response (404 Not Found)

```json
{
  "message": "Ushering form not found"
}
```

#### Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Form deleted successfully |
| 400 | Bad Request - Invalid form ID format |
| 401 | Unauthorized - Missing or invalid authentication token |
| 403 | Forbidden - User is not Event Office |
| 404 | Not Found - Form does not exist |
| 500 | Internal Server Error - Server-side error occurred |

#### Side Effects

1. **Form Soft Deleted**: Form marked as deleted but remains in database
2. **Applications Deleted**: All applications (Active and Cancelled) are soft deleted
3. **Students Notified**: All students with active applications receive in-app notification
4. **New Forms Allowed**: Event Office can create new forms for same event after deletion

#### Notes

- **Soft Delete**: Form and applications are marked deleted, not permanently removed
- **Notification**: Students with active applications are notified
- **Count Returned**: Response includes number of students notified
- **Reusable**: Same event can have new ushering form created after deletion
- **Data Retained**: All data preserved for historical/audit purposes
- **No Recovery**: Currently no restore endpoint (future enhancement)

---
