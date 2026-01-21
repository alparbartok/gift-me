import { Tabs } from "expo-router";
import { AnimatedTabBar } from "@/src/presentation/components/navigation/AnimatedTabBar";

export default function MainLayout() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: "My Wishlist",
        }}
      />
      <Tabs.Screen
        name="(connections)"
        options={{
          title: "Friends",
        }}
      />
      <Tabs.Screen
        name="(groups)"
        options={{
          title: "Groups",
        }}
      />
      <Tabs.Screen
        name="(profile)"
        options={{
          title: "Profile",
        }}
      />
    </Tabs>
  );
}
