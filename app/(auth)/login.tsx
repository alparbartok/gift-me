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
import { signInWithEmailAndPassword } from "firebase/auth";
import { Gift, Mail, Lock, Eye, EyeOff, User } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeInUp, FadeInDown } from "react-native-reanimated";

import { firebaseAuth } from "@/lib/firebase";
import { handleFirebaseError, logError } from "@/lib/utils/errorHandler";
import { loginSchema, type LoginInput } from "@/schemas/user.schema";
import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { useAuthStore } from "@/stores/authStore";

export default function LoginScreen() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification } = useHaptics();
  const { startGuestSession } = useAuthStore();

  const handleGuestMode = async () => {
    notification("success");
    await startGuestSession();
    router.replace("/(main)/(home)");
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    setError(null);

    try {
      await signInWithEmailAndPassword(firebaseAuth, data.email, data.password);
      notification("success");
      router.replace("/(main)/(home)");
    } catch (err) {
      const appError = handleFirebaseError(err);
      logError(appError, "Login");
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
              className="mb-8 items-center"
            >
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                <Gift size={32} color={colors.plum[500]} strokeWidth={1.5} />
              </View>
              <Text className="mb-2 font-display text-2xl text-neutral-800 dark:text-neutral-100">
                Welcome Back
              </Text>
              <Text className="text-center font-body text-base text-neutral-500 dark:text-neutral-400">
                Sign in to access your wishlist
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
                        placeholder="Enter your password"
                        placeholderTextColor={
                          isDark ? colors.neutral[500] : colors.neutral[400]
                        }
                        secureTextEntry={!showPassword}
                        autoComplete="password"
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

              {/* Forgot Password Link */}
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable className="self-end">
                  <Text className="font-body-medium text-sm text-plum-500">
                    Forgot password?
                  </Text>
                </Pressable>
              </Link>
            </Animated.View>

            {/* Sign In Button */}
            <Animated.View entering={FadeInDown.delay(300).springify()}>
              <AnimatedButton
                title="Sign In"
                onPress={handleSubmit(onSubmit)}
                loading={isLoading}
                disabled={isLoading}
                size="lg"
                hapticStyle="medium"
              />
            </Animated.View>

            {/* Divider */}
            <View className="my-6 flex-row items-center">
              <View className="flex-1 border-b border-neutral-200 dark:border-neutral-700" />
              <Text className="mx-4 font-body text-sm text-neutral-500 dark:text-neutral-400">
                or continue with
              </Text>
              <View className="flex-1 border-b border-neutral-200 dark:border-neutral-700" />
            </View>

            {/* Social Login Buttons */}
            <View className="mb-8 flex-row gap-4">
              <AnimatedButton
                title="Google"
                variant="outline"
                onPress={() => {}}
                fullWidth={false}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title="Apple"
                variant="outline"
                onPress={() => {}}
                fullWidth={false}
                style={{ flex: 1 }}
              />
            </View>

            {/* Sign Up Link */}
            <View className="flex-row justify-center">
              <Text className="font-body text-base text-neutral-600 dark:text-neutral-400">
                Don't have an account?{" "}
              </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text className="font-body-semibold text-base text-plum-500">
                    Sign Up
                  </Text>
                </Pressable>
              </Link>
            </View>

            {/* Guest Mode */}
            <View className="mt-4">
              <AnimatedButton
                title="Continue as Guest"
                variant="ghost"
                onPress={handleGuestMode}
                leftIcon={<User size={18} color={isDark ? colors.neutral[400] : colors.neutral[500]} />}
                size="md"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
