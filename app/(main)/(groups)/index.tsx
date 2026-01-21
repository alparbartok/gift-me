import { useState, useEffect, useCallback } from "react";
import { View, Text, Pressable, FlatList, RefreshControl, Alert } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, UsersRound, Users, Trash2, Edit2 } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeInUp } from "react-native-reanimated";

import { colors } from "@/config/theme";
import { useAuthStore } from "@/stores/authStore";
import { GroupRepository } from "@/src/data/repositories";
import { SwipeableRow, AnimatedCard } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { Group } from "@/src/domain/entities";

function EmptyGroups() {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
        <UsersRound size={48} color={colors.plum[500]} />
      </View>
      <Text className="mb-2 text-center text-xl font-bold text-neutral-800 dark:text-neutral-100">
        No groups yet
      </Text>
      <Text className="mb-8 text-center text-base leading-relaxed text-neutral-500 dark:text-neutral-400">
        Create groups to organize your friends and family. Great for coordinating
        gifts!
      </Text>
      <Pressable
        onPress={() => router.push("/(main)/(groups)/create")}
        className="flex-row items-center justify-center rounded-xl bg-plum-500 px-6 py-3 active:bg-plum-600"
      >
        <Plus size={20} color="white" />
        <Text className="ml-2 text-base font-semibold text-white">
          Create Your First Group
        </Text>
      </Pressable>
    </View>
  );
}

function GroupCard({
  group,
  index,
  onPress,
}: {
  group: Group;
  index: number;
  onPress: () => void;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Animated.View entering={FadeInUp.delay(index * 50).springify()}>
      <AnimatedCard onPress={onPress} style={{ marginBottom: 12 }} enableHaptics>
        <View className="flex-row items-center">
          <View
            className="mr-3 h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: group.color || colors.plum[500] }}
          >
            <UsersRound size={24} color="white" />
          </View>
          <View className="flex-1">
            <Text className="font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
              {group.name}
            </Text>
            <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
              {group.memberIds?.length || 0} {group.memberIds?.length === 1 ? "member" : "members"}
            </Text>
          </View>
          <Users size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
        </View>
      </AnimatedCard>
    </Animated.View>
  );
}

export default function GroupsScreen() {
  const { firebaseUser, isGuest } = useAuthStore();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();

  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch groups
  const fetchGroups = useCallback(async () => {
    if (!firebaseUser || isGuest) return;

    setIsLoading(true);
    try {
      const fetchedGroups = await GroupRepository.getGroups(firebaseUser.uid);
      setGroups(fetchedGroups);
    } catch (error) {
      console.error("Error fetching groups:", error);
    } finally {
      setIsLoading(false);
    }
  }, [firebaseUser, isGuest]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!firebaseUser || isGuest) return;

    const unsubscribe = GroupRepository.subscribeToGroups(firebaseUser.uid, (updatedGroups) => {
      setGroups(updatedGroups);
    });

    return () => unsubscribe?.();
  }, [firebaseUser, isGuest]);

  const handleAddGroup = () => {
    impact("light");
    router.push("/(main)/(groups)/create");
  };

  const handleViewGroup = (groupId: string) => {
    router.push(`/(main)/(groups)/${groupId}` as any);
  };

  const handleEditGroup = (groupId: string) => {
    // TODO: Implement edit group modal
    impact("light");
    Alert.alert("Edit Group", "Edit group functionality coming soon!");
  };

  const handleDeleteGroup = (group: Group) => {
    if (!firebaseUser) return;

    // Only owner can delete
    if (group.createdBy !== firebaseUser.uid) {
      Alert.alert("Cannot Delete", "Only the group owner can delete this group.");
      return;
    }

    Alert.alert(
      "Delete Group",
      `Are you sure you want to delete "${group.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await GroupRepository.deleteGroup(group.id);
              notification("success");
            } catch (error) {
              console.error("Error deleting group:", error);
              notification("error");
              Alert.alert("Error", "Failed to delete group");
            }
          },
        },
      ]
    );
  };

  // Show message for guests
  if (isGuest) {
    return (
      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
        <View className="flex-row items-center justify-between bg-cream dark:bg-neutral-800 px-4 py-4">
          <View>
            <Text className="font-display text-2xl text-neutral-800 dark:text-neutral-100">Groups</Text>
            <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
              0 groups
            </Text>
          </View>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
            <UsersRound size={48} color={colors.plum[500]} />
          </View>
          <Text className="mb-2 text-center font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
            Sign in to use Groups
          </Text>
          <Text className="text-center font-body text-base leading-relaxed text-neutral-500 dark:text-neutral-400">
            Create an account to organize your friends and family into groups for easier gift coordination.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between bg-cream dark:bg-neutral-800 px-4 py-4">
        <View>
          <Text className="font-display text-2xl text-neutral-800 dark:text-neutral-100">Groups</Text>
          <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
            {groups.length} {groups.length === 1 ? "group" : "groups"}
          </Text>
        </View>
        <Pressable
          onPress={handleAddGroup}
          className="h-11 w-11 items-center justify-center rounded-full bg-plum-500 active:bg-plum-600"
        >
          <Plus size={24} color="white" />
        </Pressable>
      </View>

      {/* Content */}
      {groups.length === 0 && !isLoading ? (
        <EmptyGroups />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <SwipeableRow
              onEdit={() => handleEditGroup(item.id)}
              onDelete={() => handleDeleteGroup(item)}
            >
              <GroupCard
                group={item}
                index={index}
                onPress={() => handleViewGroup(item.id)}
              />
            </SwipeableRow>
          )}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={fetchGroups}
              tintColor={isDark ? colors.plum[400] : colors.plum[500]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
