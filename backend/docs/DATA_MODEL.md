# Data Models Documentation

This document describes the MongoDB data models used in the Nazamly backend application.

## Table of Contents

1. [Overview](#overview)
2. [User Model](#user-model)
3. [SignupRequest Model](#signuprequest-model)
4. [Event Model](#event-model)
5. [EventRegistration Model](#eventregistration-model)
6. [Transaction Model](#transaction-model)
7. [BoothApplication Model](#boothapplication-model)
8. [Notification Model](#notification-model)
9. [Court Model](#court-model)
10. [CourtReservation Model](#courtreservation-model)
11. [GymSession Model](#gymsession-model)
12. [GymRegistration Model](#gymregistration-model)
13. [LoyaltyProgramApplication Model](#loyaltyprogramapplication-model)
14. [Usage Examples](#usage-examples)
15. [Model Relationships](#model-relationships-diagram)
16. [Notes](#notes)

## Overview

The application uses MongoDB with Mongoose ODM for data modeling. All models include automatic timestamps (`createdAt` and `updatedAt`) and follow consistent naming conventions.

**Total Models:** 12

| Model | Collection | Description |
|-------|------------|-------------|
| User | `users` | All user accounts (Student, Staff, TA, Professor, Vendor, Admin, EventOffice) |
| SignupRequest | `signuprequests` | Pending signup requests for Staff/TA/Professor roles |
| Event | `events` | All events (Workshop, Trip, Bazaar, Conference, GymSession) |
| EventRegistration | `eventregistrations` | User registrations for events |
| Transaction | `transactions` | Wallet transaction history (payments, refunds, deposits) |
| BoothApplication | `boothapplications` | Vendor booth applications for bazaars and platform |
| Notification | `notifications` | In-app notifications for users |
| Court | `courts` | Sports courts available for booking (Basketball, Tennis, Football) |
| CourtReservation | `courtreservations` | Court reservations by users (relational design) |
| GymSession | `gymsessions` | Gym class sessions and schedules |
| GymRegistration | `gymregistrations` | User registrations for gym sessions |
| LoyaltyProgramApplication | `loyaltyprogramapplications` | Vendor loyalty program participation records |

---

## User Model

**Collection Name:** `users`  
**File:** `src/models/User.js`

### Schema Definition

```javascript
{
  email: String (required, unique, lowercase),
  password: String (required),
  status: String (enum, default: 'Active'),
  role: String (enum, required),
  
  // Role-specific fields
  firstName: String (optional),
  lastName: String (optional), 
  universityId: String (optional),
  CompanyName: String (optional),
  adminName: String (optional),
  
  // Profile Picture
  profilePicture: {
    url: String,
    publicId: String
  },
  
  // Wallet for payments and refunds
  walletBalance: Number (default: 0, min: 0, required),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `email` | String | ✅ | User's email address | Unique, lowercase |
| `password` | String | ✅ | Hashed password | - |
| `status` | String | ✅ | Account status | Enum: ['Active', 'Blocked'], Default: 'Active' |
| `role` | String | ✅ | User role type | Enum: ['Student', 'Staff', 'TA', 'Professor', 'Vendor', 'Admin', 'EventOffice'] |
| `firstName` | String | ❌ | First name | Required for: Student, Staff, TA, Professor |
| `lastName` | String | ❌ | Last name | Required for: Student, Staff, TA, Professor |
| `universityId` | String | ❌ | University ID | Required for: Student, Staff, TA, Professor |
| `CompanyName` | String | ❌ | Company name | Required for: Vendor |
| `adminName` | String | ❌ | Admin display name | Required for: Admin, EventOffice |
| `profilePicture.url` | String | ❌ | Cloudinary image URL | - |
| `profilePicture.publicId` | String | ❌ | Cloudinary public ID | For deletion |
| `walletBalance` | Number | ✅ | User's wallet balance | Min: 0, Default: 0, Used for event payments and refunds |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted |

### Role-Specific Field Requirements

- **Student**: `firstName`, `lastName`, `universityId`
- **Staff/TA/Professor**: `firstName`, `lastName`, `universityId`
- **Vendor**: `CompanyName`
- **Admin/EventOffice**: `adminName`

### Indexes

- `email`: Unique index (automatically created)
- `{role: 1, status: 1, createdAt: -1}`: Compound index for filtering and sorting
- `deletedAt`: Index for soft delete filtering
- `email`: Text index for search functionality

### Soft Delete

The User model implements soft delete functionality:

**Methods:**
- `softDelete()` - Marks the user as deleted by setting `deletedAt` timestamp
- `restore()` - Restores a soft-deleted user by clearing `deletedAt`
- `isDeleted()` - Checks if the user is soft-deleted

**Query Helpers:**
- `notDeleted()` - Filters out soft-deleted users
- `onlyDeleted()` - Returns only soft-deleted users

**Middleware:**
- Pre-find hook automatically excludes soft-deleted users unless `includeDeleted` option is set

---

## SignupRequest Model

**Collection Name:** `signuprequests`  
**File:** `src/models/SignupRequest.js`

### Schema Definition

```javascript
{
  email: String (required, unique, lowercase),
  password: String (required),
  firstName: String (required),
  lastName: String (required),
  universityId: String (required),
  status: String (enum, default: 'Pending'),
  
  // Admin review fields
  reviewedBy: ObjectId (optional, ref: 'User'),
  reviewedAt: Date (optional),
  assignedRole: String (enum, optional),
  
  // Email verification fields
  verificationToken: String (optional),
  verificationTokenExpires: Date (optional),
  verifiedAt: Date (optional),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `email` | String | ✅ | Applicant's email | Unique, lowercase |
| `password` | String | ✅ | Hashed password | Stored hashed |
| `firstName` | String | ✅ | Applicant's first name | - |
| `lastName` | String | ✅ | Applicant's last name | - |
| `universityId` | String | ✅ | University ID | - |
| `status` | String | ✅ | Request status | Enum: ['Pending', 'Approved', 'Rejected', 'Verified'], Default: 'Pending' |
| `reviewedBy` | ObjectId | ❌ | Admin who reviewed | References User model |
| `reviewedAt` | Date | ❌ | Review timestamp | Set when status changes |
| `assignedRole` | String | ❌ | Role assigned by admin | Enum: ['Staff', 'TA', 'Professor'] |
| `verificationToken` | String | ❌ | Email verification token (hashed) | Generated when approved |
| `verificationTokenExpires` | Date | ❌ | Token expiration date | Set when token generated (48 hours) |
| `verifiedAt` | Date | ❌ | Verification timestamp | Set when user verifies email |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted |

### Status Flow

1. **Pending** → Initial state when request is submitted
2. **Approved** → Admin approves the request, verification token generated
3. **Verified** → User clicks verification link and completes signup
4. **Rejected** → Admin rejects the request

### Relationships

- `reviewedBy` → References `User` model (Admin who processed the request)

### Indexes

- `email`: Unique index (automatically created)

### Soft Delete

The SignupRequest model implements soft delete functionality:

**Methods:**
- `softDelete()` - Marks the request as deleted by setting `deletedAt` timestamp
- `restore()` - Restores a soft-deleted request by clearing `deletedAt`
- `isDeleted()` - Checks if the request is soft-deleted

**Query Helpers:**
- `notDeleted()` - Filters out soft-deleted requests
- `onlyDeleted()` - Returns only soft-deleted requests

**Middleware:**
- Pre-find hook automatically excludes soft-deleted requests unless `includeDeleted` option is set

---

## Event Model

**Collection Name:** `events`  
**File:** `src/models/Event.js`

### Schema Definition

```javascript
{
  name: String (required),
  type: String (enum, required),
  description: String (optional),
  location: String (optional),
  startDate: Date (optional),
  endDate: Date (optional),
  registrationDeadline: Date (optional),
  status: String (enum, default: 'Pending'),
  creator: ObjectId (ref: 'User'),
  
  // Review workflow fields
  reviewedBy: ObjectId (ref: 'User'),
  reviewedAt: Date,
  rejectionReason: String,
  editRequests: String,
  
  // Professor/Instructor information
  professorName: String,
  
  // Type-specific fields
  price: Number,
  capacity: Number,
  agenda: String,
  faculty: String,
  budget: Number,
  
  // Conference specific
  websiteLink: String,
  fundingSource: String (enum),
  extraResources: String,
  
  // Gym session specific
  sessionType: String,
  durationMinutes: Number,
  maxParticipants: Number,
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `name` | String | ✅ | Event name | - |
| `type` | String | ✅ | Event type | Enum: ['Workshop', 'Trip', 'Bazaar', 'Conference', 'GymSession'] |
| `description` | String | ❌ | Event description | - |
| `location` | String | ❌ | Event location | - |
| `startDate` | Date | ❌ | Event start date/time | - |
| `endDate` | Date | ❌ | Event end date/time | - |
| `registrationDeadline` | Date | ❌ | Last date to register | - |
| `status` | String | ✅ | Event status | Enum: ['Pending', 'Published', 'Cancelled', 'Rejected'], Default: 'Pending' |
| `creator` | ObjectId | ❌ | User who created event | References User model |
| `reviewedBy` | ObjectId | ❌ | EventOffice who reviewed | References User model |
| `reviewedAt` | Date | ❌ | Review timestamp | - |
| `rejectionReason` | String | ❌ | Reason for rejection | Set when status is 'Rejected' |
| `editRequests` | String | ❌ | Requested changes | For workshop edit requests |
| `professorName` | String | ❌ | Professor/instructor name | For workshops/conferences |
| `price` | Number | ❌ | Event price | For trips, workshops |
| `capacity` | Number | ❌ | Maximum attendees | - |
| `agenda` | String | ❌ | Event agenda/schedule | For conferences, workshops |
| `faculty` | String | ❌ | Faculty/department | - |
| `budget` | Number | ❌ | Required budget | For conferences |
| `websiteLink` | String | ❌ | Conference website | For conferences |
| `fundingSource` | String | ❌ | Funding source | Enum: ['External', 'GUC', null] |
| `extraResources` | String | ❌ | Additional resources | For conferences |
| `sessionType` | String | ❌ | Type of gym session | For gym sessions |
| `durationMinutes` | Number | ❌ | Session duration | For gym sessions |
| `maxParticipants` | Number | ❌ | Max participants | For gym sessions |

### Event Types and Required Fields

**Bazaar:**
- `name`, `location`, `startDate`, `endDate`, `registrationDeadline`
- Optional: `description`, `price`, `capacity`

**Trip:**
- `name`, `location`, `startDate`, `endDate`, `price`
- Optional: `description`, `capacity`

**Conference:**
- `name`, `description`, `location`, `startDate`, `endDate`, `agenda`, `budget`, `fundingSource`
- Optional: `websiteLink`, `extraResources`

**Workshop:**
- `name`, `description`, `location`, `startDate`, `endDate`, `professorName`, `agenda`, `faculty`
- Optional: `price`, `capacity`

**GymSession:**
- `name`, `description`, `location`, `startDate`, `sessionType`, `durationMinutes`, `maxParticipants`

### Status Flow

1. **Pending** → Initial state for all events
2. **Published** → Event is approved and visible to users
3. **Rejected** → Event was rejected (workshops)
4. **Cancelled** → Event was cancelled

### Relationships

- `creator` → References `User` model (EventOffice, Vendor, or Professor)
- `reviewedBy` → References `User` model (EventOffice who reviewed)

---

## EventRegistration Model

**Collection Name:** `eventregistrations`  
**File:** `src/models/EventRegistration.js`

### Schema Definition

```javascript
{
  event: ObjectId (required, ref: 'Event'),
  user: ObjectId (required, ref: 'User'),
  registrationData: {
    firstName: String (required),
    lastName: String (required),
    email: String (required),
    universityId: String (required),
    role: String (enum, required)
  },
  status: String (enum, default: 'Registered'),
  registeredAt: Date (default: now),
  cancelledAt: Date (optional),
  
  // Payment details
  paymentDetails: {
    amount: Number,
    method: String (enum: ['Card', 'Wallet', null]),
    transactionId: String,
    status: String (enum, default: 'Completed'),
    paidAt: Date,
    refundedAt: Date
  },
  
  // Rating fields
  rating: Number (1-5, optional),
  review: String (max 1000 chars, optional),
  ratedAt: Date (optional),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `event` | ObjectId | ✅ | Event being registered for | References Event model, indexed |
| `user` | ObjectId | ✅ | User registering | References User model, indexed |
| `registrationData.firstName` | String | ✅ | User's first name | Stored for record-keeping |
| `registrationData.lastName` | String | ✅ | User's last name | Stored for record-keeping |
| `registrationData.email` | String | ✅ | User's email | Stored for record-keeping |
| `registrationData.universityId` | String | ✅ | User's university ID | Stored for record-keeping |
| `registrationData.role` | String | ✅ | User's role at registration | Enum: ['Student', 'Staff', 'TA', 'Professor'] |
| `status` | String | ✅ | Registration status | Enum: ['Registered', 'Cancelled', 'Attended', 'NoShow'], Default: 'Registered' |
| `registeredAt` | Date | ✅ | Registration timestamp | Auto-set to current time |
| `cancelledAt` | Date | ❌ | Cancellation timestamp | Set when registration cancelled |
| `paymentDetails.amount` | Number | ❌ | Amount paid | null for free events |
| `paymentDetails.method` | String | ❌ | Payment method used | Enum: ['Card', 'Wallet', null] |
| `paymentDetails.transactionId` | String | ❌ | Stripe payment intent ID | For card payments only |
| `paymentDetails.status` | String | ❌ | Payment status | Enum: ['Pending', 'Completed', 'Failed', 'Refunded'], Default: 'Completed' |
| `paymentDetails.paidAt` | Date | ❌ | Payment timestamp | Set when payment completed |
| `paymentDetails.refundedAt` | Date | ❌ | Refund timestamp | Set when refund processed |
| `rating` | Number | ❌ | Event rating (1-5) | Only after event ends |
| `review` | String | ❌ | Event review text | Max 1000 characters |
| `ratedAt` | Date | ❌ | Rating timestamp | Set when user rates event |

### Indexes

- `{event: 1, user: 1}`: Compound unique index (ensures one registration per user per event)
- `event`: Single field index for event lookups
- `user`: Single field index for user lookups
- `{event: 1, status: 1}`: Compound index for filtering registrations by status
- `{'paymentDetails.transactionId': 1}`: Sparse index for Stripe payment intent lookups (webhook)

### Methods

**cancel()** - Cancels the registration
```javascript
registration.cancel(); // Sets status to 'Cancelled' and cancelledAt timestamp
```

### Relationships

- `event` → References `Event` model
- `user` → References `User` model

### Notes

- Registration data is stored at registration time for historical record-keeping
- Users can only register once per event (enforced by unique compound index)
- Cancelled registrations remain in the database with status 'Cancelled'
- **Payment Integration:**
  - Free events: `paymentDetails` is null
  - Wallet payments: Amount deducted from user's wallet atomically
  - Card payments: Processed via Stripe, `transactionId` stores payment intent ID
  - Refunds: Always go to user's wallet, regardless of original payment method
- **Cancellation Policy:**
  - Cancellations allowed only if ≥14 days before event start date
  - Full refund to wallet if cancellation policy met
  - No refund if <14 days before event

---

## Transaction Model

**Collection Name:** `transactions`  
**File:** `src/models/Transaction.js`

### Schema Definition

```javascript
{
  user: ObjectId (required, ref: 'User'),
  amount: Number (required),
  type: String (enum, required),
  description: String (required),
  metadata: {
    event: ObjectId (ref: 'Event'),
    registration: ObjectId (ref: 'EventRegistration'),
    eventName: String,
    paymentMethod: String (enum: ['Card', 'Wallet', null])
  },
  balanceBefore: Number (required),
  balanceAfter: Number (required),
  createdAt: Date (default: now)
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `user` | ObjectId | ✅ | User who made transaction | References User model, indexed |
| `amount` | Number | ✅ | Transaction amount | Negative for payments, positive for refunds/deposits |
| `type` | String | ✅ | Transaction type | Enum: ['PAYMENT', 'REFUND', 'DEPOSIT'] |
| `description` | String | ✅ | Transaction description | Max 500 characters |
| `metadata.event` | ObjectId | ❌ | Related event | References Event model |
| `metadata.registration` | ObjectId | ❌ | Related registration | References EventRegistration model |
| `metadata.eventName` | String | ❌ | Event name | For display purposes |
| `metadata.paymentMethod` | String | ❌ | Payment method | Enum: ['Card', 'Wallet', null] |
| `balanceBefore` | Number | ✅ | Wallet balance before transaction | Audit trail |
| `balanceAfter` | Number | ✅ | Wallet balance after transaction | Audit trail |
| `createdAt` | Date | ✅ | Transaction timestamp | Auto-set, indexed descending |

### Indexes

- `user`: Single field index for user lookups
- `{user: 1, createdAt: -1}`: Compound index for user transaction history (sorted by date)
- `{type: 1, createdAt: -1}`: Compound index for filtering by transaction type
- `createdAt`: Single field index descending for sorting

### Relationships

- `user` → References `User` model
- `metadata.event` → References `Event` model (optional)
- `metadata.registration` → References `EventRegistration` model (optional)

### Notes

- Every wallet operation creates a transaction record for audit trail
- Negative amounts represent money leaving the wallet (payments)
- Positive amounts represent money entering the wallet (refunds, deposits)
- `balanceBefore` and `balanceAfter` provide complete audit trail
- Card payments also create transaction records (for logging purposes, balance unchanged)
- Transactions are immutable once created

---

## BoothApplication Model

**Collection Name:** `boothapplications`  
**File:** `src/models/BoothApplication.js`

### Schema Definition

```javascript
{
  vendor: ObjectId (required, ref: 'User'),
  event: ObjectId (optional, ref: 'Event'),
  boothSize: String (optional),
  attendees: Array (optional),
  status: String (enum, default: 'pending'),
  submittedAt: Date (default: now),
  
  // Bazaar-specific
  eventId: ObjectId (ref: 'Event'),
  
  // Platform-specific
  setupDuration: Number,
  setupLocation: String
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `vendor` | ObjectId | ✅ | Vendor applying for booth | References User model |
| `event` | ObjectId | ❌ | Event for booth application | References Event model (optional for platform booths) |
| `boothSize` | String | ❌ | Requested booth size | e.g., "3x3m" |
| `attendees` | Array | ❌ | List of attendees | Max 5 attendees, each with name and email |
| `status` | String | ✅ | Application status | Enum: ['pending', 'approved', 'rejected'], Default: 'pending' |
| `submittedAt` | Date | ✅ | Submission timestamp | Auto-set to current time |
| `eventId` | ObjectId | ❌ | Bazaar event reference | References Event model (for bazaar booths) |
| `setupDuration` | Number | ❌ | Setup time in hours | For platform booths |
| `setupLocation` | String | ❌ | Booth location | For platform booths, e.g., "Hall A, Zone 4" |

### Attendee Object Schema

```javascript
{
  name: String,
  email: String
}
```

### Application Types

**Bazaar Booth:**
- Requires: `vendor`, `eventId`
- Optional: `boothSize`, `attendees`

**Platform Booth:**
- Requires: `vendor`
- Optional: `boothSize`, `attendees`, `setupDuration`, `setupLocation`
- Note: `event` field is not set for platform booths

### Validation

- Maximum 5 attendees per application (validated by custom validator)

### Relationships

- `vendor` → References `User` model (must be Vendor role)
- `event` → References `Event` model (for bazaar-specific applications)
- `eventId` → References `Event` model (for bazaar booths)

### Status Flow

1. **pending** → Initial state when application submitted
2. **approved** → Application approved by admin/event office
3. **rejected** → Application rejected

---

## Notification Model

**Collection Name:** `notifications`  
**File:** `src/models/Notification.js`

### Schema Definition

```javascript
{
  recipient: ObjectId (required, ref: 'User'),
  type: String (enum, required),
  message: String (required),
  relatedEvent: ObjectId (optional, ref: 'Event'),
  relatedUser: ObjectId (optional, ref: 'User'),
  read: Boolean (default: false),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `recipient` | ObjectId | ✅ | User receiving the notification | References User model, indexed |
| `type` | String | ✅ | Notification type/category | Enum: see Notification Types below |
| `message` | String | ✅ | Notification message text | - |
| `relatedEvent` | ObjectId | ❌ | Related event reference | References Event model |
| `relatedUser` | ObjectId | ❌ | Related user reference | References User model (e.g., professor who submitted workshop) |
| `read` | Boolean | ✅ | Read status | Default: false, indexed |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted |

### Notification Types

The system supports the following notification types:

| Type | Description | When Triggered | Recipients |
|------|-------------|----------------|------------|
| `workshop_submission` | Professor submitted workshop for review | When professor creates workshop | EventOffice users |
| `event_published` | Event has been published/approved | When EventOffice publishes any event or approves workshop | Professor (for their workshop) + All eligible users (for new event) |
| `workshop_rejected` | Workshop was rejected | When EventOffice rejects workshop | Professor who created the workshop |
| `workshop_edits_requested` | Edits requested for workshop | When EventOffice requests edits | Professor who created the workshop |
| `event_cancelled` | Event was cancelled | When event is cancelled | Registered users |
| `registration_confirmed` | Event registration confirmed | When user registers for event | Registered user |
| `booth_application_status` | Booth application status changed | When booth application approved/rejected | Vendor who applied |

### Indexes

- `recipient`: Single field index for user lookups
- `read`: Single field index for filtering by read status
- `{recipient: 1, read: 1, createdAt: -1}`: Compound index for getting user's notifications sorted by date
- `{recipient: 1, deletedAt: 1, read: 1}`: Compound index for unread count queries
- `createdAt`: TTL index (expires after 90 days) - auto-deletes old notifications

### Soft Delete

The Notification model implements soft delete functionality:

**Methods:**
- `softDelete()` - Marks the notification as deleted by setting `deletedAt` timestamp
- `restore()` - Restores a soft-deleted notification by clearing `deletedAt`
- `isDeleted()` - Checks if the notification is soft-deleted
- `markAsRead()` - Marks the notification as read
- `markAsUnread()` - Marks the notification as unread

**Query Helpers:**
- `notDeleted()` - Filters out soft-deleted notifications
- `onlyDeleted()` - Returns only soft-deleted notifications
- `unread()` - Filters to unread notifications only
- `read()` - Filters to read notifications only

**Middleware:**
- Pre-find hook automatically excludes soft-deleted notifications unless `includeDeleted` option is set

### Relationships

- `recipient` → References `User` model (user receiving notification)
- `relatedEvent` → References `Event` model (optional, event related to notification)
- `relatedUser` → References `User` model (optional, user related to notification)

### Auto-Deletion (TTL)

Notifications are automatically deleted after 90 days (7,776,000 seconds) from creation using MongoDB's TTL index. This keeps the database clean and improves performance.

### Usage in Workflows

**Workshop Submission Workflow:**
1. Professor creates workshop → EventOffice receives `workshop_submission` notification
2. EventOffice approves → Professor receives `event_published` notification, all eligible users receive `event_published` for the new workshop
3. EventOffice rejects → Professor receives `workshop_rejected` notification
4. EventOffice requests edits → Professor receives `workshop_edits_requested` notification

**Event Creation Workflow:**
1. EventOffice creates event (Bazaar, Trip, Conference, GymSession) → All eligible users receive `event_published` notification

---

## Court Model

**Collection Name:** `courts`  
**File:** `src/models/Court.js`

### Schema Definition

```javascript
{
  name: String (required, unique),
  type: String (enum, required),
  location: String (required),
  capacity: Number (required),
  amenities: [String] (optional),
  status: String (enum, default: 'Active'),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `name` | String | ✅ | Court name | Unique, trimmed |
| `type` | String | ✅ | Court type | Enum: ['Basketball', 'Tennis', 'Football'] |
| `location` | String | ✅ | Court location | - |
| `capacity` | Number | ✅ | Maximum capacity | Minimum: 1 |
| `amenities` | Array | ❌ | List of amenities | e.g., ["Night lighting", "Scoreboard", "Seating area"] |
| `status` | String | ✅ | Court status | Enum: ['Active', 'Maintenance', 'Closed'], Default: 'Active' |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted |

### Indexes

- `name`: Unique index (automatically created)
- `{type: 1, status: 1}`: Compound index for filtering by type and status
- `deletedAt`: Index for soft delete filtering
- `name`: Text index for search functionality

### Soft Delete

The Court model implements soft delete functionality:

**Methods:**
- `softDelete()` - Marks the court as deleted by setting `deletedAt` timestamp
- `restore()` - Restores a soft-deleted court by clearing `deletedAt`
- `isDeleted()` - Checks if the court is soft-deleted

**Query Helpers:**
- `notDeleted()` - Filters out soft-deleted courts
- `onlyDeleted()` - Returns only soft-deleted courts

**Middleware:**
- Pre-find hook automatically excludes soft-deleted courts unless `includeDeleted` option is set

### Relationships

- Court reservations are now stored in the separate `CourtReservation` collection (see below)

### Design Notes

- **Relational Architecture**: Court reservations have been moved to a separate `CourtReservation` collection for scalability
- **Static Facility Data**: The Court model now only stores physical facility information
- **No Embedded TimeSlots**: Time slots are no longer embedded; use the CourtReservation model for booking data
- **Performance**: Separation allows for efficient queries and handles millions of reservations without document size issues

---

## CourtReservation Model

**Collection Name:** `courtreservations`  
**File:** `src/models/CourtReservation.js`

### Schema Definition

```javascript
{
  court: ObjectId (required, ref: 'Court'),
  user: ObjectId (required, ref: 'User'),
  date: Date (required, normalized to midnight),
  startTime: String (required),
  endTime: String (required),
  status: String (enum, default: 'Confirmed'),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `court` | ObjectId | ✅ | Court being reserved | References Court model, indexed |
| `user` | ObjectId | ✅ | User making reservation | References User model, indexed |
| `date` | Date | ✅ | Reservation date | Normalized to UTC midnight |
| `startTime` | String | ✅ | Start time | Format: "HH:MM", must be valid university slot |
| `endTime` | String | ✅ | End time | Format: "HH:MM", auto-calculated (startTime + 90 min) |
| `status` | String | ✅ | Reservation status | Enum: ['Confirmed', 'Cancelled'], Default: 'Confirmed' |

### Valid Start Times (University Schedule)

The system only accepts these 5 official university time slots (90 minutes each):
- `08:15` (ends 09:45)
- `10:00` (ends 11:30)
- `11:45` (ends 13:15)
- `13:45` (ends 15:15)
- `15:45` (ends 17:15)

**Note:** Gaps between slots are operational buffers and are NOT bookable.

### Indexes

- `{court: 1, date: 1, status: 1}`: Compound index for availability lookups
- `{user: 1, date: -1}`: Compound index for user history queries
- `{court: 1, date: 1, startTime: 1, status: 1}`: Unique compound index (prevents double-booking, partial filter on Confirmed status)
- `court`: Single field index
- `user`: Single field index

### Methods

**Instance Methods:**

**cancel()** - Cancels the reservation
```javascript
reservation.cancel(); // Sets status to 'Cancelled'
```

**isActive()** - Checks if reservation is active
```javascript
reservation.isActive(); // Returns true if status is 'Confirmed'
```

**Static Methods:**

**findOverlapping()** - Finds overlapping reservations
```javascript
const overlaps = await CourtReservation.findOverlapping(courtId, date, startTime, endTime, excludeId);
// Returns array of overlapping confirmed reservations
```

**getUserReservations()** - Gets user's reservations
```javascript
const userReservations = await CourtReservation.getUserReservations(userId, { status: 'Confirmed', fromDate, toDate });
// Returns array of reservations with populated court details
```

### Middleware

**Pre-save:** Normalizes date to UTC midnight before saving

### Relationships

- `court` → References `Court` model (physical facility)
- `user` → References `User` model (person making reservation)

### Validation

- `startTime` must be one of the 5 valid university time slots (enforced by validator)
- Time format must match `HH:MM` pattern (enforced by regex)
- Unique constraint prevents multiple confirmed reservations for same court/date/time

### Race Condition Protection

The model uses a partial unique index to prevent double-booking:
- Only applies to reservations with status `Confirmed`
- Allows multiple cancelled reservations for same slot
- Database-level protection against concurrent booking attempts

---

## GymSession Model

**Collection Name:** `gymsessions`  
**File:** `src/models/GymSession.js`

### Schema Definition

```javascript
{
  date: Date (required),
  durationMinutes: Number (required),
  type: String (enum, required),
  maxParticipants: Number (default: 0),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `date` | Date | ✅ | Session date and time | Combined date and time |
| `durationMinutes` | Number | ✅ | Session duration | In minutes |
| `type` | String | ✅ | Session type | Enum: ['yoga', 'pilates', 'aerobics', 'zumba', 'cross circuit', 'kick-boxing'] |
| `maxParticipants` | Number | ✅ | Maximum participants | Default: 0 |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted |

### Indexes

- `date`: Index for date queries
- `type`: Index for filtering by session type
- `deletedAt`: Index for soft delete filtering

### Soft Delete

The GymSession model implements soft delete functionality:

**Methods:**
- `softDelete()` - Marks the session as deleted by setting `deletedAt` timestamp
- `restore()` - Restores a soft-deleted session by clearing `deletedAt`
- `isDeleted()` - Checks if the session is soft-deleted

**Query Helpers:**
- `notDeleted()` - Filters out soft-deleted sessions

**Middleware:**
- Pre-find hook automatically excludes soft-deleted sessions unless `includeDeleted` option is set

### Session Types

The GymSession model supports the following session types:
- **yoga** - Yoga classes
- **pilates** - Pilates sessions
- **aerobics** - Aerobics workouts
- **zumba** - Zumba dance fitness
- **cross circuit** - Cross-training circuit workouts
- **kick-boxing** - Kickboxing classes

---

## GymRegistration Model

**Collection Name:** `gymregistrations`  
**File:** `src/models/GymRegistration.js`

### Schema Definition

```javascript
{
  gymSession: ObjectId (required, ref: 'GymSession'),
  user: ObjectId (required, ref: 'User'),
  registrationData: {
    firstName: String (required),
    lastName: String (required),
    email: String (required),
    universityId: String (required),
    role: String (enum, required)
  },
  status: String (enum, default: 'Registered'),
  registeredAt: Date (default: now),
  cancelledAt: Date (optional),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `gymSession` | ObjectId | ✅ | Gym session being registered for | References GymSession model, indexed |
| `user` | ObjectId | ✅ | User registering | References User model, indexed |
| `registrationData.firstName` | String | ✅ | User's first name | Stored for record-keeping |
| `registrationData.lastName` | String | ✅ | User's last name | Stored for record-keeping |
| `registrationData.email` | String | ✅ | User's email | Stored for record-keeping |
| `registrationData.universityId` | String | ✅ | User's university ID | Stored for record-keeping |
| `registrationData.role` | String | ✅ | User's role at registration | Enum: ['Student', 'Staff', 'TA', 'Professor'] |
| `status` | String | ✅ | Registration status | Enum: ['Registered', 'Cancelled'], Default: 'Registered' |
| `registeredAt` | Date | ✅ | Registration timestamp | Auto-set to current time |
| `cancelledAt` | Date | ❌ | Cancellation timestamp | Set when registration cancelled |

### Indexes

- `{gymSession: 1, user: 1}`: Compound unique index (ensures one registration per user per gym session)
- `gymSession`: Single field index for session lookups
- `user`: Single field index for user lookups
- `{gymSession: 1, status: 1}`: Compound index for filtering registrations by status

### Methods

**cancel()** - Cancels the registration
```javascript
registration.cancel(); // Sets status to 'Cancelled' and cancelledAt timestamp
```

### Relationships

- `gymSession` → References `GymSession` model
- `user` → References `User` model

### Notes

- Registration data is stored at registration time for historical record-keeping
- Users can only register once per gym session (enforced by unique compound index)
- Cancelled registrations remain in the database with status 'Cancelled'
- Only active (status = 'Registered') registrations count towards session capacity
- Time restrictions enforced in service layer (not database):
  - Can only register for sessions starting >1 hour from now
  - Can only cancel up to 1 hour before session starts

---

## LoyaltyProgramApplication Model

**Collection Name:** `loyaltyprogramapplications`  
**File:** `src/models/LoyaltyProgramApplication.js`

### Schema Definition

```javascript
{
  vendor: ObjectId (required, ref: 'User'),
  discountRate: Number (required),
  promoCode: String (required, unique, uppercase),
  termsAndConditions: String (required),
  
  // Soft delete
  deletedAt: Date (default: null),
  
  // Timestamps (auto-generated)
  createdAt: Date,
  updatedAt: Date
}
```

### Field Details

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| `vendor` | ObjectId | ✅ | Vendor participating in program | References User model (Vendor role) |
| `discountRate` | Number | ✅ | Discount percentage offered | Min: 0, Max: 100, must be > 0 |
| `promoCode` | String | ✅ | Unique promotional code | Unique, uppercase, 3-20 characters |
| `termsAndConditions` | String | ✅ | Terms and conditions text | 10-2000 characters |
| `deletedAt` | Date | ❌ | Soft delete timestamp | null if not deleted, used for cancellation |

### Indexes

- `{vendor: 1, deletedAt: 1}`: Compound index to ensure one active participation per vendor
- `promoCode`: Unique index (automatically created)

### Soft Delete

The LoyaltyProgramApplication model implements soft delete functionality for tracking participation history:

**Methods:**
- `softDelete()` - Cancels participation by setting `deletedAt` timestamp
- `restore()` - Restores cancelled participation by clearing `deletedAt`
- `isDeleted()` - Checks if participation is cancelled

**Middleware:**
- Pre-find hook automatically excludes cancelled participations unless `includeDeleted` option is set

### Validation

- **Discount Rate**: Must be between 0 and 100 (exclusive of 0, inclusive of 100)
- **Promo Code**: Must be 3-20 characters, automatically converted to uppercase, must be unique across all active participations
- **Terms and Conditions**: Must be between 10 and 2000 characters

### Participation Flow

1. **Application**: Vendor applies to participate in loyalty program
2. **Immediate Participation**: Vendor is immediately enrolled (no approval required)
3. **Active State**: Vendor's promo code becomes available for students/staff to use
4. **Cancellation**: Vendor can cancel participation at any time (soft delete)

### Relationships

- `vendor` → References `User` model (must be Vendor role)

### Notes

- Vendors can only have one active participation at a time
- Promo codes must be unique across all active participations
- Cancelled participations remain in database for historical tracking
- No admin approval workflow - vendors participate immediately upon application

---

## Usage Examples

### Creating Users

**Creating a Student User:**
```javascript
const student = new User({
  email: "john.doe@student.guc.edu.eg",
  password: hashedPassword,
  role: "Student",
  firstName: "John",
  lastName: "Doe",
  universityId: "12345",
  status: "Active"
});
```

**Creating a Vendor User:**
```javascript
const vendor = new User({
  email: "contact@company.com",
  password: hashedPassword, 
  role: "Vendor",
  CompanyName: "Tech Solutions Inc.",
  status: "Active"
});
```

**Creating an Admin User:**
```javascript
const admin = new User({
  email: "admin@guc.edu.eg",
  password: hashedPassword,
  role: "Admin",
  adminName: "System Administrator",
  status: "Active"
});
```

### Creating a Signup Request
```javascript
const request = new SignupRequest({
  email: "staff@guc.edu.eg",
  password: hashedPassword,
  firstName: "Jane",
  lastName: "Smith", 
  universityId: "67890",
  status: "Pending"
});
```

### Creating a Workshop Event
```javascript
const workshop = new Event({
  name: "React Workshop",
  type: "Workshop",
  description: "Learn React fundamentals",
  location: "Computer Lab A",
  startDate: new Date("2025-11-15T14:00:00Z"),
  endDate: new Date("2025-11-15T17:00:00Z"),
  professorName: "Dr. John Smith",
  agenda: "Introduction, Components, State, Hooks",
  faculty: "Computer Science",
  price: 50,
  capacity: 30,
  creator: professorId
});
```

### Registering for an Event
```javascript
const registration = new EventRegistration({
  event: eventId,
  user: userId,
  registrationData: {
    firstName: "John",
    lastName: "Doe",
    email: "john@student.guc.edu.eg",
    universityId: "12345",
    role: "Student"
  }
});
```

### Creating a Booth Application
```javascript
const boothApp = new BoothApplication({
  vendor: vendorId,
  eventId: bazaarEventId,
  boothSize: "3x3m",
  attendees: [
    { name: "John Vendor", email: "john@company.com" },
    { name: "Jane Assistant", email: "jane@company.com" }
  ]
});
```

### Creating a Court
```javascript
const court = new Court({
  name: "Basketball Court A",
  type: "Basketball",
  location: "Sports Complex Building, Ground Floor",
  capacity: 20,
  amenities: ["Night lighting", "Scoreboard", "Seating area", "Air conditioning"],
  status: "Active"
});
await court.save();
```

### Creating a Court Reservation
```javascript
const reservation = new CourtReservation({
  court: courtId,
  user: userId,
  date: new Date("2025-11-20"),
  startTime: "10:00",
  endTime: "11:30",
  status: "Confirmed"
});
await reservation.save();
```

### Checking Court Availability
```javascript
// Get all confirmed reservations for a court on a specific date
const date = new Date("2025-11-20");
date.setUTCHours(0, 0, 0, 0); // Normalize to midnight

const bookedReservations = await CourtReservation.find({
  court: courtId,
  date: date,
  status: 'Confirmed'
});

// Check which university slots are available
const UNIVERSITY_SLOTS = [
  { startTime: '08:15', endTime: '09:45' },
  { startTime: '10:00', endTime: '11:30' },
  { startTime: '11:45', endTime: '13:15' },
  { startTime: '13:45', endTime: '15:15' },
  { startTime: '15:45', endTime: '17:15' }
];

const bookedStartTimes = new Set(bookedReservations.map(r => r.startTime));
const availableSlots = UNIVERSITY_SLOTS.filter(slot => !bookedStartTimes.has(slot.startTime));
```

### Cancelling a Reservation
```javascript
const reservation = await CourtReservation.findById(reservationId);
await reservation.cancel(); // Sets status to 'Cancelled'
```

### Getting User's Reservations
```javascript
const userReservations = await CourtReservation.getUserReservations(userId, {
  status: 'Confirmed',
  fromDate: new Date('2025-11-01'),
  toDate: new Date('2025-11-30')
});
// Returns reservations with populated court details
```

### Creating a Gym Session
```javascript
const gymSession = new GymSession({
  date: new Date("2025-11-15T18:00:00Z"),
  durationMinutes: 60,
  type: "yoga",
  maxParticipants: 25
});
```

### Registering for a Gym Session
```javascript
const gymRegistration = new GymRegistration({
  gymSession: sessionId,
  user: userId,
  registrationData: {
    firstName: "John",
    lastName: "Doe",
    email: "john@student.guc.edu.eg",
    universityId: "12345",
    role: "Student"
  }
});
```

### Cancelling a Gym Registration
```javascript
const registration = await GymRegistration.findOne({
  gymSession: sessionId,
  user: userId,
  status: 'Registered'
});
await registration.cancel(); // Sets status to 'Cancelled' and cancelledAt timestamp
```

### Getting User's Gym Registrations
```javascript
const registrations = await GymRegistration.find({
  user: userId,
  status: 'Registered'
})
  .populate('gymSession', 'date durationMinutes type maxParticipants')
  .sort({ registeredAt: -1 })
  .limit(10);
```

### Checking Gym Session Capacity
```javascript
const session = await GymSession.findById(sessionId);
const activeRegistrations = await GymRegistration.countDocuments({
  gymSession: sessionId,
  status: 'Registered'
});

// Check if session is full
const isFull = session.maxParticipants > 0 && activeRegistrations >= session.maxParticipants;
// Note: maxParticipants = 0 means unlimited capacity
```

---

## Model Relationships Diagram

```
User ─┬─► Event (creator)
      ├─► SignupRequest (reviewedBy)
      ├─► Event (reviewedBy)
      ├─► EventRegistration (user)
      ├─► BoothApplication (vendor)
      ├─► Notification (recipient, relatedUser)
      ├─► CourtReservation (user)
      ├─► GymRegistration (user)
      └─► LoyaltyProgramApplication (vendor)

Event ─┬─► EventRegistration (event)
       ├─► BoothApplication (event/eventId)
       └─► Notification (relatedEvent)

SignupRequest ─► User (reviewedBy)

Notification ─┬─► User (recipient)
              ├─► Event (relatedEvent, optional)
              └─► User (relatedUser, optional)

Court ─► CourtReservation (court)

CourtReservation ─┬─► Court (court)
                  └─► User (user)

GymSession ─► GymRegistration (gymSession)

GymRegistration ─┬─► GymSession (gymSession)
                 └─► User (user)

LoyaltyProgramApplication ─► User (vendor)
```

### Relational Design Benefits

**Court & CourtReservation Separation:**
- **Scalability**: Separate Reservation collection handles millions of bookings without affecting Court documents
- **Performance**: Optimized indexes on Reservation model for fast availability queries
- **Flexibility**: Easier to implement features like booking history, cancellations, and reporting
- **Data Integrity**: Unique indexes prevent double-booking at database level

---

## Notes

- All passwords should be hashed using bcrypt before storing
- Email addresses are automatically converted to lowercase
- Timestamps are automatically managed by Mongoose
- Role-specific fields are conditionally required based on the signup flow
- SignupRequest is used for Staff, TA, and Professor roles that require admin approval
- User, SignupRequest, Court, and GymSession models implement soft delete with automatic filtering
- EventRegistration uses compound unique index to prevent duplicate registrations
- BoothApplication supports both bazaar-specific and platform booth applications
- **Court Model**: Stores only static facility information; reservations moved to separate collection
- **CourtReservation Model**: Uses relational design for scalability, supports only university time slots
- **University Schedule**: All reservations follow fixed 90-minute slots with operational gaps
- **Race Condition Protection**: Unique indexes prevent double-booking at database level
- **Date Normalization**: CourtReservation dates are automatically normalized to UTC midnight
- GymSession date field combines both date and time information
- **GymRegistration Model**: Separate collection for gym session registrations (similar to EventRegistration pattern)
- **Capacity Management**: GymSession maxParticipants of 0 means unlimited capacity; otherwise enforced via registration count
- **Time Restrictions**: Registration and cancellation time limits (1 hour before session) enforced in service layer
- **Email Notifications**: When gym sessions are updated or cancelled, registered users receive email notifications with details