import React from "react";
import { View, Pressable, StyleSheet, Platform, Alert } from "react-native";
import { router } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { useAuthStore } from "@/stores/authStore";
import { colors, animation } from "@/config/theme";
import { Home, Users, UsersRound, User, LucideIcon, Lock } from "lucide-react-native";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
}

interface TabButtonProps {
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  label: string;
  Icon: LucideIcon;
  isDisabled?: boolean;
  isDark?: boolean;
}

function TabBarButton({
  isFocused,
  onPress,
  onLongPress,
  label,
  Icon,
  isDisabled = false,
  isDark = false,
}: TabButtonProps) {
  const scale = useSharedValue(1);
  const { impact, notification } = useHaptics();

  const handlePressIn = () => {
    if (isDisabled) {
      notification("warning");
      return;
    }
    scale.value = withSpring(0.9, animation.springs.playful);
    impact("light");
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, animation.springs.playful);
  };

  const handlePress = () => {
    if (isDisabled) {
      Alert.alert(
        "Sign Up Required",
        "Create an account to access Friends and Groups. Your wishlist will be synced to the cloud.",
        [
          { text: "Maybe Later", style: "cancel" },
          { text: "Sign Up", onPress: () => router.push("/(auth)/register") },
        ]
      );
      return;
    }
    onPress();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconColor = isDisabled
    ? (isDark ? colors.neutral[600] : colors.neutral[300])
    : isFocused
      ? colors.plum[500]
      : (isDark ? colors.neutral[400] : colors.neutral[400]);

  return (
    <AnimatedPressable
      onPress={handlePress}
      onLongPress={isDisabled ? undefined : onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.tabButton, animatedStyle]}
    >
      <View style={styles.iconContainer}>
        <Icon size={24} color={iconColor} strokeWidth={isFocused ? 2.5 : 2} />
        {isDisabled && (
          <View style={[styles.lockBadge, { backgroundColor: isDark ? colors.neutral[800] : colors.neutral[100] }]}>
            <Lock size={10} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
          </View>
        )}
      </View>
      <Animated.Text
        style={[
          styles.tabLabel,
          {
            color: iconColor,
            fontFamily: isFocused ? "DMSans_600SemiBold" : "DMSans_500Medium",
          },
        ]}
      >
        {label}
      </Animated.Text>
    </AnimatedPressable>
  );
}

const iconMap: Record<string, LucideIcon> = {
  "(home)": Home,
  "(connections)": Users,
  "(groups)": UsersRound,
  "(profile)": User,
};

const labelMap: Record<string, string> = {
  "(home)": "Wishlist",
  "(connections)": "Friends",
  "(groups)": "Groups",
  "(profile)": "Profile",
};

// Tabs that require authentication (not available in guest mode)
const guestRestrictedTabs = ["(connections)", "(groups)"];

export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { isGuest } = useAuthStore();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Platform.OS === "ios" ? insets.bottom : 16,
          backgroundColor: isDark ? colors.neutral[900] : colors.cream,
          borderTopColor: isDark ? colors.neutral[800] : colors.neutral[100],
        },
      ]}
    >
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = labelMap[route.name] || options.title || route.name;
        const isFocused = state.index === index;
        const Icon = iconMap[route.name] || Home;
        const isDisabled = isGuest && guestRestrictedTabs.includes(route.name);

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: "tabLongPress",
            target: route.key,
          });
        };

        return (
          <TabBarButton
            key={route.key}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
            label={label}
            Icon={Icon}
            isDisabled={isDisabled}
            isDark={isDark}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  iconContainer: {
    position: "relative",
  },
  lockBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: colors.neutral[100],
    borderRadius: 8,
    padding: 2,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
  },
});
