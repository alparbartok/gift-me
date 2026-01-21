# Item Reservation Feature - Testing Guide

## Feature Overview

The Item Reservation feature allows friends to "claim" wishlist items they intend to purchase, preventing duplicate gifts while keeping the surprise from the wishlist owner.

### Key Behaviors
- Friends can reserve items on each other's wishlists
- **Wishlist owners CANNOT see who reserved their items** (enforced server-side)
- Reservations are visible to all friends viewing the wishlist (except the owner)
- Reserved items show different states: Available, Reserved by me, Reserved by someone else, Purchased

---

## Prerequisites

### Test Accounts Needed
You need **at least 2 test accounts** that are connected as friends:

| Account | Role | Purpose |
|---------|------|---------|
| User A | Wishlist Owner | Has items on their wishlist |
| User B | Friend | Views and reserves items |
| User C (optional) | Another Friend | Tests multi-user reservation visibility |

### Setup Steps
1. Create or use 2+ test accounts
2. Connect them as friends (via share code or QR)
3. User A: Add 3-5 items to their wishlist
4. Verify the connection is accepted on both sides

---

## Test Scenarios

### Scenario 1: View Friend's Wishlist

**Steps:**
1. Log in as **User B**
2. Go to **Connections** tab
3. Tap on **User A**

**Expected Result:**
- See User A's profile name and avatar in header
- See list of User A's wishlist items
- Each item shows a purple **"Reserve"** button
- Item count displayed correctly

---

### Scenario 2: Reserve an Item

**Steps:**
1. Log in as **User B**
2. Navigate to User A's wishlist
3. Tap **"Reserve"** on any item

**Expected Result:**
- Button briefly shows loading spinner
- Button changes to green **"You're getting this"** badge
- Other items still show "Reserve" button

---

### Scenario 3: View Reserved Item Options

**Steps:**
1. As **User B**, after reserving an item
2. Tap on the green **"You're getting this"** badge

**Expected Result:**
- Alert dialog appears with options:
  - "Mark as Purchased"
  - "Release Reservation"
  - "Cancel"

---

### Scenario 4: Release a Reservation

**Steps:**
1. As **User B**, tap on a reserved item's badge
2. Select **"Release Reservation"**
3. Confirm in the second dialog

**Expected Result:**
- Confirmation dialog: "Are you sure you want to release this item?"
- After confirming, badge changes back to purple "Reserve" button
- Item is available for anyone to reserve again

---

### Scenario 5: Mark Item as Purchased

**Steps:**
1. As **User B**, tap on a reserved item's badge
2. Select **"Mark as Purchased"**

**Expected Result:**
- Badge changes to green **"Purchased"** with checkmark icon
- Item can no longer be modified (no tap action)
- Other friends see "Purchased" status

---

### Scenario 6: Owner Cannot See Reservations (CRITICAL)

**Steps:**
1. As **User B**, reserve 1-2 items on User A's wishlist
2. Log out and log in as **User A**
3. View your own wishlist (Home tab)

**Expected Result:**
- Items appear normally with no reservation indicators
- No "Reserved" badges visible
- No indication of who is buying what
- This is the core privacy feature!

---

### Scenario 7: Multiple Friends See Same Reservations

**Steps:**
1. As **User B**, reserve an item on User A's wishlist
2. Log in as **User C** (another friend of User A)
3. View User A's wishlist

**Expected Result:**
- User C sees the item with gray **"Reserved"** badge
- User C cannot reserve the same item
- User C can reserve other available items

---

### Scenario 8: Real-time Updates

**Steps:**
1. Open User A's wishlist on **User B's device**
2. On a **second device**, log in as User C
3. As User C, reserve an item
4. Watch User B's screen

**Expected Result:**
- User B's screen updates automatically (within seconds)
- The reserved item changes from "Reserve" to "Reserved"
- No manual refresh needed

---

### Scenario 9: Empty Wishlist

**Steps:**
1. Create a new test user with no wishlist items
2. Connect with User B
3. As User B, view the new user's wishlist

**Expected Result:**
- Empty state displayed with gift icon
- Message: "[Name] hasn't added any items to their wishlist yet."

---

### Scenario 10: User Not Found

**Steps:**
1. Manually navigate to `/connections/invalid-user-id`

**Expected Result:**
- "User not found" message displayed
- "Go Back" button available

---

## Edge Cases

### E1: Network Error During Reserve
- Disconnect network, tap Reserve
- Expected: Error alert "Failed to reserve item. Please try again."

### E2: Item Deleted After Reservation
- User A deletes an item that User B reserved
- Expected: Reservation becomes orphaned, item no longer appears in list

### E3: Concurrent Reservation Attempt
- User B and User C tap Reserve on same item simultaneously
- Expected: First one wins, second sees "Reserved" after refresh

### E4: User Unfriends After Reservation
- User A removes User B as friend
- Expected: User B can no longer access User A's wishlist (security rules block)

---

## Security Verification Checklist

| Check | How to Verify | Pass/Fail |
|-------|---------------|-----------|
| Owner cannot read reservations | Log in as owner, check own wishlist | |
| Only friends can reserve | Try reserving without being connected | |
| Only reserver can release | Try releasing someone else's reservation | |
| Only reserver can mark purchased | Try marking someone else's as purchased | |
| Reservations require authentication | Try API call without auth token | |

---

## Database Verification (Optional)

To verify data in Firebase Console:

1. Go to **Firestore Database**
2. Navigate to `reservations` collection
3. Check reservation documents have:
   - `wishlistOwnerId`: User A's UID
   - `itemId`: Valid item ID
   - `reservedBy`: User B's UID
   - `reservedByName`: User B's display name
   - `status`: "reserved" | "purchased" | "cancelled"
   - `reservedAt`: Timestamp

---

## Files Involved

| File | Purpose |
|------|---------|
| `app/(main)/(connections)/[userId].tsx` | Friend wishlist screen UI |
| `src/presentation/hooks/useReservations.ts` | Reservation hooks |
| `src/data/repositories/ReservationRepository.ts` | Firestore operations |
| `src/domain/entities/Reservation.ts` | Reservation entity |
| `firestore.rules` (lines 72-105) | Security rules |

---

## Known Limitations

1. No notification when someone reserves your item (owner privacy)
2. No "undo" after marking as purchased
3. Reservations don't expire automatically
4. No partial/group reservations (full item only)

---

*Last updated: January 2025*
