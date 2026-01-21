import { useEffect } from "react";
import { View, Text } from "react-native";
import { Gift } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  FadeInUp,
  FadeInDown,
} from "react-native-reanimated";

import { colors, animation } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";

interface WelcomePageProps {
  width: number;
  onNext: () => void;
}

export function WelcomePage({ width, onNext }: WelcomePageProps) {
  const iconScale = useSharedValue(0);
  const iconRotate = useSharedValue(0);

  useEffect(() => {
    // Entrance animation for icon
    iconScale.value = withDelay(
      200,
      withSpring(1, animation.springs.celebration)
    );
    // Playful wiggle
    iconRotate.value = withDelay(
      500,
      withSequence(
        withSpring(-10, { damping: 4 }),
        withSpring(10, { damping: 4 }),
        withSpring(-5, { damping: 6 }),
        withSpring(0, { damping: 8 })
      )
    );
  }, []);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: iconScale.value },
      { rotate: `${iconRotate.value}deg` },
    ],
  }));

  return (
    <View style={{ width, flex: 1, paddingHorizontal: 24 }}>
      {/* Hero Section */}
      <View className="flex-1 items-center justify-center">
        <Animated.View
          style={[
            {
              marginBottom: 32,
              height: 128,
              width: 128,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 64,
              backgroundColor: colors.plum[100],
            },
            iconAnimatedStyle,
          ]}
        >
          <Gift size={64} color={colors.plum[500]} strokeWidth={1.5} />
        </Animated.View>

        <Animated.Text
          entering={FadeInUp.delay(300).springify()}
          className="mb-4 text-center font-display text-4xl text-neutral-800"
        >
          Gift Me!
        </Animated.Text>

        <Animated.Text
          entering={FadeInUp.delay(400).springify()}
          className="mb-8 text-center font-body text-lg leading-relaxed text-neutral-600"
        >
          Create your wishlist, share it with friends and family, and never
          receive unwanted gifts again.
        </Animated.Text>
      </View>

      {/* Bottom Section */}
      <Animated.View entering={FadeInDown.delay(500).springify()}>
        <AnimatedButton
          title="Get Started"
          onPress={onNext}
          size="lg"
          hapticStyle="medium"
        />

        <Text className="mt-6 text-center font-body text-sm text-neutral-400">
          Swipe to learn more about Gift Me!
        </Text>
      </Animated.View>
    </View>
  );
}

export default WelcomePage;
