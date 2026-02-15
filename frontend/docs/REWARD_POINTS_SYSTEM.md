# Reward Points System - Frontend Documentation

## Overview

The Reward Points System allows Students, TAs, and Professors to earn points when they make purchases or bookings for events, workshops, gym sessions, or court reservations. These points can be redeemed for wallet credits, discounts, and special rewards.

## Features

### 🎯 Core Features

1. **Automatic Points Earning**
   - Users earn 10 points for every 100 EGP spent
   - Points are automatically credited after successful payment
   - Applies to: Events, Workshops, Gym Sessions, Court Bookings

2. **Tier System**
   - Bronze Tier (0-999 points)
   - Silver Tier (1000-2499 points)
   - Gold Tier (2500-4999 points)
   - Platinum Tier (5000+ points)

3. **Points Redemption**
   - Wallet Credit: Convert points to EGP credit
   - Discount Coupons: Get percentage-off vouchers
   - Special Rewards: Free event registrations and exclusive perks

4. **Transaction History**
   - View all points earned and redeemed
   - Filter by transaction type
   - Track progress over time

## File Structure

```
frontend/src/
├── services/
│   └── rewardPointsService.js          # API calls for reward points
├── components/
│   └── RewardPoints/
│       ├── PointsBalance.jsx           # Display points balance and tier
│       ├── PointsHistory.jsx           # Transaction history list
│       ├── PointsRedemption.jsx        # Redemption options UI
│       └── PointsEarnedNotification.jsx # Success notification
├── pages/
│   └── RewardPoints/
│       └── RewardPoints.jsx            # Main reward points page
└── App.jsx                             # Route configuration
```

## Components

### 1. PointsBalance.jsx

Displays the user's current reward points balance, tier status, and progress to next tier.

**Props:**
- `points` (number): Current points balance
- `tier` (string): Current tier (Bronze, Silver, Gold, Platinum)
- `nextTier` (string): Next tier name
- `pointsToNextTier` (number): Points needed to reach next tier
- `className` (string): Additional CSS classes

**Usage:**
```jsx
import PointsBalance from '../../components/RewardPoints/PointsBalance';

<PointsBalance
  points={1250}
  tier="Silver"
  nextTier="Gold"
  pointsToNextTier={2500}
/>
```

### 2. PointsHistory.jsx

Shows a list of all reward points transactions (earned and redeemed).

**Props:**
- `transactions` (array): List of transaction objects
- `loading` (boolean): Loading state

**Transaction Object Structure:**
```javascript
{
  _id: "transaction_id",
  points: 50,                    // Positive for earned, negative for redeemed
  type: "earn" | "redeem",
  category: "event" | "gym" | "court" | "workshop",
  description: "Event Registration",
  eventName: "Tech Conference 2025",
  createdAt: "2025-12-10T10:00:00Z"
}
```

**Usage:**
```jsx
import PointsHistory from '../../components/RewardPoints/PointsHistory';

<PointsHistory transactions={transactions} loading={false} />
```

### 3. PointsRedemption.jsx

Provides redemption options for users to spend their points.

**Props:**
- `currentPoints` (number): User's current points balance
- `onRedeem` (function): Callback when redemption is initiated
- `loading` (boolean): Loading state

**Redemption Options:**
- 100 points → 10 EGP wallet credit
- 500 points → 60 EGP wallet credit (20% bonus)
- 200 points → 15% discount coupon
- 1000 points → Free event registration (up to 150 EGP)

**Usage:**
```jsx
import PointsRedemption from '../../components/RewardPoints/PointsRedemption';

<PointsRedemption
  currentPoints={1500}
  onRedeem={(points, type) => handleRedeem(points, type)}
  loading={false}
/>
```

### 4. PointsEarnedNotification.jsx

Displays a celebration notification when users earn points.

**Props:**
- `points` (number): Points earned
- `show` (boolean): Whether to show notification
- `onClose` (function): Callback when notification closes
- `duration` (number): Auto-close duration in ms (default: 5000)

**Usage:**
```jsx
import PointsEarnedNotification from '../../components/RewardPoints/PointsEarnedNotification';

<PointsEarnedNotification
  points={50}
  show={showNotification}
  onClose={() => setShowNotification(false)}
  duration={5000}
/>
```

## Services

### rewardPointsService.js

API service for reward points operations.

**Methods:**

#### getRewardPointsBalance()
Fetches the current user's reward points balance and tier information.

```javascript
const response = await getRewardPointsBalance();
// Returns: { success, points, tier, nextTier, pointsToNextTier, message }
```

#### getRewardPointsHistory({ page, limit, type })
Retrieves the user's points transaction history with pagination.

```javascript
const response = await getRewardPointsHistory({ 
  page: 1, 
  limit: 10, 
  type: 'earn' // or 'redeem' or '' for all
});
// Returns: { success, transactions, pagination, message }
```

