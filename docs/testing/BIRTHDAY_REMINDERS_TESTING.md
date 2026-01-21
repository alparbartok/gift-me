# Birthday & Anniversary Reminders Testing Guide

This document provides comprehensive test cases for the Birthday Reminders feature (2.3) including local notifications via Expo and the notification inbox.

## Overview

Birthday reminders notify users about upcoming birthdays of their connections. The system uses:
- **Local notifications** via Expo (scheduled in advance)
- **In-app notifications** stored in Firestore
- **Notification inbox** for viewing all notifications

## Feature Components

| Component | Location | Purpose |
|-----------|----------|---------|
| BirthdayReminderService | `src/data/services/BirthdayReminderService.ts` | Scheduling logic |
| NotificationRepository | `src/data/repositories/NotificationRepository.ts` | Firestore operations |
| Notification Entity | `src/domain/entities/Notification.ts` | Notification types |
| useNotifications hooks | `src/presentation/hooks/useNotifications.ts` | React Query hooks |
| Notifications Screen | `app/(main)/(profile)/notifications.tsx` | Inbox UI |
| Profile Screen | `app/(main)/(profile)/index.tsx` | Badge display |
| App Layout | `app/_layout.tsx` | Service initialization |

---

## Test Cases

### 1. Notification Permission Request

#### 1.1 First Time Permission Request
**Precondition:** Fresh app install, never requested permissions

**Steps:**
1. Install/reinstall app
2. Sign in with authenticated account
3. Wait for app to initialize

**Expected:**
- System permission prompt appears
- "Gift Me! wants to send notifications"
- Grant/Deny options visible

#### 1.2 Permission Denied Handling
**Steps:**
1. Deny notification permission when prompted
2. Wait for birthday reminder check

**Expected:**
- No crash or error
- No local notifications scheduled
- In-app notifications still created
- User can still see notifications in inbox

#### 1.3 Permission Granted Later
**Steps:**
1. Initially deny permission
2. Go to Settings > Gift Me! > Notifications
3. Enable notifications
4. Restart app

**Expected:**
- Service detects granted permission
- Schedules pending reminders

---

### 2. Birthday Reminder Scheduling

#### 2.1 Connection with Upcoming Birthday
**Precondition:** Have connection with birthday in next 7 days

**Steps:**
1. Add connection with birthday in 3 days
2. Open app (triggers reminder check)
3. Wait for scheduling to complete

**Expected:**
- Reminder scheduled for N days before (based on user settings)
- Reminder stored in AsyncStorage to prevent duplicates
- In-app notification created

#### 2.2 Multiple Connections with Birthdays
**Precondition:** Have 5+ connections with birthdays in next 30 days

**Steps:**
1. Open app
2. Check scheduled notifications (via debugging)

**Expected:**
- All qualifying birthdays have reminders scheduled
- Each reminder has unique identifier
- No duplicate reminders

#### 2.3 No Upcoming Birthdays
**Precondition:** No connections have birthdays in next 30 days

**Steps:**
1. Open app
2. Check scheduled notifications

**Expected:**
- No new reminders scheduled
- No errors logged
- Service completes successfully

---

### 3. Reminder Days Before Setting

#### 3.1 Default 7 Days Before
**Precondition:** User has default settings (7 days before)

**Steps:**
1. Add connection with birthday in 10 days
2. Open app

**Expected:**
- Reminder scheduled for 3 days from now (10 - 7 = 3)
- Notification fires 7 days before actual birthday

#### 3.2 Custom Days Before (e.g., 3 days)
**Steps:**
1. Go to Settings
2. Change reminder days to 3
3. Add connection with birthday in 5 days

**Expected:**
- Reminder scheduled for 2 days from now
- Respects custom setting

#### 3.3 Birthday Already Past Reminder Window
**Precondition:** Connection birthday in 2 days, reminder set to 7 days

**Steps:**
1. Open app

**Expected:**
- Day-of reminder still scheduled
- Or no reminder if birthday is today/past

---

### 4. Local Notification Delivery

#### 4.1 Notification Received (App Backgrounded)
**Steps:**
1. Schedule reminder
2. Close app (background)
3. Wait for scheduled time

**Expected:**
- Push notification appears
- Title: "Birthday Reminder"
- Body: "[Name]'s birthday is in X days!"
- Tapping opens app

#### 4.2 Notification Received (App Foregrounded)
**Steps:**
1. Schedule reminder for 1 minute from now
2. Keep app open
3. Wait for notification

**Expected:**
- In-app banner or no visible push
- Notification added to inbox
- Badge count updates

#### 4.3 Notification Content
**Verify notification contains:**
- [ ] Connection's display name
- [ ] Days until birthday
- [ ] App icon

---

### 5. Notification Inbox

#### 5.1 View Notifications
**Steps:**
1. Navigate to Profile tab
2. Tap notifications (bell icon)

**Expected:**
- Notifications screen opens
- Recent notifications listed
- Ordered by date (newest first)

#### 5.2 Unread Count Badge
**Steps:**
1. Receive new notification
2. View Profile screen

**Expected:**
- Red badge with count visible
- Count matches unread notifications

#### 5.3 Mark Single as Read
**Steps:**
1. View notifications inbox
2. Tap on unread notification

**Expected:**
- Notification marked as read
- Visual styling changes (no longer bold)
- Unread count decreases

#### 5.4 Mark All as Read
**Steps:**
1. Have multiple unread notifications
2. Open notifications inbox
3. Tap "Mark All Read" button

