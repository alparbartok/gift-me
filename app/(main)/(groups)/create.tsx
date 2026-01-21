import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useColorScheme } from "nativewind";

import { createGroupSchema, type CreateGroupInput } from "@/schemas/group.schema";
import { GROUP_COLORS } from "@/domain/entities/Group";
import { colors } from "@/config/theme";
import { GroupRepository } from "@/src/data/repositories";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

export default function CreateGroupScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(GROUP_COLORS[0]);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser, user } = useAuthStore();
  const { notification } = useHaptics();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateGroupInput>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: "",
      description: "",
      color: GROUP_COLORS[0],
    },
  });

  const onSubmit = async (data: CreateGroupInput) => {
    if (!firebaseUser) {
      setError("You must be logged in to create a group");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await GroupRepository.createGroup({
        ...data,
        color: selectedColor,
        creatorId: firebaseUser.uid,
        creatorInfo: {
          displayName: user?.displayName || firebaseUser.displayName || "User",
          photoURL: user?.photoURL || firebaseUser.photoURL || null,
          birthday: user?.birthday || null,
        },
      });

      notification("success");
      router.back();
    } catch (err) {
      console.error("Error creating group:", err);
      setError("Failed to create group. Please try again.");
      notification("error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-warmWhite dark:bg-neutral-900"
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      {/* Error Message */}
      {error && (
        <View className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3">
          <Text className="text-center text-sm text-red-600 dark:text-red-400">{error}</Text>
        </View>
      )}

      {/* Group Name */}
      <View className="mb-4">
        <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Group Name *
        </Text>
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              className={`rounded-xl border bg-cream dark:bg-neutral-800 px-4 pt-3 pb-4 font-body text-base text-neutral-800 dark:text-neutral-100 ${
                errors.name ? "border-red-500" : "border-neutral-200 dark:border-neutral-700"
              }`}
              placeholder="e.g., Family, Work Friends"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
            />
          )}
        />
        {errors.name && (
          <Text className="mt-1 text-sm text-red-500">{errors.name.message}</Text>
        )}
      </View>

      {/* Description */}
      <View className="mb-4">
        <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Description (Optional)
        </Text>
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              className="min-h-[80] rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 text-base text-neutral-800 dark:text-neutral-100"
              placeholder="What's this group for?"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
              multiline
              textAlignVertical="top"
              value={value || ""}
              onChangeText={onChange}
              onBlur={onBlur}
            />
          )}
        />
      </View>

      {/* Color Selection */}
      <View className="mb-6">
        <Text className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Choose a Color
        </Text>
        <View className="flex-row flex-wrap gap-3">
          {GROUP_COLORS.map((color) => (
            <Pressable
              key={color}
              onPress={() => setSelectedColor(color)}
              className={`h-10 w-10 items-center justify-center rounded-full ${
                selectedColor === color ? "border-2 border-neutral-900 dark:border-white" : ""
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </View>
      </View>

      {/* Create Button */}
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
          <Text className="text-lg font-semibold text-white">Create Group</Text>
        )}
      </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
