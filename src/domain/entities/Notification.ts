import type { FirestoreTimestamp } from "@/types";

export type NotificationType =
  // Connection-related
  | "connection_request"
  | "connection_accepted"
  // Item-related
  | "item_reserved"
  | "money_contributed"
  // Event reminders
  | "birthday_reminder"
  | "event_reminder"
  // Gift Exchange
  | "exchange_signup_open"
  | "exchange_assigned"
  | "exchange_reminder";

export interface NotificationData {
  relatedUserId?: string;
  relatedItemId?: string;
  relatedGroupId?: string;
  relatedExchangeId?: string;
  relatedWishlistId?: string;
  eventDate?: string; // ISO date string for event reminders
  deepLink?: string;
}

// Configuration for notification icons and colors
export const NOTIFICATION_CONFIG: Record<
  NotificationType,
  { icon: string; color: string }
> = {
  connection_request: { icon: "user-plus", color: "#3b82f6" },
  connection_accepted: { icon: "users", color: "#22c55e" },
  item_reserved: { icon: "gift", color: "#9B7E9B" },
  money_contributed: { icon: "wallet", color: "#D4A853" },
  birthday_reminder: { icon: "cake", color: "#ec4899" },
  event_reminder: { icon: "calendar", color: "#f59e0b" },
  exchange_signup_open: { icon: "calendar-plus", color: "#22c55e" },
  exchange_assigned: { icon: "gift", color: "#a855f7" },
  exchange_reminder: { icon: "clock", color: "#ef4444" },
};

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: NotificationData;
  read: boolean;
  createdAt: Date;
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: NotificationData;
  read: boolean;
  createdAt: FirestoreTimestamp;
}

export interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  data?: NotificationData;
}

export const createNotification = (
  input: CreateNotificationInput
): Omit<Notification, "id" | "createdAt"> => ({
  type: input.type,
  title: input.title,
  body: input.body,
  data: input.data ?? {},
  read: false,
});
