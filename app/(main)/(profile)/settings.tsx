import { useState } from "react";
import { View, Text, Switch, ScrollView, Pressable, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, Shield, Moon, Sun, Monitor, Check, Trash2, AlertTriangle } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { router } from "expo-router";
import { deleteUser as firebaseDeleteUser } from "firebase/auth";

import { colors } from "@/config/theme";
import { useUIStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import { firebaseAuth } from "@/lib/firebase";
import {
  UserRepository,
  WishlistRepository,
  ConnectionRepository,
  GroupRepository,
  StorageRepository,
} from "@/src/data/repositories";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

type ColorSchemeOption = "light" | "dark" | "system";

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingRow({
  icon,
  label,
  description,
  value,
  onValueChange,
}: SettingRowProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className="flex-row items-center bg-cream dark:bg-neutral-800 px-4 py-4">
      <View className="mr-3">{icon}</View>
      <View className="flex-1">
        <Text className="text-base text-neutral-800 dark:text-neutral-100">{label}</Text>
        {description && (
          <Text className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{description}</Text>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.plum[500], false: isDark ? colors.neutral[600] : colors.neutral[300] }}
        thumbColor="white"
      />
    </View>
  );
}

function ThemeSelector() {
  const storedScheme = useUIStore((state) => state.colorScheme);
  const setColorScheme = useUIStore((state) => state.setColorScheme);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const options: { value: ColorSchemeOption; label: string; icon: React.ReactNode }[] = [
    {
      value: "light",
      label: "Light",
      icon: <Sun size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />,
    },
    {
      value: "dark",
      label: "Dark",
      icon: <Moon size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />,
    },
    {
      value: "system",
      label: "System",
      icon: <Monitor size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />,
    },
  ];

  return (
    <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
      {options.map((option, index) => (
        <View key={option.value}>
          {index > 0 && <View className="ml-12 border-t border-neutral-100 dark:border-neutral-700" />}
          <Pressable
            onPress={() => setColorScheme(option.value)}
            className="flex-row items-center px-4 py-4 active:bg-neutral-50 dark:active:bg-neutral-700"
          >
            <View className="mr-3">{option.icon}</View>
            <Text className="flex-1 text-base text-neutral-800 dark:text-neutral-100">
              {option.label}
            </Text>
            {storedScheme === option.value && (
              <Check size={20} color={colors.plum[500]} />
            )}
          </Pressable>
        </View>
      ))}
    </View>
  );
}

export default function SettingsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser, signOut: authSignOut } = useAuthStore();
  const { notification, impact } = useHaptics();
  const [isDeleting, setIsDeleting] = useState(false);

  // Placeholder state - will be connected to actual settings
  const settings = {
    birthdayReminders: true,
    pushNotifications: true,
    publicProfile: false,
  };

  const handleDeleteAccount = () => {
    impact("heavy");

    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This will permanently delete:\n\n• All your wishlists and items\n• All your connections\n• Your profile information\n• Leave all groups you're in\n\nThis action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: () => confirmDeleteAccount(),
        },
      ]
    );
  };

  const confirmDeleteAccount = async () => {
    if (!firebaseUser) {
      Alert.alert("Error", "No user logged in.");
      return;
    }

    setIsDeleting(true);

    try {
      const userId = firebaseUser.uid;

      // Step 1: Delete all user's wishlists and items
      try {
        await WishlistRepository.deleteAllForUser(userId);
      } catch (e) {
        console.log("Error deleting wishlists:", e);
      }

      // Step 2: Delete all user's connections
      try {
        await ConnectionRepository.deleteAllForUser(userId);
      } catch (e) {
        console.log("Error deleting connections:", e);
      }

      // Step 3: Leave all groups
      try {
        await GroupRepository.leaveAllGroups(userId);
      } catch (e) {
        console.log("Error leaving groups:", e);
      }

      // Step 4: Delete user's storage (profile images, etc.)
      try {
        await StorageRepository.deleteUserStorage(userId);
      } catch (e) {
        console.log("Error deleting storage:", e);
      }

      // Step 5: Delete user document from Firestore
      try {
        await UserRepository.deleteUser(userId);
      } catch (e) {
        console.log("Error deleting user document:", e);
      }

      // Step 6: Delete Firebase Auth account
      if (firebaseAuth.currentUser) {
        await firebaseDeleteUser(firebaseAuth.currentUser);
      }

      notification("success");

      // Sign out and redirect to onboarding
      authSignOut();
      router.replace("/");
    } catch (error) {
      console.error("Error deleting account:", error);
      notification("error");
      Alert.alert(
        "Error",
        "Failed to delete account. You may need to re-authenticate. Please log out, log back in, and try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["bottom"]}>
      <ScrollView className="flex-1">
        {/* Notifications */}
        <View className="mt-4">
          <Text className="px-4 py-2 text-xs font-medium uppercase text-neutral-500 dark:text-neutral-400">
            Notifications
          </Text>
          <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
            <SettingRow
              icon={<Bell size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Push Notifications"
              description="Get notified about friend requests and updates"
              value={settings.pushNotifications}
              onValueChange={() => {}}
            />
            <View className="ml-12 border-t border-neutral-100 dark:border-neutral-700" />
            <SettingRow
              icon={<Bell size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Birthday Reminders"
              description="Get reminded before friends' birthdays"
              value={settings.birthdayReminders}
              onValueChange={() => {}}
            />
          </View>
        </View>

        {/* Privacy */}
        <View className="mt-4">
          <Text className="px-4 py-2 text-xs font-medium uppercase text-neutral-500 dark:text-neutral-400">
            Privacy
          </Text>
          <View className="overflow-hidden rounded-xl bg-cream dark:bg-neutral-800">
            <SettingRow
              icon={<Shield size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />}
              label="Public Profile"
              description="Allow anyone with your code to view your wishlist"
              value={settings.publicProfile}
              onValueChange={() => {}}
            />
          </View>
        </View>

        {/* Appearance */}
        <View className="mt-4">
          <Text className="px-4 py-2 text-xs font-medium uppercase text-neutral-500 dark:text-neutral-400">
            Appearance
          </Text>
          <ThemeSelector />
        </View>

        {/* Danger Zone */}
        {firebaseUser && (
          <View className="mt-8 mb-8">
            <Text className="px-4 py-2 text-xs font-medium uppercase text-red-500 dark:text-red-400">
              Danger Zone
            </Text>
            <View className="mx-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 overflow-hidden">
              <Pressable
                onPress={handleDeleteAccount}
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
                    Delete Account
                  </Text>
                  <Text className="font-body text-xs text-red-500/70 dark:text-red-400/70">
                    Permanently delete your account and all data
                  </Text>
                </View>
                <AlertTriangle size={20} color={colors.error} />
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
