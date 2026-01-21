import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme as nativeWindColorScheme } from "nativewind";
import { Appearance } from "react-native";

type ColorScheme = "light" | "dark" | "system";

interface UIState {
  // Theme
  colorScheme: ColorScheme;
  setColorScheme: (scheme: ColorScheme) => void;
  initializeTheme: () => void;

  // Loading overlay
  isGlobalLoading: boolean;
  globalLoadingMessage: string | null;
  showGlobalLoading: (message?: string) => void;
  hideGlobalLoading: () => void;

  // Toast messages
  toastMessage: string | null;
  toastType: "success" | "error" | "info" | null;
  showToast: (message: string, type: "success" | "error" | "info") => void;
  hideToast: () => void;
}

// Helper to resolve "system" to actual light/dark
const resolveColorScheme = (scheme: ColorScheme): "light" | "dark" => {
  if (scheme === "system") {
    return Appearance.getColorScheme() || "light";
  }
  return scheme;
};

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      colorScheme: "light",

      setColorScheme: (colorScheme) => {
        set({ colorScheme });
        // Sync with NativeWind
        const resolved = resolveColorScheme(colorScheme);
        nativeWindColorScheme.set(resolved);
      },

      initializeTheme: () => {
        const { colorScheme } = get();
        const resolved = resolveColorScheme(colorScheme);
        nativeWindColorScheme.set(resolved);
      },

      isGlobalLoading: false,
      globalLoadingMessage: null,
      showGlobalLoading: (message) =>
        set({
          isGlobalLoading: true,
          globalLoadingMessage: message ?? null,
        }),
      hideGlobalLoading: () =>
        set({
          isGlobalLoading: false,
          globalLoadingMessage: null,
        }),

      toastMessage: null,
      toastType: null,
      showToast: (message, type) =>
        set({
          toastMessage: message,
          toastType: type,
        }),
      hideToast: () =>
        set({
          toastMessage: null,
          toastType: null,
        }),
    }),
    {
      name: "ui-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ colorScheme: state.colorScheme }),
    }
  )
);

export default useUIStore;
