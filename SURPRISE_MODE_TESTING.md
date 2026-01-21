# Surprise Mode - Testing Documentation

> Testing guide for the Surprise Mode feature (Feature 1.3 from Roadmap)

---

## Feature Overview

**Purpose:** Allow wishlist owners to control whether gift coordination details (reservations, contributions, viewers) are hidden from them until they receive the gift.

**Default Behavior:** Surprise Mode is ON by default for all wishlists, preserving the gift-giving surprise.

---

## Files Involved

| File | Purpose |
|------|---------|
| `src/domain/entities/Wishlist.ts` | Added `surpriseMode: boolean` field |
| `src/data/datasources/firebase/converters/index.ts` | Handles surpriseMode in wishlist converter |
| `src/data/repositories/WishlistRepository.ts` | `updateSurpriseMode()` method |
| `src/presentation/components/WishlistSettingsSheet.tsx` | UI for toggling surprise mode |
| `app/(main)/(home)/index.tsx` | Settings gear icon in header |
| `firestore.rules` | Security rules for owner read permissions |

---

## Test Scenarios

### 1. Wishlist Creation

#### Test 1.1: New Wishlist Default
**Steps:**
1. Create a new account or delete existing wishlists
2. Create a new wishlist
3. Verify the wishlist is created

**Expected:**
- `surpriseMode` should be `true` by default
- No reservations/contributions should be visible to owner

#### Test 1.2: Existing Wishlist Migration
**Steps:**
1. Check wishlists created before surprise mode feature
2. Access the wishlist settings

**Expected:**
- Existing wishlists without `surpriseMode` field should default to `true`
- Converter handles missing field gracefully

---

### 2. Settings Sheet UI

#### Test 2.1: Opening Settings Sheet
**Steps:**
1. Navigate to home screen (wishlist view)
2. Tap the gear icon in the header

**Expected:**
- Bottom sheet slides up smoothly
- Shows wishlist name as title
- Shows Surprise Mode toggle with current state
- Shows explanation text about what surprise mode does

#### Test 2.2: Toggle Surprise Mode OFF
**Steps:**
1. Open settings sheet
2. Toggle surprise mode to OFF
3. Observe the confirmation

**Expected:**
- Toggle animates to OFF position
- Haptic feedback on toggle
- Text updates to show "OFF" state
- Success toast/feedback shown
- Firestore document updates with `surpriseMode: false`

#### Test 2.3: Toggle Surprise Mode ON
**Steps:**
1. With surprise mode OFF, open settings sheet
2. Toggle surprise mode to ON

**Expected:**
- Toggle animates to ON position
- Haptic feedback on toggle
- Firestore document updates with `surpriseMode: true`

#### Test 2.4: Close Settings Sheet
**Steps:**
1. Open settings sheet
2. Tap the X button or drag down

**Expected:**
- Sheet closes with animation
- No changes saved if toggle wasn't changed

---

### 3. Visibility Control

#### Test 3.1: Owner View with Surprise Mode ON
**Preconditions:**
- Another user has reserved an item on owner's wishlist
- Surprise mode is ON

**Steps:**
1. As owner, view your own wishlist
2. View item details

**Expected:**
- No "Reserved by" badge visible
- No reservation status shown
- Item appears unclaimed
- "I Received This!" button may be hidden or shown based on item status

#### Test 3.2: Owner View with Surprise Mode OFF
**Preconditions:**
- Another user has reserved an item on owner's wishlist
- Surprise mode is OFF

**Steps:**
1. As owner, view your own wishlist
2. View item details

**Expected:**
- "Reserved by [Name]" badge visible
- Reservation status shown
- Owner can see who claimed items

#### Test 3.3: Friend View (Unchanged)
**Steps:**
1. As a friend, view someone else's wishlist
2. View items with/without reservations

**Expected:**
- Friends always see reservation status
- Surprise mode setting does not affect friend view
- Friends can reserve/unreserve items normally

---

### 4. Security Rules

