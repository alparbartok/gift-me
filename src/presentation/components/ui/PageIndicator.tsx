import React from "react";
import { View, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolation,
  SharedValue,
} from "react-native-reanimated";
import { animation, colors } from "@/config/theme";

interface PageIndicatorProps {
  count: number;
  currentIndex: SharedValue<number> | number;
  style?: ViewStyle;
}

function Dot({
  index,
  currentIndex,
}: {
  index: number;
  currentIndex: SharedValue<number> | number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const currentValue =
      typeof currentIndex === "number" ? currentIndex : currentIndex.value;
    const isActive = Math.round(currentValue) === index;
    const distance = Math.abs(currentValue - index);

    const width = interpolate(distance, [0, 1], [24, 8], Extrapolation.CLAMP);

    const opacity = interpolate(
      distance,
      [0, 1],
      [1, 0.4],
      Extrapolation.CLAMP
    );

    return {
      width: withSpring(width, animation.springs.playful),
      opacity: withSpring(opacity, animation.springs.gentle),
      backgroundColor: isActive ? colors.plum[500] : colors.neutral[300],
    };
  });

  return (
    <Animated.View
      style={[
        {
          height: 8,
          borderRadius: 4,
          marginHorizontal: 4,
        },
        animatedStyle,
      ]}
    />
  );
}

export function PageIndicator({
  count,
  currentIndex,
  style,
}: PageIndicatorProps) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Dot key={index} index={index} currentIndex={currentIndex} />
      ))}
    </View>
  );
}

// Simple non-animated version for static use
interface SimplePageIndicatorProps {
  count: number;
  currentIndex: number;
  style?: ViewStyle;
}

export function SimplePageIndicator({
  count,
  currentIndex,
  style,
}: SimplePageIndicatorProps) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      {Array.from({ length: count }).map((_, index) => {
        const isActive = index === currentIndex;
        return (
          <View
            key={index}
            style={{
              height: 8,
              width: isActive ? 24 : 8,
              borderRadius: 4,
              marginHorizontal: 4,
              backgroundColor: isActive ? colors.plum[500] : colors.neutral[300],
            }}
          />
        );
      })}
    </View>
  );
}
