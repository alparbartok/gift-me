import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { WishlistRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type {
  WishlistItem,
  CreateWishlistItemInput,
  ItemStatus,
} from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch current user's wishlist items
export const useMyWishlist = (status?: ItemStatus) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid, status],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return status
        ? WishlistRepository.getItems(firebaseUser.uid, status)
        : WishlistRepository.getActiveItems(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Fetch another user's wishlist items (gets their default wishlist)
export const useUserWishlist = (userId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.WISHLIST, "user", userId],
    queryFn: async () => {
      if (!userId) return [];
      // First get the user's default wishlist
      const wishlist = await WishlistRepository.getDefaultWishlist(userId);
      if (!wishlist) return [];
      // Then get active items from that wishlist
      return WishlistRepository.getActiveItems(wishlist.id);
    },
    enabled: !!userId,
  });
};

// Fetch single wishlist item
export const useWishlistItem = (userId: string | undefined, itemId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.WISHLIST_ITEM, userId, itemId],
    queryFn: async () => {
      if (!userId || !itemId) return null;
      return WishlistRepository.getItem(userId, itemId);
    },
    enabled: !!userId && !!itemId,
  });
};

// Subscribe to wishlist changes (real-time)
export const useWishlistSubscription = (userId: string | undefined, status?: ItemStatus) => {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = WishlistRepository.subscribeToItems(
      userId,
      (newItems) => {
        setItems(newItems);
        setIsLoading(false);
      },
      status
    );

    return unsubscribe;
  }, [userId, status]);

  return { items, isLoading };
};

// Create wishlist item
export const useCreateWishlistItem = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (input: CreateWishlistItemInput) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      return WishlistRepository.createItem(firebaseUser.uid, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
    },
  });
};

// Update wishlist item
export const useUpdateWishlistItem = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      itemId,
      updates,
    }: {
      itemId: string;
      updates: Partial<Omit<WishlistItem, "id" | "createdAt">>;
    }) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await WishlistRepository.updateItem(firebaseUser.uid, itemId, updates);
    },
    onSuccess: (_, { itemId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST_ITEM, firebaseUser?.uid, itemId],
      });
    },
  });
};

// Delete wishlist item
export const useDeleteWishlistItem = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (itemId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await WishlistRepository.deleteItem(firebaseUser.uid, itemId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
    },
  });
};

// Archive wishlist item
export const useArchiveWishlistItem = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (itemId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await WishlistRepository.archiveItem(firebaseUser.uid, itemId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
    },
  });
};

// Restore archived item
export const useRestoreWishlistItem = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (itemId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await WishlistRepository.restoreItem(firebaseUser.uid, itemId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
    },
  });
};

// Update item priority
export const useUpdateItemPriority = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async ({ itemId, priority }: { itemId: string; priority: number }) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await WishlistRepository.updatePriority(firebaseUser.uid, itemId, priority);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.WISHLIST, firebaseUser?.uid],
      });
    },
  });
};
