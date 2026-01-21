import type { FirestoreTimestamp } from "@/types";

export type ReservationStatus = "reserved" | "purchased" | "cancelled";

export interface Reservation {
  id: string;
  wishlistOwnerId: string;
  itemId: string;
  reservedBy: string;
  reservedByName: string;
  reservedByPhotoURL: string | null;
  reservedAt: Date;
  status: ReservationStatus;
  notes: string | null;
}

export interface ReservationDTO {
  id: string;
  wishlistOwnerId: string;
  itemId: string;
  reservedBy: string;
  reservedByName: string;
  reservedByPhotoURL: string | null;
  reservedAt: FirestoreTimestamp;
  status: ReservationStatus;
  notes: string | null;
}

export interface CreateReservationInput {
  wishlistOwnerId: string;
  itemId: string;
  reservedBy: string;
  reservedByName: string;
  reservedByPhotoURL?: string | null;
  notes?: string | null;
}

export const createReservation = (
  input: CreateReservationInput
): Omit<Reservation, "id" | "reservedAt"> => ({
  wishlistOwnerId: input.wishlistOwnerId,
  itemId: input.itemId,
  reservedBy: input.reservedBy,
  reservedByName: input.reservedByName,
  reservedByPhotoURL: input.reservedByPhotoURL ?? null,
  status: "reserved",
  notes: input.notes ?? null,
});

// Generate a deterministic reservation ID
export const generateReservationId = (
  wishlistOwnerId: string,
  itemId: string,
  reserverId: string
): string => `${wishlistOwnerId}_${itemId}_${reserverId}`;
