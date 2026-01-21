import { useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithCredential,
  OAuthProvider,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase";
import { UserRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "@/src/domain/entities";
import { QUERY_KEYS } from "@/config/constants";

// Types for auth operations
interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterCredentials {
  email: string;
  password: string;
  displayName: string;
}

export const useAuth = () => {
  const queryClient = useQueryClient();
  const {
    firebaseUser,
    user,
    isLoading,
    isAuthenticated,
    hasCheckedAuth,
    setFirebaseUser,
    setUser,
    setIsLoading,
    setAuthenticated,
    setHasCheckedAuth,
    signOut: logoutStore,
  } = useAuthStore();

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser) {
        // Fetch user profile from Firestore
        const userProfile = await UserRepository.getById(fbUser.uid);
        setUser(userProfile);
        setAuthenticated(true);
      }

      setIsLoading(false);
      setHasCheckedAuth(true);
    });

    return unsubscribe;
  }, [setFirebaseUser, setUser, setIsLoading, setAuthenticated, setHasCheckedAuth]);

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: LoginCredentials) => {
      const userCredential = await signInWithEmailAndPassword(
        firebaseAuth,
        email,
        password
      );
      return userCredential.user;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER] });
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async ({ email, password, displayName }: RegisterCredentials) => {
      // Create Firebase auth user
      const userCredential = await createUserWithEmailAndPassword(
        firebaseAuth,
        email,
        password
      );

      // Update display name
      await updateProfile(userCredential.user, { displayName });

      // Generate unique share code
      const shareCode = await UserRepository.generateUniqueShareCode();

      // Create user profile in Firestore
      const userProfile = await UserRepository.create({
        uid: userCredential.user.uid,
        email: email.toLowerCase(),
        displayName,
        photoURL: null,
        birthday: null,
        shareCode,
        expoTokens: [],
        onboardingCompleted: false,
        settings: {
          birthdayRemindersEnabled: true,
          reminderDaysBefore: 7,
          privacyLevel: "connections_only",
        },
      });

      return { firebaseUser: userCredential.user, userProfile };
    },
    onSuccess: ({ userProfile }) => {
      setUser(userProfile);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER] });
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await signOut(firebaseAuth);
    },
    onSuccess: () => {
      logoutStore();
      queryClient.clear();
    },
  });

  // Password reset mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      await sendPasswordResetEmail(firebaseAuth, email);
    },
  });

  // Google Sign In (for use with expo-google-sign-in or similar)
  const googleSignInMutation = useMutation({
    mutationFn: async (idToken: string) => {
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(firebaseAuth, credential);

      // Check if user exists
      let userProfile = await UserRepository.getById(userCredential.user.uid);

      if (!userProfile) {
        // Create new user profile
        const shareCode = await UserRepository.generateUniqueShareCode();
        userProfile = await UserRepository.create({
          uid: userCredential.user.uid,
          email: userCredential.user.email ?? "",
          displayName: userCredential.user.displayName ?? "User",
          photoURL: userCredential.user.photoURL,
          birthday: null,
          shareCode,
          expoTokens: [],
          onboardingCompleted: false,
          settings: {
            birthdayRemindersEnabled: true,
            reminderDaysBefore: 7,
            privacyLevel: "connections_only",
          },
        });
      }

      return { firebaseUser: userCredential.user, userProfile };
    },
    onSuccess: ({ userProfile }) => {
      setUser(userProfile);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER] });
    },
  });

  // Apple Sign In (for use with expo-apple-authentication)
  const appleSignInMutation = useMutation({
    mutationFn: async ({
      idToken,
      nonce,
    }: {
      idToken: string;
      nonce: string;
    }) => {
      const provider = new OAuthProvider("apple.com");
      const credential = provider.credential({ idToken, rawNonce: nonce });
      const userCredential = await signInWithCredential(firebaseAuth, credential);

      // Check if user exists
      let userProfile = await UserRepository.getById(userCredential.user.uid);

      if (!userProfile) {
        // Create new user profile
        const shareCode = await UserRepository.generateUniqueShareCode();
        userProfile = await UserRepository.create({
          uid: userCredential.user.uid,
          email: userCredential.user.email ?? "",
          displayName: userCredential.user.displayName ?? "User",
          photoURL: userCredential.user.photoURL,
          birthday: null,
          shareCode,
          expoTokens: [],
          onboardingCompleted: false,
          settings: {
            birthdayRemindersEnabled: true,
            reminderDaysBefore: 7,
            privacyLevel: "connections_only",
          },
        });
      }

      return { firebaseUser: userCredential.user, userProfile };
    },
    onSuccess: ({ userProfile }) => {
      setUser(userProfile);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER] });
    },
  });

  return {
    // State
    firebaseUser,
    user,
    isLoading,
    isAuthenticated,
    hasCheckedAuth,

    // Actions
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    resetPassword: resetPasswordMutation.mutateAsync,
    googleSignIn: googleSignInMutation.mutateAsync,
    appleSignIn: appleSignInMutation.mutateAsync,

    // Loading states
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isResettingPassword: resetPasswordMutation.isPending,

    // Errors
    loginError: loginMutation.error,
    registerError: registerMutation.error,
    logoutError: logoutMutation.error,
    resetPasswordError: resetPasswordMutation.error,
  };
};
