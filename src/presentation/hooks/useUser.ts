import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { User, UserSettings } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch current user profile
export const useCurrentUser = () => {
  const { firebaseUser, setUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.USER, firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return null;
      const user = await UserRepository.getById(firebaseUser.uid);
      if (user) setUser(user);
      return user;
    },
    enabled: !!firebaseUser?.uid,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Fetch user by ID
export const useUser = (userId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.USER, userId],
    queryFn: async () => {
      if (!userId) return null;
      return UserRepository.getById(userId);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
};

// Fetch user by share code
export const useUserByShareCode = (shareCode: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.USER, "shareCode", shareCode],
    queryFn: async () => {
      if (!shareCode) return null;
      return UserRepository.getByShareCode(shareCode);
    },
    enabled: !!shareCode,
    staleTime: 5 * 60 * 1000,
  });
};

// Update user profile
export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, setUser } = useAuthStore();

  return useMutation({
    mutationFn: async (updates: Partial<User>) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await UserRepository.update(firebaseUser.uid, updates);
      return UserRepository.getById(firebaseUser.uid);
    },
    onSuccess: (user) => {
      if (user) {
        setUser(user);
        queryClient.setQueryData([QUERY_KEYS.USER, user.uid], user);
      }
    },
  });
};

// Update user settings
export const useUpdateUserSettings = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, setUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (settings: Partial<UserSettings>) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await UserRepository.updateSettings(firebaseUser.uid, settings);
      return UserRepository.getById(firebaseUser.uid);
    },
    onSuccess: (updatedUser) => {
      if (updatedUser) {
        setUser(updatedUser);
        queryClient.setQueryData([QUERY_KEYS.USER, updatedUser.uid], updatedUser);
      }
    },
  });
};

// Complete onboarding
export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, setUser } = useAuthStore();

  return useMutation({
    mutationFn: async () => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await UserRepository.completeOnboarding(firebaseUser.uid);
      return UserRepository.getById(firebaseUser.uid);
    },
    onSuccess: (user) => {
      if (user) {
        setUser(user);
        queryClient.setQueryData([QUERY_KEYS.USER, user.uid], user);
      }
    },
  });
};

// Add push token
export const useAddPushToken = () => {
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (token: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await UserRepository.addExpoPushToken(firebaseUser.uid, token);
    },
  });
};

// Search users
export const useSearchUsers = (searchTerm: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.USER, "search", searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 3) return [];
      return UserRepository.searchUsers(searchTerm);
    },
    enabled: searchTerm.length >= 3,
    staleTime: 30 * 1000, // 30 seconds
  });
};
