import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { Redirect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuthStore } from "@/stores/authStore";
import { STORAGE_KEYS } from "@/config/constants";
import { colors } from "@/config/theme";

export default function Index() {
  const { isAuthenticated, hasCheckedAuth, isLoading, isGuest, restoreGuestSession } = useAuthStore();
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean | null>(null);
  const [hasCheckedGuestSession, setHasCheckedGuestSession] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const completed = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
        setHasCompletedOnboarding(completed === "true");
      } catch (error) {
        console.error("Error checking onboarding status:", error);
        setHasCompletedOnboarding(false);
      }
    };

    checkOnboarding();
  }, []);

  // Check for existing guest session
  useEffect(() => {
    const checkGuestSession = async () => {
      if (!isAuthenticated && hasCheckedAuth && !isGuest) {
        await restoreGuestSession();
      }
      setHasCheckedGuestSession(true);
    };

    if (hasCheckedAuth) {
      checkGuestSession();
    }
  }, [hasCheckedAuth, isAuthenticated, isGuest, restoreGuestSession]);

  // Show loading while checking auth state, guest session, and onboarding
  if (isLoading || !hasCheckedAuth || hasCompletedOnboarding === null || !hasCheckedGuestSession) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  // If authenticated or in guest mode, go to main app
  if (isAuthenticated || isGuest) {
    return <Redirect href="/(main)/(home)" />;
  }

  // If not authenticated and hasn't completed onboarding, show onboarding
  if (!hasCompletedOnboarding) {
    return <Redirect href="/(onboarding)" />;
  }

  // If not authenticated but completed onboarding, show login
  return <Redirect href="/(auth)/login" />;
}
