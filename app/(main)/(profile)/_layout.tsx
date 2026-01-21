import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { colors } from "@/config/theme";

export default function ProfileLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const headerStyle = {
    backgroundColor: isDark ? colors.neutral[900] : colors.cream,
  };

  const headerTintColor = isDark ? colors.neutral[100] : colors.neutral[800];

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle,
        headerTintColor,
        headerTitleStyle: {
          fontFamily: "Nunito_600SemiBold",
        },
        headerBackTitle: "Back",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="edit"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Edit Profile",
        }}
      />
      <Stack.Screen
        name="share"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Share Wishlist",
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          headerShown: true,
          headerTitle: "Settings",
        }}
      />
    </Stack>
  );
}
