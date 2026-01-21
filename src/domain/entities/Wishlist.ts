import type { FirestoreTimestamp } from "@/types";
import type { WishlistEvent, WishlistEventDTO } from "./Event";

export interface Wishlist {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  surpriseMode: boolean; // When true, owner cannot see reservations/contributions until gift is received
  event: WishlistEvent | null; // Optional event linked to this wishlist
  createdAt: Date;
  updatedAt: Date;
}

export interface WishlistDTO {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  surpriseMode: boolean;
  event: WishlistEventDTO | null;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface CreateWishlistInput {
  userId: string;
  name: string;
  description?: string | null;
  isDefault?: boolean;
  surpriseMode?: boolean;
  event?: WishlistEvent | null;
}

export const createWishlist = (
  input: CreateWishlistInput
): Omit<Wishlist, "id" | "createdAt" | "updatedAt"> => ({
  userId: input.userId,
  name: input.name,
  description: input.description ?? null,
  isDefault: input.isDefault ?? false,
  surpriseMode: input.surpriseMode ?? true, // Default to true for surprise mode
  event: input.event ?? null,
});
