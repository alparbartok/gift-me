# Event-Based Wishlists Testing Guide

This document provides comprehensive test cases for the Event-Based Wishlists feature (2.1) and Event Countdown feature (2.2).

## Overview

Event-based wishlists allow users to link their wishlists to specific events (birthday, Christmas, wedding, etc.) with dates. The app displays countdown timers showing how long until each event.

## Feature Components

| Component | Location | Purpose |
|-----------|----------|---------|
| Event Entity | `src/domain/entities/Event.ts` | Event types, countdown helpers |
| Wishlist Entity | `src/domain/entities/Wishlist.ts` | Event field on wishlist |
| Wishlist Converter | `src/data/datasources/firebase/converters/index.ts` | Firestore serialization |
| EventCountdownBadge | `src/presentation/components/EventCountdownBadge.tsx` | Countdown display component |
| EventSelectorSheet | `src/presentation/components/EventSelectorSheet.tsx` | Event selection modal |
| WishlistSettingsSheet | `src/presentation/components/WishlistSettingsSheet.tsx` | Settings with event section |
| Home Screen | `app/(main)/(home)/index.tsx` | Countdown in header |

---

## Test Cases

### 1. Event Creation

#### 1.1 Add Event to Wishlist
**Steps:**
1. Navigate to Home screen
2. Tap the settings (gear) icon on a wishlist card
3. Scroll to "Event" section
4. Tap "Add Event"
5. Select event type (e.g., "Birthday")
6. Enter event name (optional - defaults to type label)
7. Select event date
8. Toggle "Recurring" if applicable
9. Tap "Save"

**Expected:**
- Event selector sheet appears
- All 9 event types displayed with icons
- Date picker shows dates from today forward
- Event saves and wishlist updates
- Countdown badge appears on wishlist card

**Event Types to Test:**
- [ ] Birthday
- [ ] Christmas
- [ ] Hanukkah
- [ ] Wedding
- [ ] Baby Shower
- [ ] Graduation
- [ ] Housewarming
- [ ] Anniversary
- [ ] Other (custom)

#### 1.2 Create Event with Custom Name
**Steps:**
1. Open EventSelectorSheet
2. Select any event type
3. Clear the default name
4. Enter custom name (e.g., "Sarah's 30th Birthday")
5. Set date and save

**Expected:**
- Custom name persists after save
- Custom name displays in countdown badge

---

### 2. Event Countdown Display

#### 2.1 Countdown Badge Appearance
**Test different countdown states:**

| Days Until Event | Expected Status | Expected Color |
|-----------------|-----------------|----------------|
| 30+ days | "far" | Gray/Neutral |
| 8-29 days | "approaching" | Amber/Yellow |
| 1-7 days | "urgent" | Red |
| 0 days (today) | "today" | Green |
| Past date | "past" | Gray |

**Steps for each state:**
1. Create event with appropriate date
2. Verify countdown text format
3. Verify badge color matches status

**Expected Countdown Formats:**
- Far: "X days"
- Approaching: "X days"
- Urgent: "X days" or "Tomorrow"
- Today: "Today!"
- Past: "Past"

#### 2.2 Countdown on Home Screen
**Steps:**
1. Create wishlist with event
2. Navigate to Home screen
3. Locate the wishlist card with event

**Expected:**
- Countdown badge visible in wishlist header
- Badge shows correct countdown text
- Badge color matches event proximity

#### 2.3 Multiple Wishlists with Events
**Steps:**
1. Create 3+ wishlists with different events
2. Set events at varying dates (far, approaching, urgent)
3. View Home screen

**Expected:**
- Each wishlist shows its own countdown
- Countdowns update correctly on app refresh

---

### 3. Event Editing

#### 3.1 Change Event Type
**Steps:**
1. Open wishlist settings
2. Tap existing event
3. Select different event type
4. Save

**Expected:**
- Event type changes
- Icon updates to match new type
- Name updates to default unless custom

#### 3.2 Change Event Date
**Steps:**
1. Open wishlist settings
2. Tap existing event
3. Change date
4. Save

**Expected:**
- Date updates
- Countdown recalculates
- Badge color updates if needed

#### 3.3 Remove Event from Wishlist
**Steps:**
1. Open wishlist settings
2. Tap existing event
3. Tap "Remove Event" button
4. Confirm removal

**Expected:**
- Event removed from wishlist
- Countdown badge disappears
- Wishlist displays without event

