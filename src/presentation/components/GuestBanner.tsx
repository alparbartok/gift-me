import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { UserPlus, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";
import { useState } from "react";

import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

interface GuestBannerProps {
  onDismiss?: () => void;
  showDismiss?: boolean;
}

export function GuestBanner({
  onDismiss,
  showDismiss = false,
}: GuestBannerProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact } = useHaptics();
  const [isVisible, setIsVisible] = useState(true);

  const handleSignUp = () => {
    impact("light");
    router.push("/(auth)/register");
  };

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  return (
    <Animated.View
      entering={FadeInDown.delay(200).springify()}
      exiting={FadeOutUp.springify()}
      className="mx-4 mb-4 overflow-hidden rounded-xl bg-gold-100 dark:bg-gold-700/40"
    >
      <View className="flex-row items-center justify-between p-4">
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-gold-200 dark:bg-gold-600">
          <UserPlus
            size={20}
            color={isDark ? colors.gold[400] : colors.gold[600]}
          />
        </View>

        <View className="flex-1 mr-2">
          <Text className="font-body-medium text-sm text-gold-700 dark:text-gold-100">
            You're browsing as a guest
          </Text>
          <Text className="font-body text-xs text-gold-600 dark:text-gold-300">
            Sign up to save your wishlist to the cloud
          </Text>
        </View>

        <Pressable
          onPress={handleSignUp}
          className="rounded-lg bg-plum-500 px-4 py-2 active:bg-plum-600"
        >
          <Text className="font-body-semibold text-sm text-white">Sign Up</Text>
        </Pressable>

        {showDismiss && (
          <Pressable
            onPress={handleDismiss}
            className="ml-2 h-8 w-8 items-center justify-center rounded-full active:bg-gold-200 dark:active:bg-gold-600"
          >
            <X
              size={18}
              color={isDark ? colors.gold[400] : colors.gold[500]}
            />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

export default GuestBanner;
