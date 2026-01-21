import { useState, useEffect } from "react";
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
import { router, useLocalSearchParams, Stack } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useColorScheme } from "nativewind";

import { createGroupSchema, type CreateGroupInput } from "@/schemas/group.schema";
import { GROUP_COLORS } from "@/domain/entities/Group";
import { colors } from "@/config/theme";
import { useGroup, useUpdateGroup } from "@/src/presentation/hooks/useGroups";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

export default function EditGroupScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(GROUP_COLORS[0]);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();
  const { notification, impact } = useHaptics();

  // Fetch group data
  const { data: group, isLoading } = useGroup(groupId);
  const updateGroup = useUpdateGroup();

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<CreateGroupInput>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  // Pre-fill form when group data loads
  useEffect(() => {
    if (group) {
      reset({
        name: group.name,
        description: group.description || "",
      });
      setSelectedColor(group.color || GROUP_COLORS[0]);
    }
  }, [group, reset]);

  const onSubmit = async (data: CreateGroupInput) => {
    if (!groupId) {
      setError("Group not found");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await updateGroup.mutateAsync({
        groupId,
        updates: {
          name: data.name,
          description: data.description || undefined,
          color: selectedColor,
        },
      });

      notification("success");
      router.back();
    } catch (err) {
      console.error("Error updating group:", err);
      setError("Failed to update group. Please try again.");
      notification("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if color changed
  const hasColorChanged = group?.color !== selectedColor;
  const hasChanges = isDirty || hasColorChanged;

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  if (!group) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 px-8">
        <Text className="text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
          Group not found
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-xl bg-plum-500 px-6 py-3"
        >
          <Text className="font-body-medium text-white">Go Back</Text>
        </Pressable>
      </View>
    );
  }

  // Only owner can edit
  const isOwner = firebaseUser?.uid === group.createdBy;
  if (!isOwner) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 px-8">
        <Text className="text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
          Only the group owner can edit
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-xl bg-plum-500 px-6 py-3"
        >
          <Text className="font-body-medium text-white">Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Edit Group",
          headerBackTitle: "Back",
          headerTintColor: colors.plum[500],
          headerTitleStyle: {
            fontFamily: "Nunito_600SemiBold",
            fontSize: 17,
            color: isDark ? colors.neutral[100] : colors.neutral[800],
          },
          headerStyle: {
            backgroundColor: isDark ? colors.neutral[800] : colors.cream,
          },
        }}
      />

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
              <Text className="text-center text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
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
                  className={`rounded-xl border bg-cream dark:bg-neutral-800 px-4 py-3 text-base text-neutral-800 dark:text-neutral-100 ${
                    errors.name
                      ? "border-red-500"
                      : "border-neutral-200 dark:border-neutral-700"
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
                  onPress={() => {
                    setSelectedColor(color);
                    impact("light");
                  }}
                  className={`h-10 w-10 items-center justify-center rounded-full ${
                    selectedColor === color
                      ? "border-2 border-neutral-900 dark:border-white"
                      : ""
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </View>
          </View>

          {/* Save Button */}
          <Pressable
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting || !hasChanges}
            className={`items-center justify-center rounded-xl py-4 ${
              isSubmitting || !hasChanges
                ? "bg-neutral-300 dark:bg-neutral-600"
                : "bg-plum-500 active:bg-plum-600"
            }`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-lg font-semibold text-white">Save Changes</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
