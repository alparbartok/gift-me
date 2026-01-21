import { useEffect } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Sparkles, ArrowRight, User } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withRepeat,
  withSequence,
  FadeInUp,
  FadeInDown,
} from "react-native-reanimated";

import { colors, animation } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { STORAGE_KEYS } from "@/config/constants";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { useAuthStore } from "@/stores/authStore";

interface GetStartedPageProps {
  width: number;
  onPrevious: () => void;
}

export function GetStartedPage({ width, onPrevious }: GetStartedPageProps) {
  const iconScale = useSharedValue(0);
  const sparkleRotate = useSharedValue(0);
  const { notification } = useHaptics();
  const { startGuestSession } = useAuthStore();

  useEffect(() => {
    // Entrance animation
    iconScale.value = withDelay(
      200,
      withSpring(1, animation.springs.celebration)
    );
    // Continuous gentle sparkle rotation
    sparkleRotate.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withSpring(5, { damping: 10 }),
          withSpring(-5, { damping: 10 })
        ),
        -1,
        true
      )
    );
  }, []);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: iconScale.value },
      { rotate: `${sparkleRotate.value}deg` },
    ],
  }));

  const handleCreateAccount = async () => {
    notification("success");
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, "true");
    router.replace("/(auth)/register");
  };

  const handleSignIn = async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, "true");
    router.replace("/(auth)/login");
  };

  const handleGuestMode = async () => {
    notification("success");
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, "true");
    await startGuestSession();
    router.replace("/(main)/(home)");
  };

  return (
    <View style={{ width, flex: 1, paddingHorizontal: 24 }}>
      {/* Header */}
      <View className="flex-1 items-center justify-center">
        <Animated.View
          style={[
            {
              marginBottom: 32,
              height: 96,
              width: 96,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 48,
              backgroundColor: colors.gold[100],
            },
            iconAnimatedStyle,
          ]}
        >
          <Sparkles size={48} color={colors.gold[400]} strokeWidth={1.5} />
        </Animated.View>

        <Animated.Text
          entering={FadeInUp.delay(300).springify()}
          className="mb-4 text-center font-display text-3xl text-neutral-800"
        >
          Ready to Start?
        </Animated.Text>

        <Animated.Text
          entering={FadeInUp.delay(400).springify()}
          className="mb-8 text-center font-body text-lg leading-relaxed text-neutral-600"
        >
          Create your account and start building your wishlist in seconds.
        </Animated.Text>
      </View>

      {/* Buttons */}
      <Animated.View entering={FadeInDown.delay(500).springify()}>
        <AnimatedButton
          title="Create Account"
          onPress={handleCreateAccount}
          size="lg"
          hapticStyle="medium"
          rightIcon={<ArrowRight size={20} color="white" />}
        />

        <AnimatedButton
          title="I already have an account"
          variant="outline"
          onPress={handleSignIn}
          size="lg"
          style={{ marginTop: 16 }}
        />

        <AnimatedButton
          title="Continue as Guest"
          variant="ghost"
          onPress={handleGuestMode}
          size="md"
          leftIcon={<User size={18} color={colors.neutral[500]} />}
          style={{ marginTop: 12 }}
        />

        <AnimatedButton
          title="Go Back"
          variant="ghost"
          onPress={onPrevious}
          size="md"
          style={{ marginTop: 8 }}
        />
      </Animated.View>
    </View>
  );
}

export default GetStartedPage;
