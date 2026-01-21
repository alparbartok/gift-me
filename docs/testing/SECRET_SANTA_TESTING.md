# Secret Santa / Gift Exchange Testing Guide

This document provides comprehensive test cases for the Gift Exchange feature (2.4), commonly used for Secret Santa and other gift-giving events.

## Overview

Gift exchanges allow groups to coordinate gift-giving events. Key features:
- Create exchanges within groups
- Participants sign up
- Random name drawing (assignments)
- Reveal who you're giving to
- Link wishlists to help gift-givers

## Feature Components

| Component | Location | Purpose |
|-----------|----------|---------|
| GiftExchange Entity | `src/domain/entities/GiftExchange.ts` | Entity & assignment logic |
| GiftExchange Converter | `src/data/datasources/firebase/converters/index.ts` | Firestore serialization |
| GiftExchangeRepository | `src/data/repositories/GiftExchangeRepository.ts` | CRUD operations |
| useGiftExchange hooks | `src/presentation/hooks/useGiftExchange.ts` | React Query hooks |
| Exchange List Screen | `app/(main)/(groups)/[groupId]/exchanges/index.tsx` | List all exchanges |
| Create Exchange Screen | `app/(main)/(groups)/[groupId]/exchanges/create.tsx` | Create form |
| Exchange Detail Screen | `app/(main)/(groups)/[groupId]/exchanges/[exchangeId].tsx` | Status-based UI |
| Group Detail Screen | `app/(main)/(groups)/[groupId]/index.tsx` | Exchanges section |
| Firestore Rules | `firestore.rules` | Security rules |

---

## Exchange Status Flow

```
draft → signup → assigned → revealed → completed
```

| Status | Description | Who Can See | Available Actions |
|--------|-------------|-------------|-------------------|
| draft | Just created | Admins | Open signup |
| signup | Open for joining | All members | Join, leave, link wishlist |
| assigned | Names drawn | Admins | Reveal to participants |
| revealed | Assignments visible | Participants | View giftee, mark complete |
| completed | Exchange finished | All | Archive view |

---

## Test Cases

### 1. Exchange Creation

#### 1.1 Create Basic Exchange
**Precondition:** User is group admin/owner

**Steps:**
1. Navigate to group detail
2. Tap "View All" on Gift Exchanges section
3. Tap "+" or "Create Exchange"
4. Enter name: "Christmas 2024 Secret Santa"
5. Select event date
6. Tap "Create Exchange"

**Expected:**
- Exchange created with "draft" status
- Creator automatically added as participant
- Redirects to exchange list
- New exchange appears in list

#### 1.2 Create Exchange with All Options
**Steps:**
1. Start creating exchange
2. Fill all fields:
   - Name
   - Description
   - Event date
   - Signup deadline
   - Budget (min and max)
3. Create

**Expected:**
- All fields saved correctly
- Budget displays on detail screen
- Deadline shows countdown

#### 1.3 Create Exchange - Validation
**Steps:**
1. Try to create exchange with empty name
2. Try to create with past date

**Expected:**
- Name is required - shows error
- Past dates should be disallowed by date picker

#### 1.4 Non-Admin Cannot Create
**Precondition:** User is regular group member (not admin/owner)

**Steps:**
1. Navigate to group's exchange list
2. Look for create button

**Expected:**
- Create button not visible
- Cannot access create screen directly

---

### 2. Exchange Signup Flow

#### 2.1 Open Signup
**Precondition:** Exchange in "draft" status, user is admin

**Steps:**
1. Open exchange detail
2. Tap "Open Signups"
3. Confirm action

**Expected:**
- Status changes to "signup"
- Status badge updates
- Join button becomes available to members

#### 2.2 Join Exchange
**Precondition:** Exchange in "signup" status

**Steps:**
1. Open exchange detail as group member
2. Tap "Join Exchange"

**Expected:**
- User added to participants list
- Avatar appears in participant row
- "Join" button changes to "Leave" option

#### 2.3 Leave Exchange
**Precondition:** User is participant, status is "signup"

**Steps:**
1. Open exchange detail
2. Tap "Leave Exchange"
3. Confirm

**Expected:**
- User removed from participants
- Can rejoin if still in signup period
- Participant count decreases

#### 2.4 Link Wishlist
**Precondition:** User is participant, has at least one wishlist

**Steps:**
1. Open exchange detail
2. Tap "Link My Wishlist"
3. Select wishlist from list

**Expected:**
- Wishlist linked to user's participant entry
- Giftee can view wishlist after reveal
- Button changes to "Change Linked Wishlist"

#### 2.5 Signup Deadline Passed
**Precondition:** Signup deadline in the past

