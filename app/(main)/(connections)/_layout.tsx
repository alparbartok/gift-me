import { Stack } from "expo-router";

export default function ConnectionsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen
        name="add"
        options={{
          presentation: "modal",
          headerShown: true,
          headerTitle: "Add Friend",
        }}
      />
      <Stack.Screen name="[userId]" />
    </Stack>
  );
}
