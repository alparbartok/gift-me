// App constants

export const APP_NAME = "Gift Me!";
export const APP_SCHEME = "giftme";

// Share code configuration
export const SHARE_CODE_LENGTH = 8;
export const SHARE_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No I, O, 0, 1 to avoid confusion

// Default settings
export const DEFAULT_REMINDER_DAYS_BEFORE = 7;

// Firestore collection names
export const COLLECTIONS = {
  USERS: "users",
  WISHLISTS: "wishlists",
  WISHLIST_ITEMS: "items", // Subcollection inside wishlists
  RESERVATIONS: "reservations",
  MONEY_GIFTS: "moneyGifts",
  CONNECTIONS: "connections",
  GROUPS: "groups",
  SHARE_CODES: "shareCodes",
  NOTIFICATIONS: "notifications", // Subcollection inside users
  THANK_YOU_NOTES: "thankYouNotes", // Subcollection inside users (receiver's collection)
  EXCHANGES: "exchanges", // Subcollection inside groups
} as const;

// AsyncStorage keys
export const STORAGE_KEYS = {
  ONBOARDING_COMPLETED: "@giftme/onboarding_completed",
  USER_PREFERENCES: "@giftme/user_preferences",
  PUSH_TOKEN: "@giftme/push_token",
  SCHEDULED_NOTIFICATIONS: "@giftme/scheduled_notifications", // Track scheduled local notifications
  // Guest mode keys
  GUEST_ID: "@giftme/guest_id",
  GUEST_WISHLIST: "@giftme/guest_wishlist", // _{guestId} suffix appended at runtime
  GUEST_IMAGES: "@giftme/guest_images", // _{guestId} suffix appended at runtime
} as const;

// Query keys for TanStack Query
export const QUERY_KEYS = {
  USER: "user",
  WISHLIST: "wishlist",
  WISHLIST_ITEM: "wishlistItem",
  CONNECTIONS: "connections",
  CONNECTION_REQUESTS: "connectionRequests",
  GROUPS: "groups",
  RESERVATIONS: "reservations",
  NOTIFICATIONS: "notifications",
  NOTIFICATIONS_INBOX: "notificationsInbox",
  UNREAD_COUNT: "unreadCount",
  THANK_YOU_NOTES: "thankYouNotes",
  GIFT_EXCHANGES: "giftExchanges",
  GIFT_EXCHANGE: "giftExchange",
} as const;

// Item categories
export const ITEM_CATEGORIES = [
  "Electronics",
  "Books",
  "Clothing",
  "Home & Garden",
  "Sports & Outdoors",
  "Toys & Games",
  "Beauty & Personal Care",
  "Experience",
  "Gift Card",
  "Other",
] as const;

// Currencies
export const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "RON", symbol: "lei", name: "Romanian Leu" },
  { code: "HUF", symbol: "Ft", name: "Hungarian Forint" },
] as const;

export const DEFAULT_CURRENCY = "EUR";
