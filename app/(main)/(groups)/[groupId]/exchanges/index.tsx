import { View, Text, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Gift, Plus, Calendar, Users, ChevronRight } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { format } from "date-fns";

import { colors } from "@/config/theme";
import { useGiftExchangesRealtime, useCanManageExchange } from "@/src/presentation/hooks";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { GroupRepository } from "@/src/data/repositories";
import { useState, useEffect } from "react";
import type { Group, GiftExchange } from "@/src/domain/entities";
import { EXCHANGE_STATUS_CONFIG } from "@/src/domain/entities";

function ExchangeCard({
  exchange,
  onPress,
}: {
  exchange: GiftExchange;
  onPress: () => void;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const statusConfig = EXCHANGE_STATUS_CONFIG[exchange.status];
  const participantCount = Object.keys(exchange.participants).length;

  return (
    <Pressable
      onPress={onPress}
      className="mb-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4 active:bg-neutral-50 dark:active:bg-neutral-700"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <View className="flex-row items-center">
            <Gift size={20} color={colors.plum[500]} />
            <Text className="ml-2 font-display-semibold text-lg text-neutral-800 dark:text-neutral-100">
              {exchange.name}
            </Text>
          </View>

          {exchange.description && (
            <Text
              className="mt-1 font-body text-sm text-neutral-600 dark:text-neutral-400"
              numberOfLines={2}
            >
              {exchange.description}
            </Text>
          )}

          <View className="mt-3 flex-row items-center space-x-4">
            <View className="flex-row items-center">
              <Calendar size={14} color={colors.neutral[500]} />
              <Text className="ml-1 font-body text-xs text-neutral-500 dark:text-neutral-400">
                {format(exchange.eventDate, "MMM d, yyyy")}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Users size={14} color={colors.neutral[500]} />
              <Text className="ml-1 font-body text-xs text-neutral-500 dark:text-neutral-400">
                {participantCount} {participantCount === 1 ? "participant" : "participants"}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center">
          <View
            className="rounded-full px-2 py-1"
            style={{ backgroundColor: statusConfig.bgColor }}
          >
            <Text
              className="font-body-medium text-xs"
              style={{ color: statusConfig.color }}
            >
              {statusConfig.label}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.neutral[400]} className="ml-2" />
        </View>
      </View>
    </Pressable>
  );
}

export default function ExchangeListScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();
  const { impact } = useHaptics();

  const [group, setGroup] = useState<Group | null>(null);
  const { data: exchanges, isLoading } = useGiftExchangesRealtime(groupId);

  useEffect(() => {
    if (!groupId) return;
    const unsubscribe = GroupRepository.subscribeToGroup(groupId, setGroup);
    return () => unsubscribe?.();
  }, [groupId]);

  const isAdmin = group
    ? group.members[firebaseUser?.uid || ""]?.role === "owner" ||
      group.members[firebaseUser?.uid || ""]?.role === "admin"
    : false;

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

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: "Gift Exchanges",
          headerBackTitle: "Group",
          headerRight: () =>
            isAdmin ? (
              <Pressable
                onPress={handleCreateExchange}
                className="rounded-lg p-2 active:bg-neutral-100 dark:active:bg-neutral-700"
              >
                <Plus size={22} color={colors.plum[500]} />
              </Pressable>
            ) : null,
        }}
      />

      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={[]}>
        {exchanges.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <View className="h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
              <Gift size={48} color={colors.plum[500]} />
            </View>
            <Text className="mt-6 text-center font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
              No Gift Exchanges Yet
            </Text>
            <Text className="mt-2 text-center font-body text-base text-neutral-500 dark:text-neutral-400">
              {isAdmin
                ? "Create a gift exchange to start coordinating Secret Santa or other gift-giving events."
                : "No gift exchanges have been created in this group yet."}
            </Text>
            {isAdmin && (
              <Pressable
                onPress={handleCreateExchange}
                className="mt-6 flex-row items-center rounded-xl bg-plum-500 px-6 py-3 active:bg-plum-600"
              >
                <Plus size={20} color="white" />
                <Text className="ml-2 font-body-semibold text-base text-white">
                  Create Exchange
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <FlatList
            data={exchanges}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ExchangeCard
                exchange={item}
                onPress={() => handleExchangePress(item.id)}
              />
            )}
            contentContainerStyle={{ padding: 16 }}
            ListHeaderComponent={
              isAdmin ? (
                <Pressable
                  onPress={handleCreateExchange}
                  className="mb-4 flex-row items-center justify-center rounded-xl border-2 border-dashed border-plum-300 dark:border-plum-700 py-4 active:bg-plum-50 dark:active:bg-plum-900/20"
                >
                  <Plus size={20} color={colors.plum[500]} />
                  <Text className="ml-2 font-body-semibold text-base text-plum-500">
                    Create New Exchange
                  </Text>
                </Pressable>
              ) : null
            }
          />
        )}
      </SafeAreaView>
    </>
  );
}
