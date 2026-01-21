import { View, Text, Pressable, ScrollView } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import {
  User,
  Edit3,
  Share2,
  Settings,
  LogOut,
  ChevronRight,
  Bell,
  Calendar,
  Shield,
  Heart,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";

import { firebaseAuth } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { useUnreadCountRealtime } from "@/src/presentation/hooks/useNotifications";
import { colors } from "@/config/theme";
import { formatBirthday } from "@/lib/utils/dateUtils";

interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  showChevron?: boolean;
  danger?: boolean;
  badge?: number;
}

function MenuItem({
  icon,
  label,
  onPress,
  showChevron = true,
  danger = false,
  badge,
}: MenuItemProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-cream dark:bg-neutral-800 px-4 py-4 active:bg-neutral-50 dark:active:bg-neutral-700"
    >
      <View className="mr-3">{icon}</View>
      <Text
        className={`flex-1 text-base ${danger ? "text-red-500" : "text-neutral-800 dark:text-neutral-100"}`}
      >
        {label}
      </Text>
      {badge !== undefined && badge > 0 && (
        <View className="mr-2 min-w-[20px] items-center justify-center rounded-full bg-plum-500 px-1.5 py-0.5">
          <Text className="text-xs font-bold text-white">
            {badge > 99 ? "99+" : badge}
          </Text>
        </View>
      )}
      {showChevron && <ChevronRight size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { firebaseUser, user } = useAuthStore();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { count: unreadCount } = useUnreadCountRealtime(firebaseUser?.uid);

  const handleSignOut = async () => {
    try {
      await signOut(firebaseAuth);
      router.replace("/(auth)/login");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
      <ScrollView className="flex-1">
        {/* Profile Header */}
        <View className="items-center bg-cream dark:bg-neutral-800 px-4 pb-6 pt-8">
          <View className="mb-4 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
            <Text className="text-4xl font-bold text-plum-500">
              {firebaseUser?.displayName?.charAt(0)?.toUpperCase() ||
                firebaseUser?.email?.charAt(0)?.toUpperCase() ||
                "?"}
            </Text>
          </View>
          <Text className="mb-1 text-2xl font-bold text-neutral-800 dark:text-neutral-100">
            {firebaseUser?.displayName || "User"}
          </Text>
          <Text className="mb-4 text-base text-neutral-500 dark:text-neutral-400">
            {firebaseUser?.email}
          </Text>

          {/* Share Code */}
          <View className="rounded-xl bg-plum-50 dark:bg-plum-900/30 px-4 py-2">
            <Text className="text-center text-xs text-neutral-500 dark:text-neutral-400">
              Your share code
            </Text>
            <Text className="text-center text-lg font-bold tracking-widest text-plum-600 dark:text-plum-400">
              {user?.shareCode || "LOADING..."}
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View className="mt-2 flex-row gap-3 px-4 py-4">
          <Pressable
            onPress={() => router.push("/(main)/(profile)/edit")}
            className="flex-1 items-center rounded-xl bg-cream dark:bg-neutral-800 py-4 active:bg-neutral-50 dark:active:bg-neutral-700"
          >
            <Edit3 size={24} color={colors.plum[500]} />
            <Text className="mt-2 text-sm font-medium text-neutral-800 dark:text-neutral-100">
              Edit Profile
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(main)/(profile)/share")}
            className="flex-1 items-center rounded-xl bg-cream dark:bg-neutral-800 py-4 active:bg-neutral-50 dark:active:bg-neutral-700"
          >
            <Share2 size={24} color={colors.plum[500]} />
            <Text className="mt-2 text-sm font-medium text-neutral-800 dark:text-neutral-100">
              Share Wishlist
            </Text>
          </Pressable>
        </View>

        {/* Menu Items */}
        <View className="mt-2">
          <Text className="px-4 py-2 text-xs font-medium uppercase text-neutral-500 dark:text-neutral-400">
            Account
          </Text>
          <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
            <MenuItem
              icon={<Calendar size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Birthday"
              onPress={() => router.push("/(main)/(profile)/edit")}
            />
            <View className="ml-12 border-t border-neutral-100 dark:border-neutral-700" />
            <MenuItem
              icon={<Bell size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Notifications"
              onPress={() => router.push("/(main)/(profile)/notifications")}
              badge={unreadCount}
            />
            <View className="ml-12 border-t border-neutral-100 dark:border-neutral-700" />
            <MenuItem
              icon={<Shield size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Privacy"
              onPress={() => router.push("/(main)/(profile)/settings")}
            />
            <View className="ml-12 border-t border-neutral-100 dark:border-neutral-700" />
            <MenuItem
              icon={<Heart size={20} color={colors.plum[500]} />}
              label="Thank You Notes"
              onPress={() => router.push("/(main)/(profile)/thank-you-inbox")}
            />
          </View>
        </View>

        <View className="mt-4">
          <Text className="px-4 py-2 text-xs font-medium uppercase text-neutral-500 dark:text-neutral-400">
            App
          </Text>
          <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
            <MenuItem
              icon={<Settings size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Settings"
              onPress={() => router.push("/(main)/(profile)/settings")}
            />
          </View>
        </View>

        {/* Sign Out */}
        <View className="mt-4">
          <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
            <MenuItem
              icon={<LogOut size={20} color={colors.error} />}
              label="Sign Out"
              onPress={handleSignOut}
              showChevron={false}
              danger
            />
          </View>
        </View>

        {/* Version */}
        <Text className="mt-6 pb-8 text-center text-sm text-neutral-400 dark:text-neutral-500">
          Gift Me! v1.0.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
