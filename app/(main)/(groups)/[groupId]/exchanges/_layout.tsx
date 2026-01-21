import { Stack } from "expo-router";
import { useColorScheme } from "react-native";
import { colors } from "@/config/theme";

export default function ExchangesLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const headerStyles = {
    headerStyle: {
      backgroundColor: isDark ? colors.neutral[800] : colors.cream,
    },
    headerTintColor: colors.plum[500],
    headerTitleStyle: {
      fontFamily: "Nunito_600SemiBold",
      fontSize: 17,
      color: isDark ? colors.neutral[100] : colors.neutral[800],
    },
  };

  return (
    <Stack screenOptions={headerStyles}>
      <Stack.Screen
        name="index"
        options={{
          headerShown: true,
          headerTitle: "Gift Exchanges",
        }}
      />
      <Stack.Screen
        name="create"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Create Exchange",
        }}
      />
      <Stack.Screen
        name="[exchangeId]"
        options={{
          headerShown: true,
          headerTitle: "Exchange",
        }}
      />
    </Stack>
  );
}
