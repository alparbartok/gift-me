import React, { useEffect } from "react";
import { View, Text, StyleSheet, Appearance } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolate,
  interpolateColor,
  SharedValue,
  useDerivedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { colors, animation } from "@/config/theme";
import { useUIStore } from "@/stores/uiStore";

// Light theme colors (starting point - matches native splash)
const LIGHT_COLORS = {
  background: colors.warmWhite, // #FDFBFD
  box: "#FFFFFF",
  boxShadow: "#432F43",
  glow: "rgba(212, 168, 83, 0.25)",
  title: "#4D424D",
  subtitle: "#8A7A8A",
};

// Dark theme colors (ending point)
const DARK_COLORS = {
  background: "#1E1A1E",
  box: "#363236",
  boxShadow: "#000000",
  glow: "rgba(212, 168, 83, 0.35)",
  title: "#F0EAF0",
  subtitle: "#9C949C",
};

interface SplashAnimationProps {
  onAnimationComplete: () => void;
}

// Sparkle positions (8 sparkles in radial pattern)
const SPARKLES = [
  { angle: 0, distance: 80, size: 16, delay: 0 },
  { angle: 45, distance: 70, size: 12, delay: 50 },
  { angle: 90, distance: 85, size: 14, delay: 100 },
  { angle: 135, distance: 75, size: 10, delay: 150 },
  { angle: 180, distance: 80, size: 15, delay: 80 },
  { angle: 225, distance: 70, size: 11, delay: 120 },
  { angle: 270, distance: 85, size: 13, delay: 60 },
  { angle: 315, distance: 75, size: 12, delay: 100 },
];

// Animation configs
const SPRING_CONFIG = {
  damping: 12,
  stiffness: 180,
  mass: 0.8,
};

