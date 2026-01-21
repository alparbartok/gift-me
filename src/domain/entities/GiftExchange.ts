import type { FirestoreTimestamp } from "@/types";

// Status of a gift exchange
export type GiftExchangeStatus =
  | "draft"     // Just created, not yet open for signup
  | "signup"    // Open for participants to join
  | "assigned"  // Names have been drawn, assignments made
  | "revealed"  // Assignments revealed to participants
  | "completed"; // Exchange finished

// Participant info stored in the exchange
export interface GiftExchangeParticipant {
  userId: string;
  displayName: string;
  photoURL: string | null;
  joinedAt: Date;
  wishlistId: string | null; // Linked wishlist for giftee to reference
}

// DTO version for Firestore storage
export interface GiftExchangeParticipantDTO {
  userId: string;
  displayName: string;
  photoURL: string | null;
  joinedAt: FirestoreTimestamp;
  wishlistId: string | null;
}

// Budget configuration (optional)
export interface GiftExchangeBudget {
  min: number | null;
  max: number | null;
  currency: string;
}

// Main GiftExchange entity
export interface GiftExchange {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  eventDate: Date;
  budget: GiftExchangeBudget | null;
  status: GiftExchangeStatus;
  participants: Record<string, GiftExchangeParticipant>;
  assignments: Record<string, string>; // giver userId -> giftee userId
  signupDeadline: Date | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// DTO version for Firestore storage
export interface GiftExchangeDTO {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  eventDate: FirestoreTimestamp;
  budget: GiftExchangeBudget | null;
  status: GiftExchangeStatus;
  participants: Record<string, GiftExchangeParticipantDTO>;
  assignments: Record<string, string>;
  signupDeadline: FirestoreTimestamp | null;
  createdBy: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

// Input for creating a new exchange
export interface CreateGiftExchangeInput {
  groupId: string;
  name: string;
  description?: string | null;
  eventDate: Date;
  budget?: GiftExchangeBudget | null;
  signupDeadline?: Date | null;
}

// Input for joining an exchange
export interface JoinGiftExchangeInput {
  userId: string;
  displayName: string;
  photoURL: string | null;
  wishlistId?: string | null;
}

// Factory function to create a new gift exchange
export const createGiftExchange = (
  input: CreateGiftExchangeInput,
  createdBy: string
): Omit<GiftExchange, "id" | "createdAt" | "updatedAt"> => ({
  groupId: input.groupId,
  name: input.name,
  description: input.description ?? null,
  eventDate: input.eventDate,
  budget: input.budget ?? null,
  status: "draft",
  participants: {},
  assignments: {},
  signupDeadline: input.signupDeadline ?? null,
  createdBy,
});

/**
 * Generate random assignments using Fisher-Yates shuffle
 * Each participant gives to exactly one other participant (no one gives to themselves)
 */
export const generateAssignments = (
  participantIds: string[]
): Record<string, string> => {
  if (participantIds.length < 2) {
    throw new Error("Need at least 2 participants to generate assignments");
  }

  // Create a copy of participant IDs for shuffling
  const shuffled = [...participantIds];

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Create circular assignments (each person gives to the next in shuffled order)
  const assignments: Record<string, string> = {};
  for (let i = 0; i < shuffled.length; i++) {
    const giver = shuffled[i];
    const giftee = shuffled[(i + 1) % shuffled.length];
    assignments[giver] = giftee;
  }

  return assignments;
};

/**
 * Get a participant's assignment (who they're giving to)
 */
export const getMyAssignment = (
  exchange: GiftExchange,
  userId: string
): GiftExchangeParticipant | null => {
  const gifteeId = exchange.assignments[userId];
  if (!gifteeId) return null;
  return exchange.participants[gifteeId] ?? null;
};

/**
 * Check if user is a participant
 */
export const isParticipant = (exchange: GiftExchange, userId: string): boolean => {
  return userId in exchange.participants;
};

/**
 * Check if user can manage the exchange (creator or group admin)
 */
export const canManageExchange = (
  exchange: GiftExchange,
  userId: string,
  isGroupAdmin: boolean
): boolean => {
  return exchange.createdBy === userId || isGroupAdmin;
};

// Status configuration for UI display
export const EXCHANGE_STATUS_CONFIG: Record<
  GiftExchangeStatus,
  { label: string; color: string; bgColor: string }
> = {
  draft: {
    label: "Draft",
    color: "#6b7280",
    bgColor: "#f3f4f6",
  },
  signup: {
    label: "Open for Signup",
    color: "#22c55e",
    bgColor: "#dcfce7",
  },
  assigned: {
    label: "Names Drawn",
    color: "#a855f7",
    bgColor: "#f3e8ff",
  },
  revealed: {
    label: "Revealed",
    color: "#3b82f6",
    bgColor: "#dbeafe",
  },
  completed: {
    label: "Completed",
    color: "#6b7280",
    bgColor: "#f3f4f6",
  },
};