**Expected:**
- All notifications marked read
- Unread count becomes 0
- Badge disappears from Profile

#### 5.5 Delete Notification
**Steps:**
1. Open notifications inbox
2. Swipe left on notification (or tap delete)
3. Confirm deletion

**Expected:**
- Notification removed from list
- Firestore document deleted
- UI updates immediately

---

### 6. Notification Types

#### 6.1 Birthday Reminder Type
**Expected notification data:**
```javascript
{
  type: "birthday_reminder",
  title: "Birthday Reminder",
  body: "Sarah's birthday is in 3 days!",
  data: {
    relatedUserId: "user123",
    eventDate: "2024-12-25"
  }
}
```

#### 6.2 Notification Icon & Color
**Verify for birthday_reminder type:**
- [ ] Cake icon displayed
- [ ] Pink/coral color accent

---

### 7. Duplicate Prevention

#### 7.1 Same Birthday, Multiple App Opens
**Steps:**
1. Open app (triggers scheduling)
2. Close and reopen app
3. Repeat 5 times

**Expected:**
- Only ONE reminder per birthday
- AsyncStorage tracks scheduled reminders
- No duplicate notifications

#### 7.2 Year Rollover
**Steps:**
1. Schedule reminder for connection
2. Advance device date by 1 year
3. Open app

**Expected:**
- New reminder scheduled for next year's birthday
- Old reminder from previous year cleared

---

### 8. Guest Mode Behavior

#### 8.1 Guest User - No Reminders
**Steps:**
1. Use app in guest mode
2. Check for reminder scheduling

**Expected:**
- No reminders scheduled for guests
- No errors
- Service skips guest users

---

### 9. Real-Time Updates

#### 9.1 New Notification Arrives
**Steps:**
1. Open notifications inbox
2. Have another device/test add notification
3. Observe inbox

**Expected:**
- New notification appears automatically
- No manual refresh needed
- Correct position in list

#### 9.2 Unread Count Updates
**Steps:**
1. View Profile screen
2. Receive new notification (from another source)
3. Observe badge

**Expected:**
- Badge count increments in real-time
- No app restart needed

---

### 10. Edge Cases

#### 10.1 Connection Without Birthday
**Steps:**
1. Add connection without birthday set
2. Open app

**Expected:**
- No reminder scheduled for this connection
- No errors
- Other connections still processed

#### 10.2 Very Many Connections
**Steps:**
1. Have 100+ connections with birthdays
2. Open app

**Expected:**
- All relevant reminders scheduled
- Performance acceptable
- No timeout errors

#### 10.3 App Update Preserves Scheduled
**Steps:**
1. Have reminders scheduled
2. Update app to new version
3. Check scheduled notifications

**Expected:**
- Previously scheduled reminders intact
- New reminders scheduled as needed

#### 10.4 Device Restart
**Steps:**
1. Schedule reminders
2. Restart device
3. Wait for scheduled time

**Expected:**
- Notifications still fire
- Expo scheduler persists

---

### 11. Settings Integration

#### 11.1 Disable Birthday Reminders
**Steps:**
1. Go to Settings
2. Toggle "Birthday Reminders" off
3. Close and reopen app

**Expected:**
- No new reminders scheduled
- Existing reminders may still fire (or cancel)

#### 11.2 Re-enable Birthday Reminders
**Steps:**
1. Disable reminders
2. Wait
3. Re-enable reminders
4. Reopen app

**Expected:**
- Reminders resume scheduling
- Missed birthdays not retroactively reminded

---

## Regression Checklist

After any changes to notification code, verify:

- [ ] Permission request works on first launch
- [ ] Reminders schedule correctly
- [ ] Local notifications fire when backgrounded
- [ ] Inbox shows all notifications
- [ ] Unread count accurate
- [ ] Mark as read works
- [ ] Delete works
- [ ] Real-time updates function
- [ ] No duplicate reminders
- [ ] Guest mode handled
- [ ] Dark mode appearance

---

## Debugging Tips

### View Scheduled Notifications (Development)
```javascript
import * as Notifications from 'expo-notifications';

const scheduled = await Notifications.getAllScheduledNotificationsAsync();
console.log('Scheduled notifications:', scheduled);
```

### View Stored Reminders (AsyncStorage)
```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/config/constants';

const reminders = await AsyncStorage.getItem(STORAGE_KEYS.SCHEDULED_NOTIFICATIONS);
console.log('Stored reminders:', JSON.parse(reminders || '{}'));
```

### Clear All Scheduled (Testing)
```javascript
await Notifications.cancelAllScheduledNotificationsAsync();
await AsyncStorage.removeItem(STORAGE_KEYS.SCHEDULED_NOTIFICATIONS);
```

---

## Known Limitations

1. **iOS requires permission**: Must grant notification permission for local notifications
2. **Background limits**: iOS/Android may delay notification delivery
3. **Time zone**: Uses device timezone for scheduling
4. **30-day window**: Only schedules birthdays within 30 days
5. **Once per session**: Only checks on app open, not continuously

---

## Troubleshooting

| Issue | Possible Cause | Solution |
|-------|---------------|----------|
| No notifications | Permission denied | Check Settings |
| Wrong time | Timezone mismatch | Verify device timezone |
| Duplicate notifications | AsyncStorage corrupted | Clear app data |
| Badge not updating | Real-time subscription issue | Restart app |
| Inbox empty | Firestore rules | Check authentication |
