# Thank You Notes - Testing Documentation

> Testing guide for the Thank You Notes feature (Feature 1.4 from Roadmap)

---

## Feature Overview

**Purpose:** Allow wishlist owners to thank friends who gave them gifts after marking items as received. This creates a meaningful appreciation loop and reveals who gave each gift.

**Flow:**
1. Owner marks item as "I Received This!"
2. If surprise mode was ON, modal reveals who gave the gift
3. Owner can compose and send a thank you note
4. Giver sees the thank you in their inbox

---

## Files Involved

| File | Purpose |
|------|---------|
| `src/domain/entities/ThankYouNote.ts` | Entity definition with reactions |
| `src/data/repositories/ThankYouNoteRepository.ts` | CRUD operations for thank yous |
| `src/presentation/hooks/useThankYouNotes.ts` | React Query hooks |
| `src/data/datasources/firebase/converters/index.ts` | Firestore converter |
| `src/presentation/components/ReceivedRevealModal.tsx` | Reveal giver modal |
| `src/presentation/components/ThankYouComposerModal.tsx` | Compose thank you modal |
| `app/(main)/(home)/[id].tsx` | "I Received This!" button |
| `app/(main)/(profile)/thank-you-inbox.tsx` | View received thank yous |
| `app/(main)/(profile)/index.tsx` | Navigation to inbox |
| `firestore.rules` | Security rules for thank you notes |

---

## Test Scenarios

### 1. Mark Item as Received

#### Test 1.1: Owner Marks Own Item
**Preconditions:**
- Owner has an item that was reserved by a friend
- Surprise mode is ON

**Steps:**
1. Navigate to item detail screen (your own item)
2. Tap "I Received This!" button
3. Observe the reveal modal

**Expected:**
- Button appears for owner's items only
- Reveal modal opens with animation
- Shows celebration emoji (🎉)
- Shows "Surprise!" title
- Reveals giver's name and photo (if available)
- Shows "Send Thank You" and "Maybe Later" buttons

#### Test 1.2: No Reservation (Anonymous Gift)
**Preconditions:**
- Item exists but no one reserved it

**Steps:**
1. Tap "I Received This!" on unreserved item
2. Observe the reveal modal

**Expected:**
- Modal shows "Anonymous giver" state
- "Send Thank You" button is disabled
- "Maybe Later" closes the modal
- Item status updates regardless

#### Test 1.3: Surprise Mode OFF
**Preconditions:**
- Owner has surprise mode OFF
- Item is reserved

**Steps:**
1. Tap "I Received This!" button
2. Observe behavior

**Expected:**
- Owner already knew who reserved it
- Reveal modal still shows for consistency
- Thank you flow proceeds normally

---

### 2. Reveal Modal

#### Test 2.1: Modal Display Elements
**Steps:**
1. Trigger reveal modal by marking item received
2. Inspect all UI elements

**Expected:**
- Celebration emoji at top
- "Surprise!" title
- Item name reference
- "This gift was from:" label
- Giver's avatar (or default icon)
- Giver's display name
- Action buttons properly styled

#### Test 2.2: Close Behavior
**Steps:**
1. Open reveal modal
2. Tap X button

**Expected:**
- Modal closes with animation
- No thank you note created
- User can still send thank you later from inbox

#### Test 2.3: Maybe Later Button
**Steps:**
1. Open reveal modal
2. Tap "Maybe Later"

**Expected:**
- Modal closes
- Item marked as received
- No thank you sent
- User can thank later

#### Test 2.4: Send Thank You Button
**Steps:**
1. Open reveal modal (with known giver)
2. Tap "Send Thank You"

**Expected:**
- Reveal modal closes
- Thank You Composer modal opens
- Giver info passed to composer

---

### 3. Thank You Composer

#### Test 3.1: Reaction Picker
**Steps:**
1. Open composer modal
2. Tap each reaction emoji

**Expected:**
- Four reactions available: ❤️ (heart), ⭐ (star), 🎉 (party), 🤗 (hug)
- Tapping selects reaction (highlighted)
- Tapping same reaction deselects it
- Only one reaction selected at a time
- Haptic feedback on selection

#### Test 3.2: Message Input
**Steps:**
1. Type a message in the text area
2. Test with various lengths

**Expected:**
- Multiline input works
- Placeholder text shown when empty
- Character limit (if any) enforced
- Keyboard appears correctly

#### Test 3.3: Photo Picker (Optional)
**Steps:**
1. Tap "Add Photo" button
2. Select a photo from library

**Expected:**
- Permission request shown if first time
- Photo picker opens
- Selected photo shown as thumbnail
- X button to remove photo
- Note: Photo upload may be TODO (check implementation)

