import type { FirestoreTimestamp } from "@/types";

export type MoneyGiftStatus = "pending" | "confirmed";

export interface MoneyGift {
  id: string;
  wishlistOwnerId: string;
  itemId: string;
  contributorId: string;
  contributorName: string;
  amount: number;
  currency: string;
  message: string | null;
  isAnonymousToOwner: boolean;
  createdAt: Date;
  status: MoneyGiftStatus;
}

export interface MoneyGiftDTO {
  id: string;
  wishlistOwnerId: string;
  itemId: string;
  contributorId: string;
  contributorName: string;
  amount: number;
  currency: string;
  message: string | null;
  isAnonymousToOwner: boolean;
  createdAt: FirestoreTimestamp;
  status: MoneyGiftStatus;
}

export interface CreateMoneyGiftInput {
  wishlistOwnerId: string;
  itemId: string;
  contributorId: string;
  contributorName: string;
  amount: number;
  currency: string;
  message?: string | null;
  isAnonymousToOwner?: boolean;
}

export const createMoneyGift = (
  input: CreateMoneyGiftInput
): Omit<MoneyGift, "id" | "createdAt"> => ({
  wishlistOwnerId: input.wishlistOwnerId,
  itemId: input.itemId,
  contributorId: input.contributorId,
  contributorName: input.contributorName,
  amount: input.amount,
  currency: input.currency,
  message: input.message ?? null,
  isAnonymousToOwner: input.isAnonymousToOwner ?? false,
  status: "confirmed",
});

// Aggregate money gifts for an item (what the owner sees - just total)
export interface MoneyGiftAggregate {
  itemId: string;
  totalAmount: number;
  currency: string;
  contributorCount: number;
}

// What other viewers see (full details of who contributed)
export interface MoneyGiftDetail extends MoneyGift {
  // All fields visible to other viewers
}
