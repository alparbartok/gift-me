import { useState, useEffect } from "react";
import { View, Text, Pressable, FlatList, ActivityIndicator, Alert, Image, ScrollView } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  UserPlus,
  UsersRound,
  Settings,
  Crown,
  Shield,
  User,
  Gift,
  ChevronRight,
  Plus,
  Calendar,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { format } from "date-fns";

import { colors } from "@/config/theme";
import { GroupRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { useGiftExchangesRealtime } from "@/src/presentation/hooks";
import type { Group, GroupMemberInfo, GiftExchange } from "@/src/domain/entities";
import { EXCHANGE_STATUS_CONFIG } from "@/src/domain/entities";

function getRoleIcon(role: string) {
  switch (role) {
    case "owner":
      return <Crown size={14} color={colors.gold[500]} />;
    case "admin":
      return <Shield size={14} color={colors.plum[500]} />;
    default:
      return null;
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

export default function GroupDetailScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();
  const { impact } = useHaptics();

  const [group, setGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Get exchanges for this group
  const { data: exchanges } = useGiftExchangesRealtime(groupId);

  useEffect(() => {
    if (!groupId) return;

    const unsubscribe = GroupRepository.subscribeToGroup(groupId, (updatedGroup) => {
      setGroup(updatedGroup);
      setIsLoading(false);
    });

    return () => unsubscribe?.();
  }, [groupId]);

  const handleAddMember = () => {
    impact("light");
    Alert.alert("Add Member", "Invite member functionality coming soon!");
  };

  const handleSettings = () => {
    impact("light");
    router.push(`/(main)/(groups)/${groupId}/settings`);
  };

  const handleEditGroup = () => {
    impact("light");
    router.push(`/(main)/(groups)/edit/${groupId}`);
  };

  const handleViewExchanges = () => {
    impact("light");
    router.push(`/(main)/(groups)/${groupId}/exchanges`);
  };

  const handleCreateExchange = () => {
    impact("light");
    router.push(`/(main)/(groups)/${groupId}/exchanges/create`);
  };

  const handleExchangePress = (exchangeId: string) => {
    impact("light");
    router.push(`/(main)/(groups)/${groupId}/exchanges/${exchangeId}`);
  };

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
        <UsersRound size={64} color={colors.neutral[400]} />
        <Text className="mt-4 text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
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

  const isOwner = firebaseUser?.uid === group.createdBy;
  const isAdmin =
    group.members[firebaseUser?.uid || ""]?.role === "owner" ||
    group.members[firebaseUser?.uid || ""]?.role === "admin";
  const members = Object.entries(group.members).map(([id, info]) => ({
    id,
    ...info,
  }));

  // Get active/upcoming exchanges (not completed)
  const activeExchanges = (exchanges || []).filter(
    (e) => e.status !== "completed"
  ).slice(0, 3);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: group.name,
          headerBackTitle: "Groups",
          headerTintColor: colors.plum[500],
          headerTitleStyle: {
            fontFamily: "Nunito_600SemiBold",
            fontSize: 17,
            color: isDark ? colors.neutral[100] : colors.neutral[800],
          },
          headerStyle: {
            backgroundColor: isDark ? colors.neutral[800] : colors.cream,
          },
          headerRight: () =>
            isOwner ? (
              <Pressable
                onPress={handleSettings}
                className="rounded-lg p-2 active:bg-neutral-100 dark:active:bg-neutral-700"
              >
                <Settings size={22} color={colors.plum[500]} />
              </Pressable>
            ) : null,
        }}
      />

      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={[]}>
        {/* Group Info Card */}
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4">
          <View className="flex-row items-center">
            <View
              className="mr-4 h-14 w-14 items-center justify-center rounded-full"
              style={{ backgroundColor: group.color || colors.plum[500] }}
            >
              <UsersRound size={28} color="white" />
            </View>
            <View className="flex-1">
              <Text className="font-display-semibold text-lg text-neutral-800 dark:text-neutral-100">
                {group.name}
              </Text>
              <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                {members.length} {members.length === 1 ? "member" : "members"}
              </Text>
            </View>
          </View>
          {group.description && (
            <Text className="mt-3 font-body text-sm text-neutral-600 dark:text-neutral-400">
              {group.description}
            </Text>
          )}
        </View>

        {/* Gift Exchanges Section */}
        <View className="px-4 pt-4">
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Gift size={18} color={colors.plum[500]} />
              <Text className="ml-2 font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
                Gift Exchanges
              </Text>
            </View>
            <Pressable
              onPress={handleViewExchanges}
              className="flex-row items-center rounded-lg px-2 py-1 active:bg-neutral-100 dark:active:bg-neutral-700"
            >
              <Text className="font-body-medium text-sm text-plum-500">
                View All
              </Text>
              <ChevronRight size={16} color={colors.plum[500]} />
            </Pressable>
          </View>

          {activeExchanges.length === 0 ? (
            <Pressable
              onPress={isAdmin ? handleCreateExchange : handleViewExchanges}
              className="rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 py-6 active:bg-neutral-50 dark:active:bg-neutral-800"
            >
              <View className="items-center">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                  <Gift size={24} color={colors.plum[500]} />
                </View>
                <Text className="mt-2 font-body-medium text-sm text-neutral-600 dark:text-neutral-400">
                  {isAdmin ? "Create your first gift exchange" : "No active exchanges"}
                </Text>
                {isAdmin && (
                  <View className="mt-2 flex-row items-center">
                    <Plus size={14} color={colors.plum[500]} />
                    <Text className="ml-1 font-body-medium text-sm text-plum-500">
                      Create Exchange
                    </Text>
                  </View>
                )}
              </View>
            </Pressable>
          ) : (
            <View className="space-y-2">
              {activeExchanges.map((exchange) => {
                const statusConfig = EXCHANGE_STATUS_CONFIG[exchange.status];
                const participantCount = Object.keys(exchange.participants).length;

                return (
                  <Pressable
                    key={exchange.id}
                    onPress={() => handleExchangePress(exchange.id)}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-3 active:bg-neutral-50 dark:active:bg-neutral-700"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className="font-body-semibold text-base text-neutral-800 dark:text-neutral-100">
                          {exchange.name}
                        </Text>
                        <View className="mt-1 flex-row items-center space-x-3">
                          <View className="flex-row items-center">
                            <Calendar size={12} color={colors.neutral[500]} />
                            <Text className="ml-1 font-body text-xs text-neutral-500">
                              {format(exchange.eventDate, "MMM d")}
                            </Text>
                          </View>
                          <Text className="font-body text-xs text-neutral-400">
                            {participantCount} {participantCount === 1 ? "person" : "people"}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row items-center">
                        <View
                          className="rounded-full px-2 py-0.5"
                          style={{ backgroundColor: statusConfig.bgColor }}
                        >
                          <Text
                            className="font-body text-xs"
                            style={{ color: statusConfig.color }}
                          >
                            {statusConfig.label}
                          </Text>
                        </View>
                        <ChevronRight size={16} color={colors.neutral[400]} className="ml-1" />
                      </View>
                    </View>
                  </Pressable>
                );
              })}

              {isAdmin && (
                <Pressable
                  onPress={handleCreateExchange}
                  className="flex-row items-center justify-center rounded-xl border border-dashed border-plum-300 dark:border-plum-700 py-3 active:bg-plum-50 dark:active:bg-plum-900/20"
                >
                  <Plus size={16} color={colors.plum[500]} />
                  <Text className="ml-1 font-body-medium text-sm text-plum-500">
                    New Exchange
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Members Section */}
        <View className="flex-1 px-4 pt-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
              Members
            </Text>
            {isOwner && (
              <Pressable
                onPress={handleAddMember}
                className="flex-row items-center rounded-lg bg-plum-100 dark:bg-plum-900/30 px-3 py-1.5 active:bg-plum-200"
              >
                <UserPlus size={16} color={colors.plum[500]} />
                <Text className="ml-1.5 font-body-medium text-sm text-plum-600 dark:text-plum-400">
                  Invite
                </Text>
              </Pressable>
            )}
          </View>

          {members.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <Text className="text-center font-body text-base text-neutral-500 dark:text-neutral-400">
                No members yet. Invite friends to this group.
              </Text>
            </View>
          ) : (
            <FlatList
              data={members}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View className="mb-2 flex-row items-center rounded-xl border border-neutral-100 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-3">
                  {item.photoURL ? (
                    <Image
                      source={{ uri: item.photoURL }}
                      className="mr-3 h-10 w-10 rounded-full"
                    />
                  ) : (
                    <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                      <Text className="font-display-semibold text-lg text-plum-500">
                        {item.displayName?.charAt(0)?.toUpperCase() || "?"}
                      </Text>
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="font-body-medium text-base text-neutral-800 dark:text-neutral-100">
                      {item.displayName || "Unknown"}
                      {item.id === firebaseUser?.uid && (
                        <Text className="font-body text-neutral-500"> (You)</Text>
                      )}
                    </Text>
                    <View className="flex-row items-center">
                      {getRoleIcon(item.role)}
                      <Text className="ml-1 font-body text-xs text-neutral-500 dark:text-neutral-400">
                        {getRoleLabel(item.role)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
              contentContainerStyle={{ paddingBottom: 20 }}
            />
          )}
        </View>
      </SafeAreaView>
    </>
  );
}
