import type { FirestoreTimestamp } from "@/types";

export type ThankYouReaction = "heart" | "star" | "party" | "hug";

export interface ThankYouNote {
  id: string;
  itemId: string;
  itemTitle: string;
  fromUserId: string; // Owner sending thanks
  fromUserName: string;
  fromUserPhotoURL: string | null;
  toUserId: string; // Giver receiving thanks
  message: string | null;
  reaction: ThankYouReaction | null;
  imageUrl: string | null;
  createdAt: Date;
}

export interface ThankYouNoteDTO {
  id: string;
  itemId: string;
  itemTitle: string;
  fromUserId: string;
  fromUserName: string;
  fromUserPhotoURL: string | null;
  toUserId: string;
  message: string | null;
  reaction: ThankYouReaction | null;
  imageUrl: string | null;
  createdAt: FirestoreTimestamp;
}

export interface CreateThankYouNoteInput {
  itemId: string;
  itemTitle: string;
  fromUserId: string;
  fromUserName: string;
  fromUserPhotoURL?: string | null;
  toUserId: string;
  message?: string | null;
  reaction?: ThankYouReaction | null;
  imageUrl?: string | null;
}

export const createThankYouNote = (
  input: CreateThankYouNoteInput
): Omit<ThankYouNote, "id" | "createdAt"> => ({
  itemId: input.itemId,
  itemTitle: input.itemTitle,
  fromUserId: input.fromUserId,
  fromUserName: input.fromUserName,
  fromUserPhotoURL: input.fromUserPhotoURL ?? null,
  toUserId: input.toUserId,
  message: input.message ?? null,
  reaction: input.reaction ?? null,
  imageUrl: input.imageUrl ?? null,
});

// Reaction emoji map for UI display
export const REACTION_EMOJIS: Record<ThankYouReaction, string> = {
  heart: "❤️",
  star: "⭐",
  party: "🎉",
  hug: "🤗",
};

// Reaction labels for accessibility
export const REACTION_LABELS: Record<ThankYouReaction, string> = {
  heart: "Love it",
  star: "Amazing",
  party: "Celebration",
  hug: "Grateful",
};
