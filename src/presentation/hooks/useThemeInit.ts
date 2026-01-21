import { useEffect } from "react";
import { Appearance } from "react-native";
import { colorScheme as nativeWindColorScheme } from "nativewind";
import { useUIStore } from "@/stores/uiStore";

/**
 * Hook to initialize and manage theme based on user preference.
 * Should be called once at the root of the app.
 */
export function useThemeInit() {
  const colorScheme = useUIStore((state) => state.colorScheme);
  const initializeTheme = useUIStore((state) => state.initializeTheme);

  // Initialize theme on mount
  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  // Listen for system theme changes when "system" is selected
  useEffect(() => {
    if (colorScheme !== "system") return;

    const subscription = Appearance.addChangeListener(
      ({ colorScheme: systemScheme }) => {
        nativeWindColorScheme.set(systemScheme || "light");
      }
    );

    return () => subscription.remove();
  }, [colorScheme]);
}
