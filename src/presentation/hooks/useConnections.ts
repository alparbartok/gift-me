import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ConnectionRepository, UserRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { Connection, ConnectionUserInfo } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch all connections (accepted only)
export const useConnections = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTIONS, firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return ConnectionRepository.getAcceptedConnections(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Fetch all connections including pending
export const useAllConnections = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTIONS, "all", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return ConnectionRepository.getConnections(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Fetch pending requests (incoming)
export const usePendingRequests = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTION_REQUESTS, "pending", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return ConnectionRepository.getPendingRequests(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Fetch sent requests (outgoing)
export const useSentRequests = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTION_REQUESTS, "sent", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return ConnectionRepository.getSentRequests(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Check if connected with a specific user
export const useIsConnected = (otherUserId: string | undefined) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTIONS, "check", firebaseUser?.uid, otherUserId],
    queryFn: async () => {
      if (!firebaseUser?.uid || !otherUserId) return false;
      return ConnectionRepository.areConnected(firebaseUser.uid, otherUserId);
    },
    enabled: !!firebaseUser?.uid && !!otherUserId,
  });
};

// Get connection with a specific user
export const useConnection = (otherUserId: string | undefined) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.CONNECTIONS, "single", firebaseUser?.uid, otherUserId],
    queryFn: async () => {
      if (!firebaseUser?.uid || !otherUserId) return null;
      return ConnectionRepository.getConnection(firebaseUser.uid, otherUserId);
    },
    enabled: !!firebaseUser?.uid && !!otherUserId,
  });
};

// Subscribe to connections (real-time)
export const useConnectionsSubscription = () => {
  const { firebaseUser } = useAuthStore();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setConnections([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = ConnectionRepository.subscribeToConnections(
      firebaseUser.uid,
      (newConnections) => {
        setConnections(newConnections.filter((c) => c.status === "accepted"));
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [firebaseUser?.uid]);

  return { connections, isLoading };
};

// Subscribe to pending requests (real-time)
export const usePendingRequestsSubscription = () => {
  const { firebaseUser } = useAuthStore();
  const [requests, setRequests] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setRequests([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = ConnectionRepository.subscribeToPendingRequests(
      firebaseUser.uid,
      (newRequests) => {
        setRequests(newRequests);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [firebaseUser?.uid]);

  return { requests, isLoading };
};

// Send connection request
export const useSendConnectionRequest = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      if (!firebaseUser?.uid || !user) throw new Error("Not authenticated");

      // Get target user info
      const targetUser = await UserRepository.getById(targetUserId);
      if (!targetUser) throw new Error("User not found");

      const initiatorInfo: ConnectionUserInfo = {
        displayName: user.displayName,
        photoURL: user.photoURL,
        birthday: user.birthday,
      };

      const targetInfo: ConnectionUserInfo = {
        displayName: targetUser.displayName,
        photoURL: targetUser.photoURL,
        birthday: targetUser.birthday,
      };

      return ConnectionRepository.sendRequest({
        initiatorId: firebaseUser.uid,
        initiatorInfo,
        targetId: targetUserId,
        targetInfo,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTION_REQUESTS] });
    },
  });
};

// Send connection request by share code
export const useSendRequestByShareCode = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (shareCode: string) => {
      if (!firebaseUser?.uid || !user) throw new Error("Not authenticated");

      // Find user by share code
      const targetUser = await UserRepository.getByShareCode(shareCode);
      if (!targetUser) throw new Error("Invalid share code");

      // Can't add yourself
      if (targetUser.uid === firebaseUser.uid) {
        throw new Error("You cannot add yourself");
      }

      // Check if already connected
      const existing = await ConnectionRepository.getConnection(
        firebaseUser.uid,
        targetUser.uid
      );
      if (existing) {
        if (existing.status === "accepted") {
          throw new Error("Already connected with this user");
        } else if (existing.status === "pending") {
          throw new Error("Connection request already sent");
        }
      }

      const initiatorInfo: ConnectionUserInfo = {
        displayName: user.displayName,
        photoURL: user.photoURL,
        birthday: user.birthday,
      };

      const targetInfo: ConnectionUserInfo = {
        displayName: targetUser.displayName,
        photoURL: targetUser.photoURL,
        birthday: targetUser.birthday,
      };

      return ConnectionRepository.sendRequest({
        initiatorId: firebaseUser.uid,
        initiatorInfo,
        targetId: targetUser.uid,
        targetInfo,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTION_REQUESTS] });
    },
  });
};

// Accept connection request
export const useAcceptRequest = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await ConnectionRepository.acceptRequest(firebaseUser.uid, otherUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTION_REQUESTS] });
    },
  });
};

// Reject connection request
export const useRejectRequest = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await ConnectionRepository.rejectRequest(firebaseUser.uid, otherUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTION_REQUESTS] });
    },
  });
};

// Remove connection
export const useRemoveConnection = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await ConnectionRepository.removeConnection(firebaseUser.uid, otherUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
    },
  });
};

// Block user
export const useBlockUser = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await ConnectionRepository.blockConnection(firebaseUser.uid, otherUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CONNECTIONS] });
    },
  });
};

// Helper to get other user from connection
export const useOtherUserFromConnection = (connection: Connection | null) => {
  const { firebaseUser } = useAuthStore();

  if (!connection || !firebaseUser?.uid) {
    return { otherId: null, otherInfo: null };
  }

  const otherId = ConnectionRepository.getOtherUserId(connection, firebaseUser.uid);
  const otherInfo = ConnectionRepository.getOtherUserInfo(connection, firebaseUser.uid);

  return { otherId, otherInfo };
};