// Sparkle component
function Sparkle({
  angle,
  distance,
  size,
  delay,
  progress,
  color,
}: {
  angle: number;
  distance: number;
  size: number;
  delay: number;
  progress: SharedValue<number>;
  color: string;
}) {
  const x = Math.cos((angle * Math.PI) / 180) * distance;
  const y = Math.sin((angle * Math.PI) / 180) * distance;

  const animatedStyle = useAnimatedStyle(() => {
    const delayedProgress = Math.max(0, progress.value - delay / 1000);

    return {
      opacity: interpolate(delayedProgress, [0, 0.5, 1], [0, 0.9, 0.8]),
      transform: [
        { translateX: interpolate(delayedProgress, [0, 1], [0, x]) },
        { translateY: interpolate(delayedProgress, [0, 1], [0, y]) },
        { scale: interpolate(delayedProgress, [0, 0.5, 1], [0, 1.2, 1]) },
        { rotate: `${interpolate(delayedProgress, [0, 1], [0, angle])}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.sparkle, { width: size, height: size }, animatedStyle]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 0L14 10L24 12L14 14L12 24L10 14L0 12L10 10L12 0Z"
          fill={color}
        />
      </Svg>
    </Animated.View>
  );
}

export function SplashAnimation({ onAnimationComplete }: SplashAnimationProps) {
  // Get the app's color scheme preference (not system)
  const storedColorScheme = useUIStore((state) => state.colorScheme);

  // Resolve "system" to actual light/dark, otherwise use the stored preference
  const resolvedScheme = storedColorScheme === "system"
    ? (Appearance.getColorScheme() || "light")
    : storedColorScheme;

  const isDark = resolvedScheme === "dark";

  // Animation shared values
  const boxProgress = useSharedValue(0);
  const lidProgress = useSharedValue(0);
  const glowProgress = useSharedValue(0);
  const sparkleProgress = useSharedValue(0);
  const textProgress = useSharedValue(0);

  // Theme transition progress: 0 = light, 1 = dark (or stays at 0 for light mode)
  const themeProgress = useSharedValue(0);

  // Gold colors (constant across themes)
  const goldColor = colors.gold[400];
  const goldDarkColor = colors.gold[500];

  useEffect(() => {
    // Animation sequence
    boxProgress.value = withSpring(1, SPRING_CONFIG);

    lidProgress.value = withDelay(
      500,
      withSpring(1, {
        damping: 14,
        stiffness: 150,
        mass: 1,
      })
    );

    // Theme transition (only for dark mode)
    if (isDark) {
      themeProgress.value = withDelay(
        600,
        withTiming(1, {
          duration: 600,
          easing: Easing.inOut(Easing.ease),
        })
      );
    }

    glowProgress.value = withDelay(
      800,
      withTiming(1, {
        duration: 500,
        easing: Easing.out(Easing.ease),
      })
    );

    sparkleProgress.value = withDelay(
      1000,
      withSpring(1, {
        damping: 10,
        stiffness: 200,
        mass: 0.6,
      })
    );

    textProgress.value = withDelay(1300, withSpring(1, SPRING_CONFIG));

    // Animation complete callback
    const timeout = setTimeout(() => {
      onAnimationComplete();
    }, 2200);

    return () => clearTimeout(timeout);
  }, []);

  // Box animation style
  const boxAnimatedStyle = useAnimatedStyle(() => ({
    opacity: boxProgress.value,
    transform: [{ scale: interpolate(boxProgress.value, [0, 1], [0.5, 1]) }],
  }));

  // Lid animation style
  const lidAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(lidProgress.value, [0, 1], [0, -20]) },
      { translateX: interpolate(lidProgress.value, [0, 1], [0, 5]) },
      { rotateZ: `${interpolate(lidProgress.value, [0, 1], [0, -8])}deg` },
      { perspective: 500 },
      { rotateX: `${interpolate(lidProgress.value, [0, 1], [0, -25])}deg` },
    ],
  }));

  // Glow animation style
  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowProgress.value,
    transform: [{ scale: interpolate(glowProgress.value, [0, 1], [0.5, 1.5]) }],
  }));

  // Text animation style
  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textProgress.value,
    transform: [
      { translateY: interpolate(textProgress.value, [0, 1], [20, 0]) },
      { scale: interpolate(textProgress.value, [0, 1], [0.9, 1]) },
    ],
  }));

  // Animated theme color styles
  const backgroundAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      themeProgress.value,
      [0, 1],
      [LIGHT_COLORS.background, DARK_COLORS.background]
    ),
  }));

  const boxAnimatedColorStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      themeProgress.value,
      [0, 1],
      [LIGHT_COLORS.box, DARK_COLORS.box]
    ),
  }));

  const titleAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textProgress.value,
    transform: [
      { translateY: interpolate(textProgress.value, [0, 1], [20, 0]) },
      { scale: interpolate(textProgress.value, [0, 1], [0.9, 1]) },
    ],
    color: interpolateColor(
      themeProgress.value,
      [0, 1],
      [LIGHT_COLORS.title, DARK_COLORS.title]
    ),
  }));

  const subtitleAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      themeProgress.value,
      [0, 1],
      [LIGHT_COLORS.subtitle, DARK_COLORS.subtitle]
    ),
  }));

  return (
    <Animated.View style={[styles.container, backgroundAnimatedStyle]}>
      {/* Background */}
      <Animated.View style={[styles.background, backgroundAnimatedStyle]} />

      {/* Central glow effect */}
      <Animated.View
        style={[styles.glow, glowAnimatedStyle, { backgroundColor: LIGHT_COLORS.glow }]}
      />

      {/* Sparkles */}
      {SPARKLES.map((sparkle, index) => (
        <Sparkle
          key={index}
          {...sparkle}
          progress={sparkleProgress}
          color={goldColor}
        />
      ))}

      {/* Gift box container */}
      <Animated.View style={[styles.giftContainer, boxAnimatedStyle]}>
        {/* Box base */}
        <Animated.View
          style={[
            styles.boxBase,
            boxAnimatedColorStyle,
            { shadowColor: LIGHT_COLORS.boxShadow },
          ]}
        >
          {/* Vertical ribbon */}
          <View style={[styles.verticalRibbon, { backgroundColor: goldColor }]} />
        </Animated.View>

        {/* Box lid with bow - positioned above the box */}
        <Animated.View style={[styles.lidContainer, lidAnimatedStyle]}>
          {/* Lid */}
          <Animated.View
            style={[
              styles.lid,
              boxAnimatedColorStyle,
              { shadowColor: LIGHT_COLORS.boxShadow },
            ]}
          >
            {/* Horizontal ribbon */}
            <View style={[styles.horizontalRibbon, { backgroundColor: goldColor }]} />
          </Animated.View>

          {/* Bow - positioned above the lid */}
          <View style={styles.bowContainer}>
            <View style={[styles.bowLoop, styles.bowLoopLeft, { backgroundColor: goldColor }]} />
            <View style={[styles.bowLoop, styles.bowLoopRight, { backgroundColor: goldColor }]} />
            <View style={[styles.bowKnot, { backgroundColor: goldDarkColor }]} />
          </View>
        </Animated.View>
      </Animated.View>

      {/* Text */}
      <Animated.View style={[styles.textContainer, textAnimatedStyle]}>
        <Animated.Text style={[styles.title, titleAnimatedStyle]}>Gift me!</Animated.Text>
        <Animated.Text style={[styles.subtitle, subtitleAnimatedStyle]}>
          Wishes made simple
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  glow: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  sparkle: {
    position: "absolute",
  },
  giftContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  boxBase: {
    width: 120,
    height: 80,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    overflow: "hidden",
    alignItems: "center",
  },
  verticalRibbon: {
    position: "absolute",
    width: 24,
    height: 130,
    top: -25,
    borderRadius: 4,
  },
  lidContainer: {
    position: "absolute",
    top: -25,
    alignItems: "center",
  },
  lid: {
    width: 130,
    height: 30,
    borderRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    overflow: "hidden",
    justifyContent: "center",
  },
  horizontalRibbon: {
    position: "absolute",
    top: 8,
    left: 0,
    right: 0,
    height: 14,
    borderRadius: 3,
  },
  bowContainer: {
    position: "absolute",
    top: -25,
    width: 50,
    height: 30,
    alignItems: "center",
  },
  bowLoop: {
    position: "absolute",
    width: 28,
    height: 20,
    borderRadius: 14,
    top: 6,
  },
  bowLoopLeft: {
    left: -3,
    transform: [{ rotate: "-20deg" }],
  },
  bowLoopRight: {
    right: -3,
    transform: [{ rotate: "20deg" }],
  },
  bowKnot: {
    position: "absolute",
    width: 18,
    height: 14,
    borderRadius: 9,
    top: 10,
  },
  textContainer: {
    marginTop: 40,
    alignItems: "center",
  },
  title: {
    fontFamily: "Nunito_700Bold",
    fontSize: 36,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "DMSans_400Regular",
    fontSize: 16,
  },
});

export default SplashAnimation;
