import type { FirestoreTimestamp } from "@/types";

export interface PriceHint {
  min: number | null;
  max: number | null;
  exactPrice: number | null;
  currency: string;
}

export type ItemStatus = "active" | "archived" | "purchased" | "received";

export interface WishlistItem {
  id: string;
  wishlistId: string;
  title: string;
  description: string | null;
  shortNote: string | null;
  imageUrls: string[];
  externalLinks: string[];
  priceHint: PriceHint | null;
  priority: number;
  category: string | null;
  isMoneyGift: boolean;
  targetAmount: number | null;
  status: ItemStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface WishlistItemDTO {
  id: string;
  wishlistId: string;
  title: string;
  description: string | null;
  shortNote: string | null;
  imageUrls: string[];
  externalLinks: string[];
  priceHint: PriceHint | null;
  priority: number;
  category: string | null;
  isMoneyGift: boolean;
  targetAmount: number | null;
  status: ItemStatus;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface CreateWishlistItemInput {
  title: string;
  description?: string | null;
  shortNote?: string | null;
  imageUrls?: string[];
  externalLinks?: string[];
  priceHint?: PriceHint | null;
  priority?: number;
  category?: string | null;
  isMoneyGift?: boolean;
  targetAmount?: number | null;
}

export const createWishlistItem = (
  wishlistId: string,
  input: CreateWishlistItemInput
): Omit<WishlistItem, "id" | "createdAt" | "updatedAt"> => ({
  wishlistId,
  title: input.title,
  description: input.description ?? null,
  shortNote: input.shortNote ?? null,
  imageUrls: input.imageUrls ?? [],
  externalLinks: input.externalLinks ?? [],
  priceHint: input.priceHint ?? null,
  priority: input.priority ?? 1,
  category: input.category ?? null,
  isMoneyGift: input.isMoneyGift ?? false,
  targetAmount: input.targetAmount ?? null,
  status: "active",
});
