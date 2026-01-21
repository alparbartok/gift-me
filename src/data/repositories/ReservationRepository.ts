import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { reservationConverter } from "../datasources/firebase/converters";
import type {
  Reservation,
  ReservationStatus,
  CreateReservationInput,
} from "@/src/domain/entities";
import { generateReservationId } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

const reservationsRef = collection(firestore, COLLECTIONS.RESERVATIONS).withConverter(
  reservationConverter
);

export const ReservationRepository = {
  // Get reservations for a wishlist owner (only non-owners can call this via security rules)
  // This is used when viewing someone else's wishlist
  async getReservationsForOwner(
    wishlistOwnerId: string,
    viewerId: string
  ): Promise<Reservation[]> {
    // Security rules prevent the owner from reading these
    // Only connections and the reserver themselves can read
    if (wishlistOwnerId === viewerId) {
      // Owner can't see reservations - return empty
      return [];
    }

    const q = query(reservationsRef, where("wishlistOwnerId", "==", wishlistOwnerId));

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get reservations made by a specific user
  async getReservationsByUser(userId: string): Promise<Reservation[]> {
    const q = query(reservationsRef, where("reservedBy", "==", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get a specific reservation
  async getReservation(
    wishlistOwnerId: string,
    itemId: string,
    reserverId: string
  ): Promise<Reservation | null> {
    const id = generateReservationId(wishlistOwnerId, itemId, reserverId);
    const docRef = doc(reservationsRef, id);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Check if an item is reserved (for non-owners viewing a wishlist)
  async isItemReserved(
    wishlistOwnerId: string,
    itemId: string,
    viewerId: string
  ): Promise<{ isReserved: boolean; reservation: Reservation | null }> {
    // Owner shouldn't be able to check this
    if (wishlistOwnerId === viewerId) {
      return { isReserved: false, reservation: null };
    }

    const q = query(
      reservationsRef,
      where("wishlistOwnerId", "==", wishlistOwnerId),
      where("itemId", "==", itemId),
      where("status", "in", ["reserved", "purchased"])
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return { isReserved: false, reservation: null };
    }

    return { isReserved: true, reservation: snapshot.docs[0].data() };
  },

  // Create a reservation
  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    const id = generateReservationId(
      input.wishlistOwnerId,
      input.itemId,
      input.reservedBy
    );

    const now = new Date();
    const reservation: Reservation = {
      id,
      wishlistOwnerId: input.wishlistOwnerId,
      itemId: input.itemId,
      reservedBy: input.reservedBy,
      reservedByName: input.reservedByName,
      reservedByPhotoURL: input.reservedByPhotoURL ?? null,
      reservedAt: now,
      status: "reserved",
      notes: input.notes ?? null,
    };

    const docRef = doc(reservationsRef, id);
    await setDoc(docRef, reservation);

    return reservation;
  },

  // Update reservation status
  async updateStatus(
    wishlistOwnerId: string,
    itemId: string,
    reserverId: string,
    status: ReservationStatus
  ): Promise<void> {
    const id = generateReservationId(wishlistOwnerId, itemId, reserverId);
    const docRef = doc(reservationsRef, id);
    await updateDoc(docRef, { status });
  },

  // Mark as purchased
  async markAsPurchased(
    wishlistOwnerId: string,
    itemId: string,
    reserverId: string
  ): Promise<void> {
    await this.updateStatus(wishlistOwnerId, itemId, reserverId, "purchased");
  },

  // Cancel reservation
  async cancelReservation(
    wishlistOwnerId: string,
    itemId: string,
    reserverId: string
  ): Promise<void> {
    const id = generateReservationId(wishlistOwnerId, itemId, reserverId);
    const docRef = doc(reservationsRef, id);
    await deleteDoc(docRef);
  },

  // Subscribe to reservations for a wishlist (for non-owners)
  subscribeToReservationsForOwner(
    wishlistOwnerId: string,
    viewerId: string,
    callback: (reservations: Reservation[]) => void
  ): Unsubscribe {
    // Owner can't subscribe - return empty unsubscribe
    if (wishlistOwnerId === viewerId) {
      callback([]);
      return () => {};
    }

    const q = query(reservationsRef, where("wishlistOwnerId", "==", wishlistOwnerId));

    return onSnapshot(q, (snapshot) => {
      const reservations = snapshot.docs.map((doc) => doc.data());
      callback(reservations);
    });
  },

  // Subscribe to user's own reservations (what they've reserved on others' lists)
  subscribeToUserReservations(
    userId: string,
    callback: (reservations: Reservation[]) => void
  ): Unsubscribe {
    const q = query(reservationsRef, where("reservedBy", "==", userId));

    return onSnapshot(q, (snapshot) => {
      const reservations = snapshot.docs.map((doc) => doc.data());
      callback(reservations);
    });
  },

  // Get reservation for a specific item (used when owner marks item as received)
  // Note: This may fail if security rules block owner access to reservations
  // For the reveal feature, we need to temporarily allow this read
  async getReservationForItem(
    wishlistOwnerId: string,
    itemId: string
  ): Promise<Reservation | null> {
    try {
      const q = query(
        reservationsRef,
        where("wishlistOwnerId", "==", wishlistOwnerId),
        where("itemId", "==", itemId)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      // Return the first reservation (usually there's only one per item)
      return snapshot.docs[0].data();
    } catch (error) {
      // Security rules may block this - return null
      console.log("Could not fetch reservation (likely blocked by security rules):", error);
      return null;
    }
  },
};
