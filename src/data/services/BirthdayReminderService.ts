import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { STORAGE_KEYS, DEFAULT_REMINDER_DAYS_BEFORE } from "@/config/constants";
import { NotificationRepository } from "../repositories/NotificationRepository";
import type { User, Connection } from "@/src/domain/entities";

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface ScheduledReminder {
  notificationId: string;
  connectionUserId: string;
  displayName: string;
  birthday: string; // ISO date string
  scheduledFor: string; // ISO date string
  year: number; // The year this reminder is for
}

interface ScheduledRemindersStore {
  reminders: ScheduledReminder[];
  lastChecked: string; // ISO date string
}

export const BirthdayReminderService = {
  // Request permission for notifications
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("birthday-reminders", {
        name: "Birthday Reminders",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#9B7E9B",
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === "granted";
  },

  // Get stored scheduled reminders
  async getScheduledReminders(): Promise<ScheduledRemindersStore> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.SCHEDULED_NOTIFICATIONS);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error("Error reading scheduled reminders:", error);
    }
    return { reminders: [], lastChecked: "" };
  },

  // Save scheduled reminders
  async saveScheduledReminders(store: ScheduledRemindersStore): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
        JSON.stringify(store)
      );
    } catch (error) {
      console.error("Error saving scheduled reminders:", error);
    }
  },

  // Calculate upcoming birthdays for the next 90 days
  getUpcomingBirthdays(
    connections: Connection[],
    currentUserId: string
  ): Array<{ userId: string; displayName: string; birthday: Date; daysUntil: number }> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const upcoming: Array<{
      userId: string;
      displayName: string;
      birthday: Date;
      daysUntil: number;
    }> = [];

    for (const connection of connections) {
      if (connection.status !== "accepted") continue;

      // Get the other user's info
      for (const [userId, userInfo] of Object.entries(connection.users)) {
        if (userId === currentUserId) continue;
        if (!userInfo.birthday) continue;

        const birthday = new Date(userInfo.birthday);
        // Get next occurrence this year or next year
        let nextBirthday = new Date(
          today.getFullYear(),
          birthday.getMonth(),
          birthday.getDate()
        );

        if (nextBirthday < today) {
          nextBirthday.setFullYear(today.getFullYear() + 1);
        }

        const daysUntil = Math.ceil(
          (nextBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Only include birthdays within 90 days
        if (daysUntil <= 90) {
          upcoming.push({
            userId,
            displayName: userInfo.displayName,
            birthday: nextBirthday,
            daysUntil,
          });
        }
      }
    }

    // Sort by days until birthday
    return upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
  },

  // Schedule a single birthday reminder
  async scheduleReminder(
    userId: string,
    displayName: string,
    birthday: Date,
    reminderDaysBefore: number
  ): Promise<string | null> {
    const now = new Date();
    const reminderDate = new Date(birthday);
    reminderDate.setDate(reminderDate.getDate() - reminderDaysBefore);

    // Set reminder time to 9:00 AM
    reminderDate.setHours(9, 0, 0, 0);

    // If reminder date is in the past, don't schedule
    if (reminderDate <= now) {
      return null;
    }

    const title = `${displayName}'s birthday is coming up!`;
    const body =
      reminderDaysBefore === 0
        ? `Today is ${displayName}'s birthday! Don't forget to wish them!`
        : reminderDaysBefore === 1
        ? `Tomorrow is ${displayName}'s birthday!`
        : `${displayName}'s birthday is in ${reminderDaysBefore} days!`;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: {
          type: "birthday_reminder",
          userId,
          displayName,
          birthday: birthday.toISOString(),
        },
        sound: "default",
        badge: 1,
      },
      trigger: {
        date: reminderDate,
        type: Notifications.SchedulableTriggerInputTypes.DATE,
      },
    });

    return notificationId;
  },

  // Cancel all scheduled birthday reminders
  async cancelAllReminders(): Promise<void> {
    try {
      const store = await this.getScheduledReminders();

      for (const reminder of store.reminders) {
        try {
          await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
        } catch {
          // Ignore errors for already-cancelled notifications
        }
      }

      await this.saveScheduledReminders({ reminders: [], lastChecked: "" });
    } catch (error) {
      console.error("Error cancelling reminders:", error);
    }
  },

  // Main function to check and schedule reminders
  async checkAndScheduleReminders(
    user: User,
    connections: Connection[]
  ): Promise<void> {
    if (!user.settings?.birthdayRemindersEnabled) {
      console.log("Birthday reminders disabled for user");
      return;
    }

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      console.log("Notification permission not granted");
      return;
    }

    const store = await this.getScheduledReminders();
    const now = new Date();
    const today = now.toISOString().split("T")[0];

    // Only check once per day
    if (store.lastChecked === today) {
      console.log("Already checked reminders today");
      return;
    }

    // Cancel all existing reminders and reschedule
    await this.cancelAllReminders();

    const reminderDaysBefore = user.settings?.reminderDaysBefore ?? DEFAULT_REMINDER_DAYS_BEFORE;
    const upcomingBirthdays = this.getUpcomingBirthdays(connections, user.uid);

    const newReminders: ScheduledReminder[] = [];

    for (const birthday of upcomingBirthdays) {
      // Schedule reminder for X days before
      const notificationId = await this.scheduleReminder(
        birthday.userId,
        birthday.displayName,
        birthday.birthday,
        reminderDaysBefore
      );

      if (notificationId) {
        const reminderDate = new Date(birthday.birthday);
        reminderDate.setDate(reminderDate.getDate() - reminderDaysBefore);

        newReminders.push({
          notificationId,
          connectionUserId: birthday.userId,
          displayName: birthday.displayName,
          birthday: birthday.birthday.toISOString(),
          scheduledFor: reminderDate.toISOString(),
          year: birthday.birthday.getFullYear(),
        });

        // Also create an in-app notification if birthday is within reminderDaysBefore
        if (birthday.daysUntil <= reminderDaysBefore) {
          try {
            await NotificationRepository.createNotification(user.uid, {
              type: "birthday_reminder",
              title: `${birthday.displayName}'s birthday coming up!`,
              body:
                birthday.daysUntil === 0
                  ? `Today is ${birthday.displayName}'s birthday!`
                  : birthday.daysUntil === 1
                  ? `Tomorrow is ${birthday.displayName}'s birthday!`
                  : `${birthday.displayName}'s birthday is in ${birthday.daysUntil} days!`,
              data: {
                relatedUserId: birthday.userId,
                eventDate: birthday.birthday.toISOString(),
                deepLink: `/(main)/(connections)/${birthday.userId}`,
              },
            });
          } catch (error) {
            console.error("Error creating in-app notification:", error);
          }
        }
      }
    }

    await this.saveScheduledReminders({
      reminders: newReminders,
      lastChecked: today,
    });

    console.log(`Scheduled ${newReminders.length} birthday reminders`);
  },

  // Force refresh reminders (when settings change)
  async refreshReminders(user: User, connections: Connection[]): Promise<void> {
    // Clear the last checked date to force a refresh
    const store = await this.getScheduledReminders();
    store.lastChecked = "";
    await this.saveScheduledReminders(store);

    // Then check and schedule
    await this.checkAndScheduleReminders(user, connections);
  },
};

export default BirthdayReminderService;
