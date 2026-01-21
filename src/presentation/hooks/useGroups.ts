import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { GroupRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { Group, GroupMemberInfo, GroupRole, CreateGroupInput } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Fetch all groups
export const useGroups = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.GROUPS, firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return GroupRepository.getGroups(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Fetch a single group
export const useGroup = (groupId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.GROUPS, "single", groupId],
    queryFn: async () => {
      if (!groupId) return null;
      return GroupRepository.getGroup(groupId);
    },
    enabled: !!groupId,
  });
};

// Fetch groups I own
export const useOwnedGroups = () => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.GROUPS, "owned", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return [];
      return GroupRepository.getOwnedGroups(firebaseUser.uid);
    },
    enabled: !!firebaseUser?.uid,
  });
};

// Subscribe to groups (real-time)
export const useGroupsSubscription = () => {
  const { firebaseUser } = useAuthStore();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setGroups([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = GroupRepository.subscribeToGroups(
      firebaseUser.uid,
      (newGroups) => {
        setGroups(newGroups);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [firebaseUser?.uid]);

  return { groups, isLoading };
};

// Subscribe to a single group (real-time)
export const useGroupSubscription = (groupId: string | undefined) => {
  const [group, setGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!groupId) {
      setGroup(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = GroupRepository.subscribeToGroup(groupId, (newGroup) => {
      setGroup(newGroup);
      setIsLoading(false);
    });

    return unsubscribe;
  }, [groupId]);

  return { group, isLoading };
};

// Create group
export const useCreateGroup = () => {
  const queryClient = useQueryClient();
  const { firebaseUser, user } = useAuthStore();

  return useMutation({
    mutationFn: async (
      input: Omit<CreateGroupInput, "creatorId" | "creatorInfo">
    ) => {
      if (!firebaseUser?.uid || !user) throw new Error("Not authenticated");

      return GroupRepository.createGroup({
        ...input,
        creatorId: firebaseUser.uid,
        creatorInfo: {
          displayName: user.displayName,
          photoURL: user.photoURL,
          birthday: user.birthday,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
    },
  });
};

// Update group
export const useUpdateGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      updates,
    }: {
      groupId: string;
      updates: Partial<Pick<Group, "name" | "description" | "iconName" | "color">>;
    }) => {
      await GroupRepository.updateGroup(groupId, updates);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GROUPS, "single", groupId],
      });
    },
  });
};

// Delete group
export const useDeleteGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      await GroupRepository.deleteGroup(groupId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
    },
  });
};

// Add member to group
export const useAddGroupMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      userId,
      memberInfo,
      role = "member",
    }: {
      groupId: string;
      userId: string;
      memberInfo: Omit<GroupMemberInfo, "role">;
      role?: GroupRole;
    }) => {
      await GroupRepository.addMember(groupId, userId, memberInfo, role);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GROUPS, "single", groupId],
      });
    },
  });
};

// Remove member from group
export const useRemoveGroupMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, userId }: { groupId: string; userId: string }) => {
      await GroupRepository.removeMember(groupId, userId);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GROUPS, "single", groupId],
      });
    },
  });
};

// Update member role
export const useUpdateMemberRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      userId,
      role,
    }: {
      groupId: string;
      userId: string;
      role: GroupRole;
    }) => {
      await GroupRepository.updateMemberRole(groupId, userId, role);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.GROUPS, "single", groupId],
      });
    },
  });
};

// Leave group (remove self)
export const useLeaveGroup = () => {
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuthStore();

  return useMutation({
    mutationFn: async (groupId: string) => {
      if (!firebaseUser?.uid) throw new Error("Not authenticated");
      await GroupRepository.removeMember(groupId, firebaseUser.uid);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.GROUPS] });
    },
  });
};

// Check if user is admin or owner
export const useIsGroupAdmin = (groupId: string | undefined) => {
  const { firebaseUser } = useAuthStore();

  return useQuery({
    queryKey: [QUERY_KEYS.GROUPS, "isAdmin", groupId, firebaseUser?.uid],
    queryFn: async () => {
      if (!groupId || !firebaseUser?.uid) return false;
      return GroupRepository.isAdminOrOwner(groupId, firebaseUser.uid);
    },
    enabled: !!groupId && !!firebaseUser?.uid,
  });
};

// Get group members
export const useGroupMembers = (groupId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.GROUPS, "members", groupId],
    queryFn: async () => {
      if (!groupId) return [];
      return GroupRepository.getMembers(groupId);
    },
    enabled: !!groupId,
  });
};

// Helper to check if current user is group owner
export const useIsGroupOwner = (group: Group | null) => {
  const { firebaseUser } = useAuthStore();

  if (!group || !firebaseUser?.uid) return false;
  return group.createdBy === firebaseUser.uid;
};
