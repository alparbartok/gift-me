import "../global.css";
import { useEffect, useState, useRef } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import { GluestackUIProvider } from "@gluestack-ui/themed";
import { config } from "@gluestack-ui/config";
import { onAuthStateChanged } from "firebase/auth";
import { useColorScheme } from "nativewind";
import * as SplashScreen from "expo-splash-screen";

import { queryClient } from "@/lib/queryClient";
import { firebaseAuth } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { useThemeInit } from "@/src/presentation/hooks";
import { useCustomFonts } from "@/src/presentation/hooks/useFonts";
import { SplashAnimation } from "@/src/presentation/components/SplashAnimation";
import { BirthdayReminderService } from "@/src/data/services";
import { ConnectionRepository } from "@/src/data/repositories/ConnectionRepository";

// Prevent splash screen from auto-hiding until fonts are loaded
SplashScreen.preventAutoHideAsync();

function AuthStateListener() {
  const { setFirebaseUser, setIsLoading, setHasCheckedAuth } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      setFirebaseUser(user);
      setIsLoading(false);
      setHasCheckedAuth(true);
    });

    return () => unsubscribe();
  }, [setFirebaseUser, setIsLoading, setHasCheckedAuth]);

  return null;
}

// Check and schedule birthday reminders when user is authenticated
function BirthdayReminderListener() {
  const { user, firebaseUser, isGuest } = useAuthStore();
  const hasScheduled = useRef(false);

  useEffect(() => {
    // Only schedule reminders for authenticated users (not guests)
    if (!user || !firebaseUser || isGuest || hasScheduled.current) {
      return;
    }

    // Only run once per session
    hasScheduled.current = true;

    const scheduleReminders = async () => {
      try {
        // Get user's connections
        const connections = await ConnectionRepository.getConnections(user.uid);
        const acceptedConnections = connections.filter((c) => c.status === "accepted");

        // Check and schedule reminders
        await BirthdayReminderService.checkAndScheduleReminders(user, acceptedConnections);
      } catch (error) {
        console.error("Error scheduling birthday reminders:", error);
      }
    };

    scheduleReminders();
  }, [user, firebaseUser, isGuest]);

  return null;
}

function ThemeProvider({ children }: { children: React.ReactNode }) {
  useThemeInit();
  const { colorScheme } = useColorScheme();

  return (
    <>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      {children}
    </>
  );
}

export default function RootLayout() {
  const { fontsLoaded, fontError } = useCustomFonts();
  const [showAnimatedSplash, setShowAnimatedSplash] = useState(true);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Wait for fonts to load before rendering
  if (!fontsLoaded && !fontError) {
    return null;
  }

  // Show animated splash after fonts load
  if (showAnimatedSplash) {
    return (
      <SplashAnimation
        onAnimationComplete={() => setShowAnimatedSplash(false)}
      />
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <GluestackUIProvider config={config}>
            <ThemeProvider>
              <AuthStateListener />
              <BirthdayReminderListener />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(main)" />
                <Stack.Screen
                  name="wishlist/[shareCode]"
                  options={{
                    presentation: "modal",
                    headerShown: true,
                    headerTitle: "Shared Wishlist",
                  }}
                />
              </Stack>
            </ThemeProvider>
          </GluestackUIProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