**Steps:**
1. Set deadline to past
2. Try to join as new participant

**Expected:**
- Join button disabled
- "Signup Closed" message
- Existing participants unaffected

---

### 3. Drawing Names (Assignments)

#### 3.1 Generate Assignments
**Precondition:**
- Exchange in "signup" status
- At least 2 participants
- User is admin

**Steps:**
1. Open exchange detail
2. Tap "Draw Names"
3. Confirm action

**Expected:**
- Assignments generated randomly
- Status changes to "assigned"
- Each participant assigned to exactly one other
- No one assigned to themselves

#### 3.2 Not Enough Participants
**Precondition:** Only 1 participant

**Steps:**
1. Try to draw names

**Expected:**
- Error: "Need at least 2 participants"
- Assignments not generated
- Status unchanged

#### 3.3 Assignment Algorithm
**Verify Fisher-Yates circular assignment:**
```
With participants [A, B, C, D]:
After shuffle, e.g., [B, D, A, C]:
- B gives to D
- D gives to A
- A gives to C
- C gives to B (circular)
```

**Expected:**
- Everyone gives to exactly one person
- Everyone receives from exactly one person
- No self-assignments

#### 3.4 Assignments Are Random
**Steps:**
1. Create test exchange with same 4 participants
2. Generate assignments
3. Delete and recreate
4. Generate again

**Expected:**
- Different assignments each time (statistically)
- Random shuffle working

---

### 4. Revealing Assignments

#### 4.1 Reveal to Participants
**Precondition:** Status is "assigned", user is admin

**Steps:**
1. Open exchange detail
2. Tap "Reveal Assignments"
3. Confirm

**Expected:**
- Status changes to "revealed"
- Participants can now see their assignment
- Assignment card appears showing giftee

#### 4.2 View My Assignment
**Precondition:** Status is "revealed", user is participant

**Steps:**
1. Open exchange detail
2. View assignment card

**Expected:**
- Shows "You're giving a gift to"
- Giftee's name and photo
- Budget range (if set)
- "View Their Wishlist" button (if wishlist linked)

#### 4.3 View Giftee's Wishlist
**Precondition:** Giftee has linked wishlist

**Steps:**
1. View assignment
2. Tap "View Their Wishlist"

**Expected:**
- Opens giftee's linked wishlist
- Can see items to buy

---

### 5. Completing Exchange

#### 5.1 Mark Exchange Complete
**Precondition:** Status is "revealed", user is admin

**Steps:**
1. Open exchange detail
2. Tap "Mark as Complete"
3. Confirm

**Expected:**
- Status changes to "completed"
- Celebration message shown
- Exchange moves to archive view

#### 5.2 Completed Exchange View
**Steps:**
1. View completed exchange

**Expected:**
- Shows completion celebration
- Assignment still visible (if was participant)
- No action buttons available

---

### 6. Permission Tests

#### 6.1 Only Admins Can Create
**Steps:**
1. As regular member, try to access create screen

**Expected:**
- No create button visible
- Cannot create via URL manipulation

#### 6.2 Only Admins Can Open Signup
**Steps:**
1. As participant (non-admin), view draft exchange

**Expected:**
- "Open Signup" button not visible

#### 6.3 Only Admins Can Draw Names
**Steps:**
1. As participant, view signup exchange

**Expected:**
- "Draw Names" button not visible to non-admins

#### 6.4 Only Admins Can Reveal
**Steps:**
1. As participant, view assigned exchange

**Expected:**
- "Reveal Assignments" not visible

#### 6.5 Group Members Can View
**Steps:**
1. As any group member, view exchange

**Expected:**
- Can see exchange details
- Can see participant list
- Cannot see other people's assignments

#### 6.6 Non-Members Cannot View
**Steps:**
1. As non-group-member, try to access exchange

**Expected:**
- Access denied
- Firestore rules block read

---

### 7. Group Detail Integration

#### 7.1 Exchanges Section Shows
**Steps:**
1. Navigate to group detail

**Expected:**
- "Gift Exchanges" section visible
- Shows up to 3 active exchanges
- "View All" button present

#### 7.2 Empty State
**Steps:**
1. View group with no exchanges

**Expected:**
- Empty state with "Create your first gift exchange" (admin)
- Or "No active exchanges" (member)

#### 7.3 Navigate to Exchange
**Steps:**
1. Tap on exchange card in group detail

**Expected:**
- Opens exchange detail screen
- Back button returns to group

---

### 8. Real-Time Updates

#### 8.1 Participant Joins
**Steps:**
1. Open exchange detail
2. Have another user join
3. Observe participant list