---

### 4. Recurring Events

#### 4.1 Create Recurring Event
**Steps:**
1. Add event to wishlist
2. Select "Birthday" or "Anniversary" type
3. Toggle "Recurring" on
4. Set date
5. Save

**Expected:**
- Recurring flag saved
- When date passes, should calculate next occurrence

#### 4.2 Next Occurrence Calculation
**Steps:**
1. Create recurring birthday event
2. Set date to yesterday (simulating past date)
3. Check countdown

**Expected:**
- Should show countdown to NEXT year's date
- Not show as "Past"

---

### 5. Firestore Persistence

#### 5.1 Event Data Saved Correctly
**Steps:**
1. Create wishlist with event
2. Close app completely
3. Reopen app

**Expected:**
- Event persists
- All event fields restored:
  - name
  - type
  - date
  - recurring
  - endDate (if set)

#### 5.2 Data Format in Firestore
**Verify in Firebase Console:**
```javascript
wishlists/{wishlistId}: {
  event: {
    name: "Christmas 2024",
    type: "christmas",
    date: Timestamp,
    recurring: true,
    endDate: null
  }
}
```

---

### 6. Edge Cases

#### 6.1 Very Long Event Names
**Steps:**
1. Create event with 100+ character name
2. View on wishlist card

**Expected:**
- Name truncates with ellipsis
- UI doesn't break

#### 6.2 Today's Date Event
**Steps:**
1. Create event with today's date
2. View countdown

**Expected:**
- Shows "Today!" with green color
- Special celebration styling

#### 6.3 Past Date Event (Non-Recurring)
**Steps:**
1. Create event with date in the past
2. View countdown

**Expected:**
- Shows "Past" status
- Gray/muted styling
- User can edit or remove

#### 6.4 Far Future Event
**Steps:**
1. Create event 2+ years in future
2. View countdown

**Expected:**
- Shows appropriate "X days" or "1 year+" text
- Doesn't break UI

---

### 7. UI/UX Tests

#### 7.1 Dark Mode
**Steps:**
1. Enable dark mode on device
2. View event countdown badges
3. Open EventSelectorSheet

**Expected:**
- All colors visible in dark mode
- Text readable against dark backgrounds
- Event type icons have good contrast

#### 7.2 Event Type Icons
**Verify each event type has correct icon:**
- [ ] Birthday - Cake icon
- [ ] Christmas - Christmas Tree icon
- [ ] Hanukkah - Star icon
- [ ] Wedding - Heart icon
- [ ] Baby Shower - Baby icon
- [ ] Graduation - GraduationCap icon
- [ ] Housewarming - Home icon
- [ ] Anniversary - Heart icon
- [ ] Other - Calendar icon

#### 7.3 Badge Sizes
**Test EventCountdownBadge sizes:**
- [ ] Small (used in lists)
- [ ] Medium (used on cards)
- [ ] Large (used in details)

---

### 8. Performance Tests

#### 8.1 Many Events
**Steps:**
1. Create 20+ wishlists with events
2. Scroll through Home screen

**Expected:**
- Smooth scrolling
- All countdowns render
- No lag or jank

#### 8.2 Countdown Updates
**Steps:**
1. Keep app open at midnight
2. Observe countdown changes

**Expected:**
- Countdowns update at day boundaries
- No manual refresh needed (real-time subscription)

---

## Regression Checklist

After any changes to event-related code, verify:

- [ ] Events save to Firestore correctly
- [ ] Events load on app restart
- [ ] Countdown calculations are accurate
- [ ] Badge colors match status
- [ ] Recurring events calculate next occurrence
- [ ] Event selector sheet opens and closes properly
- [ ] Remove event works
- [ ] Dark mode appearance
- [ ] Performance with many events

---

## Known Limitations

1. **Date-only precision**: Events are date-only (no time component)
2. **Single event per wishlist**: Each wishlist can have only one event
3. **End date optional**: End dates are optional and rarely used
4. **Timezone**: Uses device timezone for calculations

---

## Troubleshooting

| Issue | Possible Cause | Solution |
|-------|---------------|----------|
| Countdown shows wrong days | Timezone mismatch | Check device timezone settings |
| Event not saving | Firestore permission | Check user is authenticated |
| Badge not updating | Stale cache | Pull to refresh or restart app |
| Event type wrong icon | Icon mapping error | Verify EVENT_CONFIG in Event.ts |
