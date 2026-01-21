import { create } from "zustand";
import { User as FirebaseUser } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import type { User } from "@/domain/entities";
import { STORAGE_KEYS } from "@/config/constants";

interface AuthState {
  // Firebase auth user
  firebaseUser: FirebaseUser | null;
  // App user profile from Firestore
  user: User | null;
  // Auth state
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCheckedAuth: boolean;
  // Guest mode state
  isGuest: boolean;
  guestId: string | null;
  // Actions
  setFirebaseUser: (user: FirebaseUser | null) => void;
  setUser: (user: User | null) => void;
  setIsLoading: (isLoading: boolean) => void;
  setAuthenticated: (isAuthenticated: boolean) => void;
  setHasCheckedAuth: (hasChecked: boolean) => void;
  signOut: () => void;
  // Guest mode actions
  startGuestSession: () => Promise<void>;
  endGuestSession: () => Promise<void>;
  restoreGuestSession: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  firebaseUser: null,
  user: null,
  isLoading: true,
  isAuthenticated: false,
  hasCheckedAuth: false,
  isGuest: false,
  guestId: null,

  setFirebaseUser: (firebaseUser) =>
    set({
      firebaseUser,
      isAuthenticated: !!firebaseUser,
      // Clear guest mode when authenticated
      isGuest: firebaseUser ? false : get().isGuest,
    }),

  setUser: (user) => set({ user }),

  setIsLoading: (isLoading) => set({ isLoading }),

  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),

  setHasCheckedAuth: (hasCheckedAuth) => set({ hasCheckedAuth }),

  signOut: () =>
    set({
      firebaseUser: null,
      user: null,
      isAuthenticated: false,
      isGuest: false,
      guestId: null,
    }),

  startGuestSession: async () => {
    // Generate a unique guest ID
    const guestId = Crypto.randomUUID();
    // Persist guest ID to AsyncStorage
    await AsyncStorage.setItem(STORAGE_KEYS.GUEST_ID, guestId);
    set({
      isGuest: true,
      guestId,
      isAuthenticated: false,
      firebaseUser: null,
      user: null,
      hasCheckedAuth: true,
      isLoading: false,
    });
  },

  endGuestSession: async () => {
    // Clear guest ID from AsyncStorage (but keep wishlist data for sync)
    await AsyncStorage.removeItem(STORAGE_KEYS.GUEST_ID);
    set({
      isGuest: false,
      guestId: null,
    });
  },

  restoreGuestSession: async () => {
    // Check if there's an existing guest session
    const storedGuestId = await AsyncStorage.getItem(STORAGE_KEYS.GUEST_ID);
    if (storedGuestId) {
      set({
        isGuest: true,
        guestId: storedGuestId,
        hasCheckedAuth: true,
        isLoading: false,
      });
      return true;
    }
    return false;
  },
}));

export default useAuthStore;