#### Test 3.4: Send Thank You - Success
**Preconditions:**
- Reaction OR message added

**Steps:**
1. Add a reaction and/or message
2. Tap "Send Thank You"

**Expected:**
- Loading state shown
- Success animation plays (checkmark)
- "Thank You Sent!" message
- Modal auto-closes after delay
- Toast/confirmation shown
- Thank you note created in Firestore

#### Test 3.5: Send Thank You - Empty Validation
**Steps:**
1. Open composer without selecting anything
2. Tap "Send Thank You"

**Expected:**
- Button should be disabled OR
- Alert shown "Please add a reaction or message"
- No empty thank yous sent

#### Test 3.6: Send Thank You - Error Handling
**Steps:**
1. Enable airplane mode
2. Try to send thank you

**Expected:**
- Error state shown
- User-friendly error message
- Modal stays open for retry
- No partial data saved

#### Test 3.7: Close Composer
**Steps:**
1. Open composer and add content
2. Tap X button

**Expected:**
- Modal closes
- No thank you sent
- Content lost (no draft saved)

---

### 4. Thank You Inbox

#### Test 4.1: Navigate to Inbox
**Steps:**
1. Go to Profile tab
2. Tap "Thank You Notes" menu item

**Expected:**
- Navigation to inbox screen
- Header shows "Thank You Notes"
- Back button works

#### Test 4.2: Empty State
**Preconditions:**
- No thank yous received yet

**Steps:**
1. Navigate to inbox

**Expected:**
- Empty state illustration shown
- Friendly message explaining the feature
- No errors or loading forever

#### Test 4.3: Display Received Thank Yous
**Preconditions:**
- User has received thank you notes

**Steps:**
1. Navigate to inbox
2. View the list of thank yous

**Expected:**
- Notes ordered by date (newest first)
- Each card shows:
  - Sender's avatar
  - Sender's name
  - Time ago (e.g., "2h ago")
  - Reaction emoji (if any)
  - Item title
  - Message (if any)
  - Photo thumbnail (if any)
- Pull to refresh works

#### Test 4.4: Real-time Updates
**Steps:**
1. Keep inbox open
2. Have another user send you a thank you

**Expected:**
- New thank you appears without refresh
- Real-time listener working
- Animation for new items

---

### 5. Data Persistence

#### Test 5.1: Firestore Document Creation
**Steps:**
1. Send a thank you note
2. Check Firestore console

**Expected:**
- Document created at `users/{receiverUserId}/thankYouNotes/{noteId}`
- All fields populated correctly:
  - `id`, `itemId`, `itemTitle`
  - `fromUserId`, `fromUserName`, `fromUserPhotoURL`
  - `toUserId`
  - `message` (nullable)
  - `reaction` (nullable)
  - `imageUrl` (nullable)
  - `createdAt` (timestamp)

#### Test 5.2: Query Thank Yous
**Steps:**
1. Create multiple thank yous
2. Query in inbox

**Expected:**
- All notes retrieved
- Ordered by createdAt descending
- Correct user filtering (only notes TO this user)

#### Test 5.3: Duplicate Prevention
**Steps:**
1. Send thank you for an item
2. Try to send another thank you for same item from same sender

**Expected:**
- Should be allowed (no duplicate check) OR
- Check `hasThankYouBeenSent()` if implemented
- Multiple thank yous for same item may be valid

---

### 6. Security Rules

#### Test 6.1: Create Permission
**Steps:**
1. Try to create a thank you as the sender (fromUserId matches)

**Expected:**
- Create succeeds
- `fromUserId` must match authenticated user

#### Test 6.2: Create Rejection - Wrong Sender
**Steps:**
1. Try to create thank you with different fromUserId

**Expected:**
- Security rule denies
- Cannot impersonate another sender

#### Test 6.3: Read Permission - Receiver
**Steps:**
1. As receiver (toUserId), query thank yous

**Expected:**
- Read succeeds for your received notes
- Stored in your subcollection

#### Test 6.4: Read Permission - Sender
**Steps:**
1. As sender, try to read thank you you sent

**Expected:**
- Read succeeds (fromUserId matches)
- Can verify note was delivered

#### Test 6.5: No Updates/Deletes
**Steps:**
1. Try to update a thank you note
2. Try to delete a thank you note

**Expected:**
- Both operations denied
- Thank yous are permanent

---

### 7. Edge Cases

#### Test 7.1: Long Item Title
**Steps:**
1. Create thank you for item with very long title

**Expected:**
- Title truncated with ellipsis in UI
- Full title stored in database

#### Test 7.2: Long Message
**Steps:**
1. Write a very long thank you message

**Expected:**
- Message accepted (or character limit enforced)
- Displays correctly in inbox

