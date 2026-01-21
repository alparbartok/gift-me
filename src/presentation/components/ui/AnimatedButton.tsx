import React, { useCallback } from "react";
import {
  Pressable,
  Text,
  PressableProps,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from "react-native-reanimated";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { animation, colors } from "@/config/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AnimatedButtonProps extends Omit<PressableProps, "style"> {
  title: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  hapticStyle?: "light" | "medium" | "heavy";
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export function AnimatedButton({
  title,
  variant = "primary",
  size = "md",
  hapticStyle = "light",
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  onPress,
  onPressIn,
  onPressOut,
  style,
  textStyle,
  fullWidth = true,
  ...props
}: AnimatedButtonProps) {
  const scale = useSharedValue(1);
  const { impact } = useHaptics();

  const handlePressIn = useCallback(
    (e: any) => {
      scale.value = withSpring(0.97, animation.springs.playful);
      if (!disabled && !loading) {
        impact(hapticStyle);
      }
      onPressIn?.(e);
    },
    [hapticStyle, onPressIn, disabled, loading]
  );

  const handlePressOut = useCallback(
    (e: any) => {
      scale.value = withSpring(1, animation.springs.playful);
      onPressOut?.(e);
    },
    [onPressOut]
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: interpolate(scale.value, [0.97, 1], [0.9, 1]),
  }));

  const variantStyles: Record<string, ViewStyle> = {
    primary: {
      backgroundColor: disabled ? colors.neutral[300] : colors.plum[500],
      borderRadius: 9999,
    },
    secondary: {
      backgroundColor: colors.plum[100],
      borderWidth: 1.5,
      borderColor: colors.plum[200],
      borderRadius: 9999,
    },
    outline: {
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: colors.neutral[200],
      borderRadius: 9999,
    },
    ghost: {
      backgroundColor: "transparent",
      borderRadius: 9999,
    },
  };

  const sizeStyles: Record<string, ViewStyle> = {
    sm: { paddingVertical: 10, paddingHorizontal: 16 },
    md: { paddingVertical: 16, paddingHorizontal: 24 },
    lg: { paddingVertical: 18, paddingHorizontal: 32 },
  };

  const textColors: Record<string, string> = {
    primary: "#FFFFFF",
    secondary: colors.plum[700],
    outline: colors.neutral[700],
    ghost: colors.plum[500],
  };

  const textSizes: Record<string, number> = {
    sm: 14,
    md: 16,
    lg: 18,
  };

  return (
    <AnimatedPressable
      onPress={disabled || loading ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          ...variantStyles[variant],
          ...sizeStyles[size],
          ...(fullWidth && { width: "100%" }),
        },
        animatedStyle,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? "#FFFFFF" : colors.plum[500]}
        />
      ) : (
        <>
          {leftIcon && <>{leftIcon}</>}
          <Text
            style={[
              {
                fontSize: textSizes[size],
                fontWeight: "600",
                fontFamily: "DMSans_600SemiBold",
                color: disabled ? colors.neutral[400] : textColors[variant],
                marginLeft: leftIcon ? 8 : 0,
                marginRight: rightIcon ? 8 : 0,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {rightIcon && <>{rightIcon}</>}
        </>
      )}
    </AnimatedPressable>
  );
}