#### getRewardPointsStats()
Gets statistics about the user's points activity.

```javascript
const response = await getRewardPointsStats();
// Returns: { success, stats: { totalEarned, totalRedeemed, thisMonth }, message }
```

#### redeemPoints(points, redeemFor)
Redeems reward points for a specific reward.

```javascript
const response = await redeemPoints(100, 'wallet_credit');
// Returns: { success, data, message }
```

**Redemption Types:**
- `wallet_credit`: Convert to wallet balance
- `discount_coupon`: Get discount voucher
- `special_reward`: Special rewards/free events

## Integration with Navbar

The Navbar displays reward points alongside wallet balance for eligible users (Student, Staff, TA, Professor).

**Location:** `frontend/src/components/landing/Navbar.jsx`

**Features:**
- Shows current points balance in profile dropdown
- Link to reward points page
- Auto-refreshes when dropdown opens

## Page: RewardPoints

**Route:** `/reward-points`  
**Access:** Students, Staff, TAs, Professors  
**Location:** `frontend/src/pages/RewardPoints/RewardPoints.jsx`

### Features:

1. **Overview Tab**
   - How the reward system works
   - Earning rate information
   - Current tier and progress

2. **History Tab**
   - Complete transaction history
   - Pagination support
   - Transaction details

3. **Redeem Tab**
   - Available redemption options
   - Point requirements
   - Instant redemption

### State Management:

```javascript
const [pointsData, setPointsData] = useState({
  points: 0,
  tier: 'Bronze',
  nextTier: null,
  pointsToNextTier: 0
});

const [transactions, setTransactions] = useState([]);
const [stats, setStats] = useState({
  totalEarned: 0,
  totalRedeemed: 0,
  thisMonth: 0
});
```

## Backend Integration Requirements

The frontend expects the following API endpoints:

### 1. GET `/api/reward-points/balance`
Returns user's current points and tier info.

**Response:**
```json
{
  "points": 1250,
  "tier": "Silver",
  "nextTier": "Gold",
  "pointsToNextTier": 2500
}
```

### 2. GET `/api/reward-points/history`
Returns transaction history with pagination.

**Query Params:**
- `page` (number): Page number
- `limit` (number): Items per page
- `type` (string): Filter by 'earn' or 'redeem'

**Response:**
```json
{
  "transactions": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

### 3. GET `/api/reward-points/stats`
Returns user statistics.

**Response:**
```json
{
  "stats": {
    "totalEarned": 2500,
    "totalRedeemed": 500,
    "thisMonth": 150
  }
}
```

### 4. POST `/api/reward-points/redeem`
Redeems points for rewards.

**Request Body:**
```json
{
  "points": 100,
  "redeemFor": "wallet_credit"
}
```

**Response:**
```json
{
  "message": "Points redeemed successfully",
  "data": {
    "walletCreditAdded": 10,
    "remainingPoints": 1150
  }
}
```

## Styling

The reward points system uses the existing theme system and design tokens:

- **Colors:** Uses CSS variables (`--bg`, `--text`, `--primary`, etc.)
- **Components:** GlassCard, Button components from UI library
- **Animations:** Framer Motion for smooth transitions
- **Icons:** React Icons (FaStar, FaTrophy, FaAward, etc.)

## User Flow

1. User makes a purchase (event, workshop, gym, court)
2. Backend calculates points (10 pts per 100 EGP)
3. Points are credited to user's account
4. (Optional) Frontend shows PointsEarnedNotification
5. User can view balance in Navbar dropdown
6. User navigates to /reward-points to see details
7. User can redeem points for rewards
8. Transaction history is updated

## Testing Checklist

- [ ] Points balance displays correctly in Navbar
- [ ] RewardPoints page loads without errors
- [ ] All three tabs (Overview, History, Redeem) work
- [ ] Transaction history shows proper icons and formatting
- [ ] Redemption options are clickable and validate points
- [ ] Tier progress bar animates correctly
- [ ] Pagination works for transaction history
- [ ] Error states display properly when API fails
- [ ] Loading states show during data fetch
- [ ] Navigation between tabs is smooth

## Future Enhancements

1. **Push Notifications:** Real-time notifications when points are earned
2. **Leaderboard:** Compare points with other users
3. **Badges:** Achievement badges for milestones
4. **Referral Bonuses:** Earn points for referring friends
5. **Seasonal Promotions:** Double points during special events
6. **Points Expiry:** Add expiration dates to encourage redemption
7. **Gift Points:** Transfer points to other users

## Notes

- The system is only available for Student, Staff, TA, and Professor roles
- Vendors, Admins, and Event Office staff do not have access
- Points are earned automatically after successful payment completion
- Backend must implement the points calculation and crediting logic
- Frontend is ready and waiting for backend API implementation

---

**Created:** December 10, 2025  
**Last Updated:** December 10, 2025  
**Version:** 1.0.0
