import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react-native";
import { useColorScheme } from "nativewind";

import { firebaseAuth } from "@/lib/firebase";
import { handleFirebaseError, logError } from "@/lib/utils/errorHandler";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/schemas/user.schema";
import { colors } from "@/config/theme";

export default function ForgotPasswordScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const {
    control,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setIsLoading(true);
    setError(null);

    try {
      await sendPasswordResetEmail(firebaseAuth, data.email);
      setIsSuccess(true);
    } catch (err) {
      const appError = handleFirebaseError(err);
      logError(appError, "ForgotPassword");
      setError(appError.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900">
        <View className="flex-1 items-center justify-center px-6">
          <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <CheckCircle size={48} color={colors.success[500]} />
          </View>

          <Text className="mb-4 text-center text-2xl font-bold text-neutral-800 dark:text-neutral-100">
            Check Your Email
          </Text>

          <Text className="mb-8 text-center text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            We've sent a password reset link to{"\n"}
            <Text className="font-semibold text-neutral-800 dark:text-neutral-100">
              {getValues("email")}
            </Text>
          </Text>

          <Link href="/(auth)/login" asChild>
            <Pressable className="w-full items-center justify-center rounded-xl bg-plum-500 py-4 active:bg-plum-600">
              <Text className="text-lg font-semibold text-white">
                Back to Sign In
              </Text>
            </Pressable>
          </Link>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 px-6 py-8">
          {/* Back Button */}
          <Pressable
            onPress={() => router.back()}
            className="mb-8 h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800"
          >
            <ArrowLeft size={24} color={isDark ? colors.neutral[300] : colors.neutral[700]} />
          </Pressable>

          {/* Header */}
          <View className="mb-8">
            <Text className="mb-2 text-2xl font-bold text-neutral-800 dark:text-neutral-100">
              Reset Password
            </Text>
            <Text className="text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
              Enter your email address and we'll send you a link to reset your
              password.
            </Text>
          </View>

          {/* Error Message */}
          {error && (
            <View className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3">
              <Text className="text-center text-sm text-red-600 dark:text-red-400">{error}</Text>
            </View>
          )}

          {/* Form */}
          <View className="mb-6">
            <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Email</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <View
                  className={`flex-row items-center rounded-xl border bg-cream dark:bg-neutral-800 px-4 py-3 ${
                    errors.email ? "border-red-500" : "border-neutral-200 dark:border-neutral-700"
                  }`}
                >
                  <Mail size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
                  <TextInput
                    className="ml-3 flex-1 text-base text-neutral-800 dark:text-neutral-100"
                    placeholder="Enter your email"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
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
              <Text className="mt-1 text-sm text-red-500">
                {errors.email.message}
              </Text>
            )}
          </View>

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
            className={`items-center justify-center rounded-xl py-4 ${
              isLoading ? "bg-plum-300" : "bg-plum-500 active:bg-plum-600"
            }`}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-lg font-semibold text-white">
                Send Reset Link
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
