import { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  Share,
} from "react-native";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Edit2,
  Crown,
  Shield,
  User,
  UserMinus,
  UserPlus,
  Link2,
  Copy,
  Trash2,
  LogOut,
  ChevronRight,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import * as Clipboard from "expo-clipboard";

import { colors } from "@/config/theme";
import {
  useGroupSubscription,
  useRemoveGroupMember,
  useUpdateMemberRole,
  useDeleteGroup,
  useLeaveGroup,
} from "@/src/presentation/hooks/useGroups";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { GroupRole } from "@/src/domain/entities";

function getRoleIcon(role: string, size = 14) {
  switch (role) {
    case "owner":
      return <Crown size={size} color={colors.gold[500]} />;
    case "admin":
      return <Shield size={size} color={colors.plum[500]} />;
    default:
      return <User size={size} color={colors.neutral[400]} />;
  }
}

function getRoleLabel(role: string) {
  switch (role) {
    case "owner":
      return "Owner";
    case "admin":
      return "Admin";
    default:
      return "Member";
  }
}

export default function GroupSettingsScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();
  const { impact, notification } = useHaptics();

  const [isDeleting, setIsDeleting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // Fetch group data with real-time updates
  const { group, isLoading } = useGroupSubscription(groupId);

  // Mutations
  const removeMember = useRemoveGroupMember();
  const updateMemberRole = useUpdateMemberRole();
  const deleteGroup = useDeleteGroup();
  const leaveGroup = useLeaveGroup();

  const isOwner = firebaseUser?.uid === group?.createdBy;
  const isAdmin =
    group?.members[firebaseUser?.uid || ""]?.role === "owner" ||
    group?.members[firebaseUser?.uid || ""]?.role === "admin";

  const members = group
    ? Object.entries(group.members).map(([id, info]) => ({
        id,
        ...info,
      }))
    : [];

  // Generate invite link
  const inviteLink = `giftme://join/${groupId}`;

  const handleEditGroup = () => {
    impact("light");
    router.push(`/(main)/(groups)/edit/${groupId}`);
  };

  const handleCopyInviteLink = async () => {
    await Clipboard.setStringAsync(inviteLink);
    notification("success");
    Alert.alert("Copied!", "Invite link copied to clipboard");
  };

  const handleShareInviteLink = async () => {
    try {
      await Share.share({
        message: `Join my group "${group?.name}" on Gift Me!\n\n${inviteLink}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleRemoveMember = useCallback(
    (memberId: string, memberName: string) => {
      if (!groupId) return;

      Alert.alert(
        "Remove Member",
        `Are you sure you want to remove ${memberName} from the group?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              try {
                await removeMember.mutateAsync({ groupId, userId: memberId });
                notification("success");
              } catch (error) {
                console.error("Error removing member:", error);
                notification("error");
                Alert.alert("Error", "Failed to remove member");
              }
            },
          },
        ]
      );
    },
    [groupId, removeMember, notification]
  );

  const handleChangeMemberRole = useCallback(
    (memberId: string, memberName: string, currentRole: GroupRole) => {
      if (!groupId || !isOwner) return;

      const newRole: GroupRole = currentRole === "admin" ? "member" : "admin";
      const roleAction = newRole === "admin" ? "promote to Admin" : "demote to Member";

      Alert.alert(
        "Change Role",
        `${roleAction} for ${memberName}?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Confirm",
            onPress: async () => {
              try {
                await updateMemberRole.mutateAsync({
                  groupId,
                  userId: memberId,
                  role: newRole,
                });
                notification("success");
              } catch (error) {
                console.error("Error changing role:", error);
                notification("error");
                Alert.alert("Error", "Failed to change member role");
              }
            },
          },
        ]
      );
    },
    [groupId, isOwner, updateMemberRole, notification]
  );

  const handleLeaveGroup = useCallback(() => {
    if (!groupId) return;

    if (isOwner) {
      Alert.alert(
        "Cannot Leave",
        "As the owner, you must delete the group or transfer ownership before leaving."
      );
      return;
    }

    Alert.alert(
      "Leave Group",
      "Are you sure you want to leave this group?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            setIsLeaving(true);
            try {
              await leaveGroup.mutateAsync(groupId);
              notification("success");
              router.replace("/(main)/(groups)");
            } catch (error) {
              console.error("Error leaving group:", error);
              notification("error");
              Alert.alert("Error", "Failed to leave group");
            } finally {
              setIsLeaving(false);
            }
          },
        },
      ]
    );
  }, [groupId, isOwner, leaveGroup, notification]);

  const handleDeleteGroup = useCallback(() => {
    if (!groupId || !isOwner) return;

    Alert.alert(
      "Delete Group",
      "Are you sure you want to delete this group? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteGroup.mutateAsync(groupId);
              notification("success");
              router.replace("/(main)/(groups)");
            } catch (error) {
              console.error("Error deleting group:", error);
              notification("error");
              Alert.alert("Error", "Failed to delete group");
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }, [groupId, isOwner, deleteGroup, notification]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  if (!group) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 px-8">
        <Text className="text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
          Group not found
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-xl bg-plum-500 px-6 py-3"
        >
          <Text className="font-body-medium text-white">Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Group Settings",
          headerBackTitle: "Back",
          headerTintColor: colors.plum[500],
          headerTitleStyle: {
            fontFamily: "Nunito_600SemiBold",
            fontSize: 17,
            color: isDark ? colors.neutral[100] : colors.neutral[800],
          },
          headerStyle: {
            backgroundColor: isDark ? colors.neutral[800] : colors.cream,
          },
        }}
      />

      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={[]}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Edit Group Section */}
          {isOwner && (
            <View className="mx-4 mt-4">
              <Pressable
                onPress={handleEditGroup}
                className="flex-row items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4 active:bg-neutral-50 dark:active:bg-neutral-700"
              >
                <View className="flex-row items-center">
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                    <Edit2 size={20} color={colors.plum[500]} />
                  </View>
                  <Text className="font-body-medium text-base text-neutral-800 dark:text-neutral-100">
                    Edit Group Details
                  </Text>
                </View>
                <ChevronRight size={20} color={colors.neutral[400]} />
              </Pressable>
            </View>
          )}

          {/* Invite Section */}
          <View className="mx-4 mt-6">
            <Text className="mb-3 font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
              Invite Members
            </Text>

            <View className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 overflow-hidden">
              <View className="p-4 border-b border-neutral-200 dark:border-neutral-700">
                <Text className="font-body text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                  Invite Link
                </Text>
                <View className="flex-row items-center rounded-lg bg-neutral-100 dark:bg-neutral-700 px-3 py-2">
                  <Link2 size={16} color={colors.neutral[500]} />
                  <Text
                    className="ml-2 flex-1 font-mono text-sm text-neutral-600 dark:text-neutral-300"
                    numberOfLines={1}
                  >
                    {inviteLink}
                  </Text>
                </View>
              </View>

              <View className="flex-row">
                <Pressable
                  onPress={handleCopyInviteLink}
                  className="flex-1 flex-row items-center justify-center py-3 border-r border-neutral-200 dark:border-neutral-700 active:bg-neutral-50 dark:active:bg-neutral-700"
                >
                  <Copy size={16} color={colors.plum[500]} />
                  <Text className="ml-2 font-body-medium text-sm text-plum-500">
                    Copy
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleShareInviteLink}
                  className="flex-1 flex-row items-center justify-center py-3 active:bg-neutral-50 dark:active:bg-neutral-700"
                >
                  <UserPlus size={16} color={colors.plum[500]} />
                  <Text className="ml-2 font-body-medium text-sm text-plum-500">
                    Share
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Members Section */}
          <View className="mx-4 mt-6">
            <Text className="mb-3 font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
              Members ({members.length})
            </Text>

            <View className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 overflow-hidden">
              {members.map((member, index) => {
                const isCurrentUser = member.id === firebaseUser?.uid;
                const isMemberOwner = member.role === "owner";
                const canRemove = isAdmin && !isMemberOwner && !isCurrentUser;
                const canChangeRole = isOwner && !isMemberOwner && !isCurrentUser;

                return (
                  <View
                    key={member.id}
                    className={`p-4 ${
                      index < members.length - 1
                        ? "border-b border-neutral-200 dark:border-neutral-700"
                        : ""
                    }`}
                  >
                    <View className="flex-row items-center">
                      {member.photoURL ? (
                        <Image
                          source={{ uri: member.photoURL }}
                          className="mr-3 h-10 w-10 rounded-full"
                        />
                      ) : (
                        <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                          <Text className="font-display-semibold text-lg text-plum-500">
                            {member.displayName?.charAt(0)?.toUpperCase() || "?"}
                          </Text>
                        </View>
                      )}

                      <View className="flex-1">
                        <Text className="font-body-medium text-base text-neutral-800 dark:text-neutral-100">
                          {member.displayName || "Unknown"}
                          {isCurrentUser && (
                            <Text className="font-body text-neutral-500"> (You)</Text>
                          )}
                        </Text>
                        <View className="flex-row items-center mt-0.5">
                          {getRoleIcon(member.role)}
                          <Text className="ml-1 font-body text-xs text-neutral-500 dark:text-neutral-400">
                            {getRoleLabel(member.role)}
                          </Text>
                        </View>
                      </View>

                      {/* Member Actions */}
                      <View className="flex-row items-center gap-2">
                        {canChangeRole && (
                          <Pressable
                            onPress={() =>
                              handleChangeMemberRole(
                                member.id,
                                member.displayName || "this member",
                                member.role
                              )
                            }
                            className="h-8 w-8 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30 active:bg-plum-200"
                          >
                            <Shield size={16} color={colors.plum[500]} />
                          </Pressable>
                        )}
                        {canRemove && (
                          <Pressable
                            onPress={() =>
                              handleRemoveMember(
                                member.id,
                                member.displayName || "this member"
                              )
                            }
                            className="h-8 w-8 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 active:bg-red-200"
                          >
                            <UserMinus size={16} color={colors.error} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Danger Zone */}
          <View className="mx-4 mt-8">
            <Text className="mb-3 font-display-semibold text-base text-red-600 dark:text-red-400">
              Danger Zone
            </Text>

            <View className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 overflow-hidden">
              {/* Leave Group */}
              {!isOwner && (
                <Pressable
                  onPress={handleLeaveGroup}
                  disabled={isLeaving}
                  className="flex-row items-center p-4 active:bg-red-100 dark:active:bg-red-900/30"
                >
                  {isLeaving ? (
                    <ActivityIndicator size="small" color={colors.error} />
                  ) : (
                    <LogOut size={20} color={colors.error} />
                  )}
                  <View className="ml-3 flex-1">
                    <Text className="font-body-medium text-base text-red-600 dark:text-red-400">
                      Leave Group
                    </Text>
                    <Text className="font-body text-xs text-red-500/70 dark:text-red-400/70">
                      You can rejoin with an invite link
                    </Text>
                  </View>
                </Pressable>
              )}

              {/* Delete Group - Owner only */}
              {isOwner && (
                <Pressable
                  onPress={handleDeleteGroup}
                  disabled={isDeleting}
                  className="flex-row items-center p-4 active:bg-red-100 dark:active:bg-red-900/30"
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color={colors.error} />
                  ) : (
                    <Trash2 size={20} color={colors.error} />
                  )}
                  <View className="ml-3 flex-1">
                    <Text className="font-body-medium text-base text-red-600 dark:text-red-400">
                      Delete Group
                    </Text>
                    <Text className="font-body text-xs text-red-500/70 dark:text-red-400/70">
                      This action cannot be undone
                    </Text>
                  </View>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