#### Test 4.1: Firestore Read Protection (Surprise Mode ON)
**Steps:**
1. Set surprise mode ON
2. Attempt to query reservations as wishlist owner

**Expected:**
- Security rules should allow read (for reveal feature)
- App logic handles hiding based on surpriseMode setting
- No permission denied errors

#### Test 4.2: Firestore Read Permission (Surprise Mode OFF)
**Steps:**
1. Set surprise mode OFF
2. Query reservations as wishlist owner

**Expected:**
- Read succeeds
- Owner can see all reservation data

#### Test 4.3: Friend Read Permissions
**Steps:**
1. As connected friend, query reservations for owner's wishlist

**Expected:**
- Read succeeds regardless of surprise mode setting
- All reservation data visible to friends

---

### 5. Edge Cases

#### Test 5.1: Multiple Wishlists
**Steps:**
1. Create multiple wishlists
2. Set different surprise mode settings on each
3. Switch between wishlists

**Expected:**
- Each wishlist maintains its own surpriseMode setting
- Settings sheet shows correct state for current wishlist

#### Test 5.2: Network Error During Toggle
**Steps:**
1. Enable airplane mode
2. Try to toggle surprise mode
3. Disable airplane mode

**Expected:**
- Error toast shown
- Toggle reverts to previous state
- No data corruption
- Retry possible after network restored

#### Test 5.3: Concurrent Updates
**Steps:**
1. Open settings sheet on two devices
2. Toggle on device A
3. Toggle on device B

**Expected:**
- Last write wins
- Both devices eventually show consistent state
- Real-time listener updates UI

---

## Firestore Data Structure

```javascript
// wishlists/{wishlistId}
{
  id: "abc123",
  userId: "user123",
  name: "Birthday Wishlist",
  surpriseMode: true,  // NEW FIELD
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

---

## Security Rules Relevant Sections

```javascript
// Wishlist owner can read/write their own wishlists
match /wishlists/{wishlistId} {
  allow read, write: if isAuthenticated()
    && resource.data.userId == request.auth.uid;
}

// Reservations - owner can read for reveal feature
match /reservations/{reservationId} {
  allow read: if isAuthenticated()
    && (
      isOwner(resource.data.wishlistOwnerId)  // Owner can read
      || isNotOwner(resource.data.wishlistOwnerId)
         && isConnection(resource.data.wishlistOwnerId)
    );
}
```

---

## UI Components Reference

### WishlistSettingsSheet

```
┌─────────────────────────────────────────┐
│ Birthday Wishlist                    X  │
├─────────────────────────────────────────┤
│                                         │
│ [🎁] Surprise Mode              [ON/OFF]│
│     Keep gift coordination hidden       │
│     from you until you receive them     │
│                                         │
│ ─────────────────────────────────────── │
│                                         │
│ When ON:                                │
│ • You won't see who reserved items      │
│ • Group gift contributors stay hidden   │
│ • The surprise stays a surprise!        │
│                                         │
│ When OFF:                               │
│ • You can see who reserved items        │
│ • Useful for coordinating together      │
│                                         │
└─────────────────────────────────────────┘
```

---

## Known Limitations

1. **No Partial Visibility:** Cannot show some reservations while hiding others
2. **Retroactive:** Changing surprise mode immediately affects visibility
3. **UI Only:** Security rules allow owner reads; hiding is done at app level for reveal feature support
4. **Single Wishlist:** Each wishlist has independent surprise mode setting

---

## Regression Testing Checklist

- [ ] Creating new wishlist sets surpriseMode: true
- [ ] Existing wishlists without field default to true
- [ ] Settings gear appears in home screen header
- [ ] Settings sheet opens/closes correctly
- [ ] Toggle updates Firestore correctly
- [ ] Friend view unaffected by surprise mode
- [ ] "I Received This!" flow works correctly
- [ ] Dark mode styling correct
- [ ] Haptic feedback on toggle
- [ ] Error handling for network failures
