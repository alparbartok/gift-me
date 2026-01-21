import React from "react";
import { ScrollView } from "react-native";
import { useColorScheme } from "nativewind";

import { ShareSheet } from "@/src/presentation/components/share";
import { useAuthStore } from "@/stores/authStore";
import { lightTheme, darkTheme } from "@/config/theme";

export default function ShareScreen() {
  const { user } = useAuthStore();
  const shareCode = user?.shareCode || "";
  const displayName = user?.displayName || "User";
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ScrollView
      className="flex-1 bg-warmWhite dark:bg-neutral-900"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <ShareSheet shareCode={shareCode} displayName={displayName} />
    </ScrollView>
  );
}
