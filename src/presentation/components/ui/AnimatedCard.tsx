import React, { useCallback } from "react";
import { Pressable, PressableProps, ViewStyle, useColorScheme } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { animation, colors } from "@/config/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AnimatedCardProps extends Omit<PressableProps, "style"> {
  children: React.ReactNode;
  style?: ViewStyle;
  enableLift?: boolean;
  enableHaptics?: boolean;
  variant?: "default" | "elevated" | "outlined";
}

export function AnimatedCard({
  children,
  style,
  enableLift = true,
  enableHaptics = true,
  variant = "default",
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: AnimatedCardProps) {
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const { impact } = useHaptics();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const handlePressIn = useCallback(
    (e: any) => {
      if (enableLift) {
        translateY.value = withSpring(-2, animation.springs.gentle);
        scale.value = withSpring(1.01, animation.springs.gentle);
      }
      if (enableHaptics) {
        impact("light");
      }
      onPressIn?.(e);
    },
    [enableLift, enableHaptics, onPressIn]
  );

  const handlePressOut = useCallback(
    (e: any) => {
      translateY.value = withSpring(0, animation.springs.gentle);
      scale.value = withSpring(1, animation.springs.gentle);
      onPressOut?.(e);
    },
    [onPressOut]
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const variantStyles: Record<string, ViewStyle> = {
    default: {
      backgroundColor: isDark ? colors.neutral[800] : colors.cream,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? colors.neutral[700] : colors.neutral[100],
      // Shadow for iOS
      shadowColor: isDark ? "rgba(0, 0, 0, 0.3)" : "rgba(61, 50, 46, 0.08)",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 8,
      // Elevation for Android
      elevation: 3,
    },
    elevated: {
      backgroundColor: isDark ? colors.neutral[800] : colors.cream,
      borderRadius: 18,
      padding: 20,
      // Stronger shadow
      shadowColor: isDark ? "rgba(0, 0, 0, 0.4)" : "rgba(61, 50, 46, 0.12)",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 16,
      elevation: 6,
    },
    outlined: {
      backgroundColor: "transparent",
      borderRadius: 14,
      padding: 16,
      borderWidth: 1.5,
      borderColor: isDark ? colors.neutral[600] : colors.neutral[200],
    },
  };

  // If no onPress, render as a regular View
  if (!onPress) {
    return (
      <Animated.View
        style={[variantStyles[variant], animatedStyle, style]}
        {...(props as any)}
      >
        {children}
      </Animated.View>
    );
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[variantStyles[variant], animatedStyle, style]}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}
