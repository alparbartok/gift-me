import type { FirestoreTimestamp } from "@/types";

// Event types for wishlists
export type EventType =
  | "birthday"
  | "christmas"
  | "hanukkah"
  | "wedding"
  | "baby_shower"
  | "graduation"
  | "housewarming"
  | "anniversary"
  | "other";

// Event attached to a wishlist
export interface WishlistEvent {
  name: string;
  type: EventType;
  date: Date;
  recurring: boolean; // For birthdays, anniversaries that repeat yearly
  endDate: Date | null; // For multi-day events like weddings
}

// DTO version for Firestore storage
export interface WishlistEventDTO {
  name: string;
  type: EventType;
  date: FirestoreTimestamp;
  recurring: boolean;
  endDate: FirestoreTimestamp | null;
}

// Configuration for each event type (icons, colors, labels)
export const EVENT_CONFIG: Record<
  EventType,
  { icon: string; color: string; label: string }
> = {
  birthday: { icon: "cake", color: "#ec4899", label: "Birthday" },
  christmas: { icon: "gift", color: "#22c55e", label: "Christmas" },
  hanukkah: { icon: "sparkles", color: "#3b82f6", label: "Hanukkah" },
  wedding: { icon: "heart", color: "#f43f5e", label: "Wedding" },
  baby_shower: { icon: "baby", color: "#a855f7", label: "Baby Shower" },
  graduation: { icon: "graduation-cap", color: "#f59e0b", label: "Graduation" },
  housewarming: { icon: "home", color: "#06b6d4", label: "Housewarming" },
  anniversary: { icon: "heart", color: "#ef4444", label: "Anniversary" },
  other: { icon: "calendar", color: "#6b7280", label: "Other" },
};

// All event types as an array for iteration
export const EVENT_TYPES: EventType[] = [
  "birthday",
  "christmas",
  "hanukkah",
  "wedding",
  "baby_shower",
  "graduation",
  "housewarming",
  "anniversary",
  "other",
];

// Countdown status based on days until event
export type CountdownStatus = "far" | "approaching" | "urgent" | "today" | "past";

/**
 * Get the countdown status based on event date
 * - far: > 30 days
 * - approaching: 8-30 days
 * - urgent: 1-7 days
 * - today: 0 days
 * - past: < 0 days
 */
export const getCountdownStatus = (eventDate: Date): CountdownStatus => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const event = new Date(eventDate);
  event.setHours(0, 0, 0, 0);

  const diff = event.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return "past";
  if (days === 0) return "today";
  if (days <= 7) return "urgent";
  if (days <= 30) return "approaching";
  return "far";
};

/**
 * Get days until event (positive = future, negative = past)
 */
export const getDaysUntilEvent = (eventDate: Date): number => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const event = new Date(eventDate);
  event.setHours(0, 0, 0, 0);

  const diff = event.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

/**
 * Format countdown text for display
 */
export const formatCountdown = (eventDate: Date): string => {
  const days = getDaysUntilEvent(eventDate);

  if (days < 0) {
    const absDays = Math.abs(days);
    if (absDays === 1) return "Yesterday";
    return `${absDays} days ago`;
  }
  if (days === 0) return "Today!";
  if (days === 1) return "Tomorrow";
  if (days <= 7) return `${days} days left`;
  if (days <= 30) {
    const weeks = Math.ceil(days / 7);
    return weeks === 1 ? "1 week left" : `${weeks} weeks left`;
  }
  const months = Math.ceil(days / 30);
  return months === 1 ? "1 month left" : `${months} months left`;
};

/**
 * Get the next occurrence of a recurring event
 * Used for birthdays and anniversaries that repeat yearly
 */
export const getNextOccurrence = (eventDate: Date): Date => {
  const now = new Date();
  const thisYear = now.getFullYear();

  // Create date for this year
  const thisYearDate = new Date(
    thisYear,
    eventDate.getMonth(),
    eventDate.getDate()
  );

  // If this year's date has passed, use next year
  if (thisYearDate < now) {
    thisYearDate.setFullYear(thisYear + 1);
  }

  return thisYearDate;
};

/**
 * Check if an event is upcoming (within a certain number of days)
 */
export const isEventUpcoming = (eventDate: Date, withinDays: number = 30): boolean => {
  const days = getDaysUntilEvent(eventDate);
  return days >= 0 && days <= withinDays;
};