**Expected:**
- New participant appears immediately
- Count updates in real-time

#### 8.2 Status Changes
**Steps:**
1. As participant, view signup exchange
2. Admin draws names

**Expected:**
- Status updates automatically
- UI reflects new status

---

### 9. Edge Cases

#### 9.1 Delete Exchange (Admin)
**Steps:**
1. Open draft exchange as admin
2. Tap delete icon
3. Confirm

**Expected:**
- Exchange deleted
- Returns to exchange list
- Exchange no longer appears

#### 9.2 Large Participant Count
**Steps:**
1. Create exchange
2. Have 20+ participants join
3. Generate assignments

**Expected:**
- Assignments work correctly
- UI handles many participants
- Scroll if needed

#### 9.3 Long Exchange Name
**Steps:**
1. Create exchange with 100+ character name

**Expected:**
- Name truncates in list
- Full name visible in detail
- No UI breaking

#### 9.4 No Description
**Steps:**
1. Create exchange without description

**Expected:**
- Description section hidden or shows placeholder
- No empty space

---

### 10. Budget Display

#### 10.1 Budget Range Shows
**Steps:**
1. Create exchange with budget ($20 - $50)
2. View in detail

**Expected:**
- Budget shows in exchange info
- Budget shows on assignment card

#### 10.2 Partial Budget (Only Min)
**Steps:**
1. Create with only minimum ($20, no max)

**Expected:**
- Shows "$20 - Any"

#### 10.3 Partial Budget (Only Max)
**Steps:**
1. Create with only maximum (no min, $50)

**Expected:**
- Shows "Any - $50"

---

### 11. Firestore Security Rules

#### 11.1 Group Members Only
**Test Firestore rules:**
```javascript
// Should succeed - group member
await db.collection('groups').doc(groupId)
  .collection('exchanges').get();

// Should fail - non-member
// (test with different auth)
```

#### 11.2 Create Requires Admin
**Test:**
```javascript
// Should succeed - admin
await db.collection('groups').doc(groupId)
  .collection('exchanges').add({
    createdBy: adminUid,
    ...
  });

// Should fail - regular member
```

#### 11.3 Participants Can Update Own Entry
**Test:**
```javascript
// Should succeed - updating own participant entry
await db.collection('groups').doc(groupId)
  .collection('exchanges').doc(exchangeId)
  .update({
    [`participants.${myUid}.wishlistId`]: 'wishlist123'
  });
```

---

## Regression Checklist

After any changes to exchange code, verify:

- [ ] Create exchange works
- [ ] Open signup changes status
- [ ] Join/leave works
- [ ] Link wishlist saves
- [ ] Draw names generates valid assignments
- [ ] No self-assignments ever
- [ ] Reveal shows assignments
- [ ] Complete marks finished
- [ ] Admin-only actions enforced
- [ ] Real-time updates function
- [ ] Group detail section shows exchanges
- [ ] Dark mode appearance
- [ ] Security rules enforced

---

## Data Structures

### Exchange Document
```javascript
// groups/{groupId}/exchanges/{exchangeId}
{
  id: "exchange123",
  groupId: "group456",
  name: "Christmas 2024 Secret Santa",
  description: "Our annual gift exchange!",
  eventDate: Timestamp,
  budget: {
    min: 20,
    max: 50,
    currency: "USD"
  },
  status: "revealed", // draft|signup|assigned|revealed|completed
  participants: {
    "user1": {
      userId: "user1",
      displayName: "Alice",
      photoURL: "https://...",
      joinedAt: Timestamp,
      wishlistId: "wishlist789"
    },
    "user2": { ... }
  },
  assignments: {
    "user1": "user2", // user1 gives to user2
    "user2": "user3",
    "user3": "user1"
  },
  signupDeadline: Timestamp | null,
  createdBy: "adminUser",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

---

## Known Limitations

1. **No exclusions**: Cannot specify "don't match these two people"
2. **No couples mode**: Cannot ensure couples don't get each other
3. **No reshuffling**: Once drawn, cannot regenerate (must delete & recreate)
4. **No notifications**: No push notification when assigned (manual check)
5. **Single round**: Each exchange is one-time, not annual recurring

---

## Troubleshooting

| Issue | Possible Cause | Solution |
|-------|---------------|----------|
| Can't create | Not admin | Check group role |
| Can't join | Deadline passed | Check deadline date |
| No assignments | < 2 participants | Add more people |
| Can't see assignment | Status not revealed | Admin must reveal |
| Wrong wishlist | Linked wrong one | Tap "Change Wishlist" |
| Exchange missing | Deleted or wrong group | Check group exchanges |
