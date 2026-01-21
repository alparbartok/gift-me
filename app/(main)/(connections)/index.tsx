import { View, Text, Pressable, FlatList } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { UserPlus, Users, Gift, Calendar } from "lucide-react-native";
import { useColorScheme } from "nativewind";

import { colors } from "@/config/theme";
import { daysUntilDate, formatBirthday } from "@/lib/utils/dateUtils";

// Placeholder empty state
function EmptyConnections() {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
        <Users size={48} color={colors.plum[500]} />
      </View>
      <Text className="mb-2 text-center text-xl font-bold text-neutral-800 dark:text-neutral-100">
        No friends yet
      </Text>
      <Text className="mb-8 text-center text-base leading-relaxed text-neutral-500 dark:text-neutral-400">
        Add friends to see their wishlists and reserve gifts for their special
        occasions.
      </Text>
      <Pressable
        onPress={() => router.push("/(main)/(connections)/add")}
        className="flex-row items-center justify-center rounded-xl bg-plum-500 px-6 py-3 active:bg-plum-600"
      >
        <UserPlus size={20} color="white" />
        <Text className="ml-2 text-base font-semibold text-white">
          Add Your First Friend
        </Text>
      </Pressable>
    </View>
  );
}

// Placeholder connection card
function ConnectionCard({ connection }: { connection: any }) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const birthdayInDays = connection.birthday
    ? daysUntilDate(connection.birthday)
    : null;

  return (
    <Pressable
      onPress={() =>
        router.push(`/(main)/(connections)/${connection.userId}` as any)
      }
      className="mb-3 flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4 active:bg-neutral-50 dark:active:bg-neutral-700"
    >
      <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
        <Text className="text-lg font-bold text-plum-500">
          {connection.displayName?.charAt(0)?.toUpperCase() || "?"}
        </Text>
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
          {connection.displayName}
        </Text>
        {connection.birthday && (
          <View className="mt-1 flex-row items-center">
            <Calendar size={14} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
            <Text className="ml-1 text-sm text-neutral-500 dark:text-neutral-400">
              {formatBirthday(connection.birthday)}
              {birthdayInDays !== null && birthdayInDays <= 7 && (
                <Text className="text-plum-500 dark:text-plum-400">
                  {" "}
                  · {birthdayInDays === 0 ? "Today!" : `In ${birthdayInDays} days`}
                </Text>
              )}
            </Text>
          </View>
        )}
      </View>
      <Gift size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
    </Pressable>
  );
}

export default function ConnectionsScreen() {
  // Placeholder data - will be replaced with actual Firestore data
  const connections: any[] = [];

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between bg-cream dark:bg-neutral-800 px-4 py-4">
        <View>
          <Text className="text-2xl font-bold text-neutral-800 dark:text-neutral-100">Friends</Text>
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            {connections.length}{" "}
            {connections.length === 1 ? "connection" : "connections"}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/(main)/(connections)/add")}
          className="h-10 w-10 items-center justify-center rounded-full bg-plum-500 active:bg-plum-600"
        >
          <UserPlus size={20} color="white" />
        </Pressable>
      </View>

      {/* Content */}
      {connections.length === 0 ? (
        <EmptyConnections />
      ) : (
        <FlatList
          data={connections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ConnectionCard connection={item} />}
          contentContainerStyle={{ padding: 16 }}
        />
      )}
    </SafeAreaView>
  );
}
