import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MoneyGiftRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { MoneyGift, CreateMoneyGiftInput, MoneyGiftAggregate } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch contributions for an item (detailed - for non-owners)
export const useContributionsForItem = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined
) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: ["moneyGifts", "forItem", wishlistOwnerId, itemId],
    queryFn: async () => {
      if (!wishlistOwnerId || !itemId || !firebaseUser?.uid) return [];
      return MoneyGiftRepository.getContributionsForItem(
        wishlistOwnerId,
        itemId,
        firebaseUser.uid
      );
    },
    enabled: !!wishlistOwnerId && !!itemId && !!firebaseUser?.uid,
  });
};

// Fetch aggregate for an item (for owner - just totals)
export const useMoneyGiftAggregate = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined
) => {
  return useQuery({
    queryKey: ["moneyGifts", "aggregate", wishlistOwnerId, itemId],
    queryFn: async () => {
      if (!wishlistOwnerId || !itemId) {
        return { itemId: "", totalAmount: 0, currency: "USD", contributorCount: 0 };
      }
      return MoneyGiftRepository.getAggregateForItem(wishlistOwnerId, itemId);
    },
    enabled: !!wishlistOwnerId && !!itemId,
  });
};

// Fetch my contributions
export const useMyContributions = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: ["moneyGifts", "mine", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return MoneyGiftRepository.getContributionsByUser(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Subscribe to contributions for an item (real-time)
export const useContributionsSubscription = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined
) => {
  const [contributions, setContributions] = useState<MoneyGift[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!wishlistOwnerId || !itemId) {
      setContributions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = MoneyGiftRepository.subscribeToContributionsForItem(
      wishlistOwnerId,
      itemId,
      (newContributions) => {
        setContributions(newContributions);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [wishlistOwnerId, itemId]);

  return { contributions, isLoading };
};

// Create contribution
export const useCreateContribution = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (
      input: Omit<CreateMoneyGiftInput, "contributorId" | "contributorName">
    ) => {
      if (!firebaseUser?.uid || !user) throw new Error("Not authenticated");

      return MoneyGiftRepository.createContribution({
        ...input,
        contributorId: firebaseUser.uid,
        contributorName: user.displayName,
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "forItem", variables.wishlistOwnerId, variables.itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "aggregate", variables.wishlistOwnerId, variables.itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "mine"],
      });
    },
  });
};

// Update contribution
export const useUpdateContribution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      giftId,
      amount,
    }: {
      giftId: string;
      amount: number;
      wishlistOwnerId: string;
      itemId: string;
    }) => {
      await MoneyGiftRepository.updateAmount(giftId, amount);
    },
    onSuccess: (_, { wishlistOwnerId, itemId }) => {
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "forItem", wishlistOwnerId, itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "aggregate", wishlistOwnerId, itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "mine"],
      });
    },
  });
};

// Delete contribution
export const useDeleteContribution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      giftId,
    }: {
      giftId: string;
      wishlistOwnerId: string;
      itemId: string;
    }) => {
      await MoneyGiftRepository.deleteContribution(giftId);
    },
    onSuccess: (_, { wishlistOwnerId, itemId }) => {
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "forItem", wishlistOwnerId, itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "aggregate", wishlistOwnerId, itemId],
      });
      queryClient.invalidateQueries({
        queryKey: ["moneyGifts", "mine"],
      });
    },
  });
};

// Get progress for a money gift item
export const useMoneyGiftProgress = (
  wishlistOwnerId: string | undefined,
  itemId: string | undefined,
  targetAmount: number | null
) => {
  const { data: aggregate, isLoading } = useMoneyGiftAggregate(wishlistOwnerId, itemId);

  const totalContributed = aggregate?.totalAmount ?? 0;
  const target = targetAmount ?? 0;
  const percentage = target > 0 ? Math.min(100, Math.round((totalContributed / target) * 100)) : 100;
  const remaining = Math.max(0, target - totalContributed);
  const isComplete = target > 0 && totalContributed >= target;

  return {
    totalContributed,
    targetAmount: target,
    percentage,
    remaining,
    isComplete,
    contributorCount: aggregate?.contributorCount ?? 0,
    currency: aggregate?.currency ?? "USD",
    isLoading,
  };
};