#### Test 7.3: Special Characters in Message
**Steps:**
1. Include emoji and special characters in message

**Expected:**
- Characters preserved
- No encoding issues

#### Test 7.4: User Deleted/Blocked
**Steps:**
1. Send thank you to user
2. User deletes account or blocks sender

**Expected:**
- Thank you still exists in recipient's inbox
- Graceful handling if sender info unavailable

#### Test 7.5: Offline Mode
**Steps:**
1. Enable airplane mode
2. Navigate to thank you inbox

**Expected:**
- Cached data shown (if any)
- Loading indicator or offline message
- No crashes

---

## Firestore Data Structure

```javascript
// users/{userId}/thankYouNotes/{noteId}
{
  id: "note123",
  itemId: "item456",
  itemTitle: "iPhone 15 Pro",
  fromUserId: "sender789",
  fromUserName: "John Smith",
  fromUserPhotoURL: "https://...",
  toUserId: "receiver012",  // This is also {userId} in path
  message: "Thank you so much! I love it!",
  reaction: "heart",
  imageUrl: null,
  createdAt: Timestamp
}
```

---

## Security Rules

```javascript
// Thank You Notes - stored under receiver's collection
match /users/{userId}/thankYouNotes/{noteId} {
  // Receiver can read their received thank yous
  allow read: if isOwner(userId);

  // Sender can also read (to verify they sent it)
  allow read: if isAuthenticated()
    && resource.data.fromUserId == request.auth.uid;

  // Only authenticated users can create thank yous
  // Must be the sender (fromUserId)
  allow create: if isAuthenticated()
    && request.resource.data.fromUserId == request.auth.uid
    && request.resource.data.toUserId == userId;

  // Thank yous are permanent - no updates or deletes
  allow update, delete: if false;
}
```

---

## UI Components Reference

### ReceivedRevealModal
```
┌─────────────────────────────────────────┐
│              🎉 Surprise!            X  │
├─────────────────────────────────────────┤
│                                         │
│     Someone got you "iPhone 15 Pro"     │
│                                         │
│     This gift was from:                 │
│                                         │
│     [Avatar] John Smith                 │
│                                         │
│     Would you like to say thanks?       │
│                                         │
│ [Send Thank You]      [Maybe Later]     │
└─────────────────────────────────────────┘
```

### ThankYouComposerModal
```
┌─────────────────────────────────────────┐
│ Say Thanks to John                   X  │
├─────────────────────────────────────────┤
│ for "iPhone 15 Pro"                     │
│                                         │
│ Pick a reaction:                        │
│ [❤️]  [⭐]  [🎉]  [🤗]                  │
│                                         │
│ Add a message (optional):               │
│ ┌─────────────────────────────────────┐ │
│ │ Thank you so much! I love it!      │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Add a photo (optional):                 │
│ [📷 Add Photo]                          │
│                                         │
│ [Send Thank You]                        │
└─────────────────────────────────────────┘
```

### Thank You Inbox Card
```
┌─────────────────────────────────────────┐
│ [Avatar] Jane Doe              2h ago ❤️│
│ ─────────────────────────────────────── │
│ for                                     │
│ iPhone 15 Pro                           │
│ ─────────────────────────────────────── │
│ "Thank you so much! I love it!"         │
│ [Photo thumbnail if present]            │
└─────────────────────────────────────────┘
```

---

## Reaction Reference

| Key | Emoji | Label |
|-----|-------|-------|
| `heart` | ❤️ | Love |
| `star` | ⭐ | Amazing |
| `party` | 🎉 | Yay! |
| `hug` | 🤗 | Hugs |

---

## Known Limitations

1. **Photo Upload:** Currently images are not uploaded to Firebase Storage (TODO)
2. **No Drafts:** Closing composer loses unsaved content
3. **No Edit/Delete:** Thank yous are permanent once sent
4. **No Notifications:** Push notifications for new thank yous not implemented yet
5. **Single Reaction:** Cannot send multiple reactions per note

---

## Regression Testing Checklist

- [ ] "I Received This!" button appears only on owner's items
- [ ] Reveal modal shows correct giver info
- [ ] Anonymous giver handled gracefully
- [ ] Composer shows all reactions
- [ ] Reaction selection works with haptics
- [ ] Message input works correctly
- [ ] Photo picker works (or shows TODO state)
- [ ] Send button disabled when empty
- [ ] Success animation shows
- [ ] Thank you saved to Firestore
- [ ] Inbox navigation from profile works
- [ ] Empty state displayed correctly
- [ ] Thank you cards render correctly
- [ ] Pull to refresh works
- [ ] Real-time updates work
- [ ] Dark mode styling correct
- [ ] Security rules enforce permissions
- [ ] No duplicate thank you issues
- [ ] Error handling for network failures
