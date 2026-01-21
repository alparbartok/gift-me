import { Stack } from "expo-router";
import { useColorScheme } from "react-native";
import { colors } from "@/config/theme";

export default function HomeLayout() {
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
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen
        name="add-item"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Add Item",
          ...headerStyles,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          headerShown: true,
          headerTitle: "Item Details",
          ...headerStyles,
        }}
      />
      <Stack.Screen
        name="edit/[id]"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Edit Item",
          ...headerStyles,
        }}
      />
    </Stack>
  );
}
