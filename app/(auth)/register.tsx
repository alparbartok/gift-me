import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { router, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { Gift, Mail, Lock, User, Eye, EyeOff } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeInUp, FadeInDown } from "react-native-reanimated";

import { firebaseAuth, firestore } from "@/lib/firebase";
import { handleFirebaseError, logError } from "@/lib/utils/errorHandler";
import { generateShareCode } from "@/lib/utils/shareCodeGenerator";
import { registerSchema, type RegisterInput } from "@/schemas/user.schema";
import { createDefaultUserSettings } from "@/domain/entities/User";
import { COLLECTIONS } from "@/config/constants";
import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

export default function RegisterScreen() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification } = useHaptics();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    setIsLoading(true);
    setError(null);

    try {
      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(
        firebaseAuth,
        data.email,
        data.password
      );

      // Update display name in Firebase Auth
      await updateProfile(userCredential.user, {
        displayName: data.displayName,
      });

      // Generate unique share code
      const shareCode = generateShareCode();

      // Create user document in Firestore
      const userDocRef = doc(
        firestore,
        COLLECTIONS.USERS,
        userCredential.user.uid
      );
      await setDoc(userDocRef, {
        uid: userCredential.user.uid,
        email: data.email,
        displayName: data.displayName,
        photoURL: null,
        birthday: null,
        shareCode,
        expoTokens: [],
        onboardingCompleted: false,
        settings: createDefaultUserSettings(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Create share code lookup document
      const shareCodeDocRef = doc(firestore, COLLECTIONS.SHARE_CODES, shareCode);
      await setDoc(shareCodeDocRef, {
        code: shareCode,
        userId: userCredential.user.uid,
        createdAt: serverTimestamp(),
        expiresAt: null,
        accessCount: 0,
      });

      notification("success");
      router.replace("/(main)/(home)");
    } catch (err) {
      const appError = handleFirebaseError(err);
      logError(appError, "Register");
      setError(appError.message);
      notification("error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 py-8">
            {/* Header */}
            <Animated.View
              entering={FadeInUp.delay(100).springify()}
              className="mb-6 items-center"
            >
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                <Gift size={32} color={colors.plum[500]} strokeWidth={1.5} />
              </View>
              <Text className="mb-2 font-display text-2xl text-neutral-800 dark:text-neutral-100">
                Create Account
              </Text>
              <Text className="text-center font-body text-base text-neutral-500 dark:text-neutral-400">
                Join Gift Me! and start creating your wishlist
              </Text>
            </Animated.View>

            {/* Error Message */}
            {error && (
              <View className="mb-4 rounded-lg bg-red-50 p-3 dark:bg-red-900/30">
                <Text className="text-center font-body text-sm text-red-600 dark:text-red-400">
                  {error}
                </Text>
              </View>
            )}

            {/* Form */}
            <Animated.View
              entering={FadeInUp.delay(200).springify()}
              className="mb-6"
            >
              {/* Name Field */}
              <View className="mb-4">
                <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                  Name
                </Text>
                <Controller
                  control={control}
                  name="displayName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View
                      className={`flex-row items-center rounded-lg border bg-cream px-4 py-3 dark:bg-neutral-800 ${
                        errors.displayName
                          ? "border-error"
                          : "border-neutral-200 dark:border-neutral-700"
                      }`}
                    >
                      <User
                        size={20}
                        color={isDark ? colors.neutral[500] : colors.neutral[400]}
                      />
                      <TextInput
                        className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                        placeholder="Enter your name"
                        placeholderTextColor={
                          isDark ? colors.neutral[500] : colors.neutral[400]
                        }
                        autoComplete="name"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                      />
                    </View>
                  )}
                />
                {errors.displayName && (
                  <Text className="mt-1 font-body text-sm text-error">
                    {errors.displayName.message}
                  </Text>
                )}
              </View>

              {/* Email Field */}
              <View className="mb-4">
                <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                  Email
                </Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View
                      className={`flex-row items-center rounded-lg border bg-cream px-4 py-3 dark:bg-neutral-800 ${
                        errors.email
                          ? "border-error"
                          : "border-neutral-200 dark:border-neutral-700"
                      }`}
                    >
                      <Mail
                        size={20}
                        color={isDark ? colors.neutral[500] : colors.neutral[400]}
                      />
                      <TextInput
                        className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                        placeholder="Enter your email"
                        placeholderTextColor={
                          isDark ? colors.neutral[500] : colors.neutral[400]
                        }
                        autoCapitalize="none"
                        autoComplete="email"
                        keyboardType="email-address"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                      />
                    </View>
                  )}
                />
                {errors.email && (
                  <Text className="mt-1 font-body text-sm text-error">
                    {errors.email.message}
                  </Text>
                )}
              </View>

              {/* Password Field */}
              <View className="mb-4">
                <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                  Password
                </Text>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View
                      className={`flex-row items-center rounded-lg border bg-cream px-4 py-3 dark:bg-neutral-800 ${
                        errors.password
                          ? "border-error"
                          : "border-neutral-200 dark:border-neutral-700"
                      }`}
                    >
                      <Lock
                        size={20}
                        color={isDark ? colors.neutral[500] : colors.neutral[400]}
                      />
                      <TextInput
                        className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                        placeholder="Create a password"
                        placeholderTextColor={
                          isDark ? colors.neutral[500] : colors.neutral[400]
                        }
                        secureTextEntry={!showPassword}
                        autoComplete="new-password"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                      />
                      <Pressable onPress={() => setShowPassword(!showPassword)}>
                        {showPassword ? (
                          <EyeOff
                            size={20}
                            color={isDark ? colors.neutral[500] : colors.neutral[400]}
                          />
                        ) : (
                          <Eye
                            size={20}
                            color={isDark ? colors.neutral[500] : colors.neutral[400]}
                          />
                        )}
                      </Pressable>
                    </View>
                  )}
                />
                {errors.password && (
                  <Text className="mt-1 font-body text-sm text-error">
                    {errors.password.message}
                  </Text>
                )}
              </View>

              {/* Confirm Password Field */}
              <View className="mb-4">
                <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                  Confirm Password
                </Text>
                <Controller
                  control={control}
                  name="confirmPassword"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View
                      className={`flex-row items-center rounded-lg border bg-cream px-4 py-3 dark:bg-neutral-800 ${
                        errors.confirmPassword
                          ? "border-error"
                          : "border-neutral-200 dark:border-neutral-700"
                      }`}
                    >
                      <Lock
                        size={20}
                        color={isDark ? colors.neutral[500] : colors.neutral[400]}
                      />
                      <TextInput
                        className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                        placeholder="Confirm your password"
                        placeholderTextColor={
                          isDark ? colors.neutral[500] : colors.neutral[400]
                        }
                        secureTextEntry={!showConfirmPassword}
                        autoComplete="new-password"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                      />
                      <Pressable
                        onPress={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff
                            size={20}
                            color={isDark ? colors.neutral[500] : colors.neutral[400]}
                          />
                        ) : (
                          <Eye
                            size={20}
                            color={isDark ? colors.neutral[500] : colors.neutral[400]}
                          />
                        )}
                      </Pressable>
                    </View>
                  )}
                />
                {errors.confirmPassword && (
                  <Text className="mt-1 font-body text-sm text-error">
                    {errors.confirmPassword.message}
                  </Text>
                )}
              </View>
            </Animated.View>

            {/* Sign Up Button */}
            <Animated.View entering={FadeInDown.delay(300).springify()}>
              <AnimatedButton
                title="Create Account"
                onPress={handleSubmit(onSubmit)}
                loading={isLoading}
                disabled={isLoading}
                size="lg"
                hapticStyle="medium"
              />
            </Animated.View>

            {/* Sign In Link */}
            <View className="mt-6 flex-row justify-center">
              <Text className="font-body text-base text-neutral-600 dark:text-neutral-400">
                Already have an account?{" "}
              </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text className="font-body-semibold text-base text-plum-500">
                    Sign In
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
