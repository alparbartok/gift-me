import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { GiftExchangeRepository } from "@/src/data/repositories/GiftExchangeRepository";
import { QUERY_KEYS } from "@/config/constants";
import type {
  GiftExchange,
  CreateGiftExchangeInput,
  JoinGiftExchangeInput,
  GiftExchangeParticipant,
  getMyAssignment,
} from "@/src/domain/entities";

// Query for all exchanges in a group
export function useGiftExchanges(groupId: string | undefined) {
  return useQuery({
    queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
    queryFn: () => GiftExchangeRepository.getExchanges(groupId!),
    enabled: !!groupId,
  });
}

// Query for a single exchange
export function useGiftExchange(groupId: string | undefined, exchangeId: string | undefined) {
  return useQuery({
    queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
    queryFn: () => GiftExchangeRepository.getExchange(groupId!, exchangeId!),
    enabled: !!groupId && !!exchangeId,
  });
}

// Real-time subscription to all exchanges in a group
export function useGiftExchangesRealtime(groupId: string | undefined) {
  const [exchanges, setExchanges] = useState<GiftExchange[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!groupId) {
      setExchanges([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = GiftExchangeRepository.subscribeToExchanges(
      groupId,
      (receivedExchanges) => {
        setExchanges(receivedExchanges);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [groupId]);

  return { data: exchanges, isLoading, error };
}

// Real-time subscription to a single exchange
export function useGiftExchangeRealtime(groupId: string | undefined, exchangeId: string | undefined) {
  const [exchange, setExchange] = useState<GiftExchange | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!groupId || !exchangeId) {
      setExchange(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = GiftExchangeRepository.subscribeToExchange(
      groupId,
      exchangeId,
      (receivedExchange) => {
        setExchange(receivedExchange);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [groupId, exchangeId]);

  return { data: exchange, isLoading, error };
}

// Mutation to create an exchange
export function useCreateGiftExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      creatorId,
      creatorInfo,
      input,
    }: {
      creatorId: string;
      creatorInfo: Omit<JoinGiftExchangeInput, "userId">;
      input: CreateGiftExchangeInput;
    }) => GiftExchangeRepository.createExchange(creatorId, creatorInfo, input),
    onSuccess: (exchange) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, exchange.groupId],
      });
    },
  });
}

// Mutation to update exchange details
export function useUpdateGiftExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      groupId,
      exchangeId,
      updates,
    }: {
      groupId: string;
      exchangeId: string;
      updates: Partial<Pick<GiftExchange, "name" | "description" | "eventDate" | "budget" | "signupDeadline">>;
    }) => GiftExchangeRepository.updateExchange(groupId, exchangeId, updates),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to open signup
export function useOpenSignup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, exchangeId }: { groupId: string; exchangeId: string }) =>
      GiftExchangeRepository.openSignup(groupId, exchangeId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to join an exchange
export function useJoinGiftExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      groupId,
      exchangeId,
      input,
    }: {
      groupId: string;
      exchangeId: string;
      input: JoinGiftExchangeInput;
    }) => GiftExchangeRepository.joinExchange(groupId, exchangeId, input),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to leave an exchange
export function useLeaveGiftExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      groupId,
      exchangeId,
      userId,
    }: {
      groupId: string;
      exchangeId: string;
      userId: string;
    }) => GiftExchangeRepository.leaveExchange(groupId, exchangeId, userId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to link a wishlist to participant's entry
export function useLinkWishlistToExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      groupId,
      exchangeId,
      userId,
      wishlistId,
    }: {
      groupId: string;
      exchangeId: string;
      userId: string;
      wishlistId: string | null;
    }) => GiftExchangeRepository.linkWishlist(groupId, exchangeId, userId, wishlistId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to generate assignments (draw names)
export function useGenerateAssignments() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, exchangeId }: { groupId: string; exchangeId: string }) =>
      GiftExchangeRepository.generateAssignments(groupId, exchangeId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to reveal assignments
export function useRevealAssignments() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, exchangeId }: { groupId: string; exchangeId: string }) =>
      GiftExchangeRepository.revealAssignments(groupId, exchangeId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to complete an exchange
export function useCompleteExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, exchangeId }: { groupId: string; exchangeId: string }) =>
      GiftExchangeRepository.completeExchange(groupId, exchangeId),
    onSuccess: (_, { groupId, exchangeId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGE, groupId, exchangeId],
      });
    },
  });
}

// Mutation to delete an exchange
export function useDeleteGiftExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, exchangeId }: { groupId: string; exchangeId: string }) =>
      GiftExchangeRepository.deleteExchange(groupId, exchangeId),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GIFT_EXCHANGES, groupId],
      });
    },
  });
}

// Hook to get current user's assignment from an exchange
export function useMyAssignment(
  exchange: GiftExchange | null | undefined,
  userId: string | undefined
): GiftExchangeParticipant | null {
  return useMemo(() => {
    if (!exchange || !userId) return null;

    // Must be in revealed or completed status to see assignment
    if (exchange.status !== "revealed" && exchange.status !== "completed") {
      return null;
    }

    const gifteeId = exchange.assignments[userId];
    if (!gifteeId) return null;

    return exchange.participants[gifteeId] ?? null;
  }, [exchange, userId]);
}

// Hook to check if user is a participant
export function useIsParticipant(
  exchange: GiftExchange | null | undefined,
  userId: string | undefined
): boolean {
  return useMemo(() => {
    if (!exchange || !userId) return false;
    return userId in exchange.participants;
  }, [exchange, userId]);
}

// Hook to check if user can manage the exchange
export function useCanManageExchange(
  exchange: GiftExchange | null | undefined,
  userId: string | undefined,
  isGroupAdmin: boolean
): boolean {
  return useMemo(() => {
    if (!exchange || !userId) return false;
    return exchange.createdBy === userId || isGroupAdmin;
  }, [exchange, userId, isGroupAdmin]);
}

// Hook to get participant count
export function useParticipantCount(exchange: GiftExchange | null | undefined): number {
  return useMemo(() => {
    if (!exchange) return 0;
    return Object.keys(exchange.participants).length;
  }, [exchange]);
}
