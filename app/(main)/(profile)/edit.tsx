import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Calendar } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import DateTimePicker from "@react-native-community/datetimepicker";
import { updateProfile } from "firebase/auth";

import { useAuthStore } from "@/stores/authStore";
import { userProfileSchema, type UserProfile } from "@/schemas/user.schema";
import { colors } from "@/config/theme";
import { firebaseAuth } from "@/lib/firebase";
import { UserRepository } from "@/src/data/repositories";

export default function EditProfileScreen() {
  const { firebaseUser, user, setUser, setFirebaseUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<UserProfile>({
    resolver: zodResolver(userProfileSchema),
    defaultValues: {
      displayName: firebaseUser?.displayName || "",
      birthday: user?.birthday ?? null,
    },
  });

  const birthday = watch("birthday");

  const formatBirthday = (date: Date | null) => {
    if (!date) return "Tap to set birthday";
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleDateChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setValue("birthday", selectedDate);
    }
  };

  const onSubmit = async (data: UserProfile) => {
    setIsLoading(true);
    setError(null);

    try {
      // Update Firebase Auth profile (display name)
      if (firebaseAuth.currentUser && data.displayName !== firebaseUser?.displayName) {
        await updateProfile(firebaseAuth.currentUser, {
          displayName: data.displayName,
        });
        // Update the auth store with the new user
        setFirebaseUser(firebaseAuth.currentUser);
      }

      // Update Firestore user document (birthday)
      if (user && firebaseAuth.currentUser) {
        await UserRepository.update(firebaseAuth.currentUser.uid, {
          displayName: data.displayName,
          birthday: data.birthday,
        });
        // Update local user state
        setUser({
          ...user,
          displayName: data.displayName,
          birthday: data.birthday ?? null,
        });
      }

      router.back();
    } catch (err) {
      console.error("Error updating profile:", err);
      setError("Failed to update profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-warmWhite dark:bg-neutral-900" contentContainerStyle={{ padding: 16 }}>
      {/* Avatar */}
      <View className="mb-6 items-center">
        <View className="mb-4 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
          <Text className="text-4xl font-bold text-plum-500">
            {firebaseUser?.displayName?.charAt(0)?.toUpperCase() ||
              firebaseUser?.email?.charAt(0)?.toUpperCase() ||
              "?"}
          </Text>
        </View>
        <Pressable>
          <Text className="text-base font-medium text-plum-500">
            Change Photo
          </Text>
        </Pressable>
      </View>

      {/* Error Message */}
      {error && (
        <View className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3">
          <Text className="text-center text-sm text-red-600 dark:text-red-400">{error}</Text>
        </View>
      )}

      {/* Display Name */}
      <View className="mb-4">
        <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Name</Text>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              className={`flex-row items-center rounded-xl border bg-cream dark:bg-neutral-800 px-4 py-3 ${
                errors.displayName ? "border-red-500" : "border-neutral-200 dark:border-neutral-700"
              }`}
            >
              <User size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
              <TextInput
                className="ml-3 flex-1 py-1 text-base text-neutral-800 dark:text-neutral-100"
                placeholder="Your name"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            </View>
          )}
        />
        {errors.displayName && (
          <Text className="mt-1 text-sm text-red-500">
            {errors.displayName.message}
          </Text>
        )}
      </View>

      {/* Birthday */}
      <View className="mb-6">
        <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Birthday</Text>
        <Pressable
          onPress={() => setShowDatePicker(true)}
          className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3"
        >
          <Calendar size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
          <Text
            className={`ml-3 flex-1 text-base ${
              birthday
                ? "text-neutral-800 dark:text-neutral-100"
                : "text-neutral-400 dark:text-neutral-500"
            }`}
          >
            {formatBirthday(birthday ?? null)}
          </Text>
        </Pressable>
        <Text className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Your friends will be reminded before your birthday
        </Text>

        {/* Date Picker */}
        {showDatePicker && (
          <View className="mt-3 overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800">
            <View style={{ height: Platform.OS === "ios" ? 200 : undefined }}>
              <DateTimePicker
                value={birthday || new Date(2000, 0, 1)}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
                maximumDate={new Date()}
                minimumDate={new Date(1920, 0, 1)}
                themeVariant={isDark ? "dark" : "light"}
                style={{ height: 200 }}
              />
            </View>
            {Platform.OS === "ios" && (
              <Pressable
                onPress={() => setShowDatePicker(false)}
                className="items-center border-t border-neutral-200 dark:border-neutral-700 bg-plum-500 py-3"
              >
                <Text className="text-base font-semibold text-white">Done</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Save Button */}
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
          <Text className="text-lg font-semibold text-white">Save Changes</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
