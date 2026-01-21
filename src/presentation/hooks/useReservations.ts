import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ReservationRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { Reservation, CreateReservationInput } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch reservations for a wishlist owner (only visible to non-owners)
// This is the key hook for viewing someone else's wishlist with reservation info
export const useReservationsForWishlist = (wishlistOwnerId: string | undefined) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.RESERVATIONS, "forOwner", wishlistOwnerId],
    queryFn: async () => {
      if (!wishlistOwnerId || !firebaseUser?.uid) return [];

      // If viewing own wishlist, return empty (owner can't see reservations)
      if (wishlistOwnerId === firebaseUser.uid) {
        return [];
      }

      return ReservationRepository.getReservationsForOwner(
        wishlistOwnerId,
        firebaseUser.uid
      );
    },
    enabled: !!wishlistOwnerId && !!firebaseUser?.uid,
  });
};

// Fetch my reservations (what I've reserved on others' lists)
export const useMyReservations = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.RESERVATIONS, "mine", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return ReservationRepository.getReservationsByUser(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Check if an item is reserved (for non-owners)
export const useIsItemReserved = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined
) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.RESERVATIONS, "item", wishlistOwnerId, itemId],
    queryFn: async () => {
      if (!wishlistOwnerId || !itemId || !firebaseUser?.uid) {
        return { isReserved: false, reservation: null };
      }

      return ReservationRepository.isItemReserved(
        wishlistOwnerId,
        itemId,
        firebaseUser.uid
      );
    },
    enabled: !!wishlistOwnerId && !!itemId && !!firebaseUser?.uid,
  });
};

// Subscribe to reservations for a wishlist (real-time)
export const useReservationsSubscription = (wishlistOwnerId: string | undefined) => {
  const { firebaseUser } = useAuthStore();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!wishlistOwnerId || !firebaseUser?.uid) {
      setReservations([]);
      setIsLoading(false);
      return;
    }

    // If viewing own wishlist, return empty
    if (wishlistOwnerId === firebaseUser.uid) {
      setReservations([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = ReservationRepository.subscribeToReservationsForOwner(
      wishlistOwnerId,
      firebaseUser.uid,
      (newReservations) => {
        setReservations(newReservations);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [wishlistOwnerId, firebaseUser?.uid]);

  return { reservations, isLoading };
};

// Create a reservation
export const useCreateReservation = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (
      input: Omit<CreateReservationInput, "reservedBy" | "reservedByName" | "reservedByPhotoURL">
    ) => {
      if (!firebaseUser?.uid || !user) throw new Error("Not authenticated");

      return ReservationRepository.createReservation({
        ...input,
        reservedBy: firebaseUser.uid,
        reservedByName: user.displayName,
        reservedByPhotoURL: user.photoURL,
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "forOwner", variables.wishlistOwnerId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "mine"],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "item", variables.wishlistOwnerId, variables.itemId],
      });
    },
  });
};

// Mark reservation as purchased
export const useMarkAsPurchased = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      wishlistOwnerId,
      itemId,
    }: {
      wishlistOwnerId: string;
      itemId: string;
    }) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");

      await ReservationRepository.markAsPurchased(
        wishlistOwnerId,
        itemId,
        firebaseUser.uid
      );
    },
    onSuccess: (_, { wishlistOwnerId, itemId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "forOwner", wishlistOwnerId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "mine"],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "item", wishlistOwnerId, itemId],
      });
    },
  });
};

// Cancel a reservation
export const useCancelReservation = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      wishlistOwnerId,
      itemId,
    }: {
      wishlistOwnerId: string;
      itemId: string;
    }) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");

      await ReservationRepository.cancelReservation(
        wishlistOwnerId,
        itemId,
        firebaseUser.uid
      );
    },
    onSuccess: (_, { wishlistOwnerId, itemId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "forOwner", wishlistOwnerId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "mine"],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.RESERVATIONS, "item", wishlistOwnerId, itemId],
      });
    },
  });
};

// Helper hook to get reservation status for an item
export const useItemReservationStatus = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined
) => {
  const { firebaseUser } = useAuthStore();
  const { data: reservationData, isLoading } = useIsItemReserved(wishlistOwnerId, itemId);

  // Determine if current user is the one who reserved
  const isReservedByMe =
    reservationData?.reservation?.reservedBy === firebaseUser?.uid;

  // Determine if current user is the wishlist owner (shouldn't see reservations)
  const isOwner = wishlistOwnerId === firebaseUser?.uid;

  return {
    isReserved: reservationData?.isReserved ?? false,
    reservation: reservationData?.reservation ?? null,
    isReservedByMe,
    isOwner,
    isLoading,
    // Visibility flag - if false, don't show any reservation info
    shouldShowReservationStatus: !isOwner && !!wishlistOwnerId,
  };
};
