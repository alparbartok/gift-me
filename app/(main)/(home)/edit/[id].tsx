import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image as RNImage,
  Alert,
  Switch,
} from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import { X, Link as LinkIcon, ImagePlus, Users, DollarSign } from "lucide-react-native";
import { z } from "zod";
import { useColorScheme } from "nativewind";

import { handleFirebaseError, logError } from "@/lib/utils/errorHandler";
import { createWishlistItemSchema } from "@/schemas/wishlistItem.schema";
import { colors } from "@/config/theme";
import { useAuthStore } from "@/stores/authStore";
import { UnifiedWishlistRepository } from "@/src/data/repositories/UnifiedWishlistRepository";
import { LocalImageStorage } from "@/src/data/datasources/local/LocalImageStorage";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { WishlistItem } from "@/src/domain/entities";

type FormData = z.infer<typeof createWishlistItemSchema>;

type Currency = "USD" | "EUR" | "RON";

const CURRENCIES: { code: Currency; symbol: string; label: string }[] = [
  { code: "USD", symbol: "$", label: "USD" },
  { code: "EUR", symbol: "€", label: "EUR" },
  { code: "RON", symbol: "lei", label: "RON" },
];

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>("USD");
  const [originalItem, setOriginalItem] = useState<WishlistItem | null>(null);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { isGuest, guestId } = useAuthStore();
  const { notification, impact } = useHaptics();

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(createWishlistItemSchema),
    defaultValues: {
      title: "",
      description: "",
      shortNote: "",
      imageUrls: [],
      externalLinks: [],
      priceHint: null,
      priority: 1,
      category: null,
      isMoneyGift: false,
      targetAmount: null,
    },
  });

  // Fetch existing item data
  useEffect(() => {
    if (!id) return;

    const fetchItem = async () => {
      try {
        const item = await UnifiedWishlistRepository.getItem(id);
        if (item) {
          setOriginalItem(item);
          setSelectedImage(item.imageUrls[0] || null);
          setSelectedCurrency((item.priceHint?.currency as Currency) || "USD");

          reset({
            title: item.title,
            description: item.description || "",
            shortNote: item.shortNote || "",
            imageUrls: item.imageUrls,
            externalLinks: item.externalLinks,
            priceHint: item.priceHint,
            priority: item.priority,
            category: item.category,
            isMoneyGift: item.isMoneyGift,
            targetAmount: item.targetAmount,
          });
        }
      } catch (err) {
        console.error("Error fetching item:", err);
        setError("Failed to load item");
      } finally {
        setIsFetching(false);
      }
    };

    fetchItem();
  }, [id, reset]);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert("Permission Required", "Please allow access to your photo library to add images.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: isGuest,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
      if (isGuest && result.assets[0].base64) {
        setImageBase64(result.assets[0].base64);
      }
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImageBase64(null);
  };

  const onSubmit = async (data: FormData) => {
    if (!id) return;

    setIsLoading(true);
    setError(null);

    try {
      let imageUrls: string[] = originalItem?.imageUrls || [];

      // Handle new image for guest mode
      if (selectedImage && isGuest && guestId && imageBase64) {
        const localUri = await LocalImageStorage.saveImage(guestId, imageBase64, "image/jpeg");
        imageUrls = [localUri];
      } else if (selectedImage && selectedImage !== originalItem?.imageUrls[0]) {
        // New image selected (not guest mode)
        imageUrls = [selectedImage];
      } else if (!selectedImage) {
        imageUrls = [];
      }

      await UnifiedWishlistRepository.updateItem(id, {
        title: data.title,
        description: data.description || null,
        shortNote: data.shortNote || null,
        imageUrls,
        externalLinks: data.externalLinks,
        priceHint: data.priceHint,
        priority: data.priority,
        category: data.category,
        isMoneyGift: data.isMoneyGift,
        targetAmount: data.targetAmount,
      });

      notification("success");
      router.back();
    } catch (err) {
      const appError = handleFirebaseError(err);
      logError(appError, "EditItem");
      setError(appError.message);
      notification("error");
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Edit Item",
          presentation: "modal",
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-warmWhite dark:bg-neutral-900"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Error Message */}
          {error && (
            <View className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3">
              <Text className="text-center font-body text-sm text-red-600 dark:text-red-400">{error}</Text>
            </View>
          )}

          {/* Image Picker */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Image
            </Text>
            {selectedImage ? (
              <View className="relative rounded-xl overflow-hidden">
                <RNImage
                  source={{ uri: selectedImage }}
                  className="h-48 w-full rounded-xl"
                  resizeMode="cover"
                />
                <Pressable
                  onPress={removeImage}
                  className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-black/50"
                >
                  <X size={18} color="white" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={pickImage}
                className="h-32 items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-800"
              >
                <ImagePlus size={32} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                <Text className="mt-2 font-body text-sm text-neutral-500 dark:text-neutral-400">
                  Add an image
                </Text>
              </Pressable>
            )}
          </View>

          {/* Title Field */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Item Title *
            </Text>
            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  className={`rounded-xl border bg-cream dark:bg-neutral-800 px-4 py-3 font-body text-base text-neutral-800 dark:text-neutral-100 ${
                    errors.title ? "border-error" : "border-neutral-200 dark:border-neutral-700"
                  }`}
                  placeholder="What do you want?"
                  placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
            {errors.title && (
              <Text className="mt-1 font-body text-sm text-error">
                {errors.title.message}
              </Text>
            )}
          </View>

          {/* Short Note Field */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Quick Note
            </Text>
            <Controller
              control={control}
              name="shortNote"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 font-body text-base text-neutral-800 dark:text-neutral-100"
                  placeholder="e.g., Size M, Blue color preferred"
                  placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                  value={value || ""}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
          </View>

          {/* Description Field */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Description
            </Text>
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  className="min-h-[100] rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 font-body text-base text-neutral-800 dark:text-neutral-100"
                  placeholder="Add more details about what you're looking for..."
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

          {/* External Link Field */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Link to Product
            </Text>
            <View className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3">
              <LinkIcon size={20} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
              <Controller
                control={control}
                name="externalLinks"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                    placeholder="https://..."
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                    autoCapitalize="none"
                    keyboardType="url"
                    value={value?.[0] || ""}
                    onChangeText={(text) => onChange(text ? [text] : [])}
                  />
                )}
              />
            </View>
          </View>

          {/* Price Hint Fields */}
          <View className="mb-4">
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Price (Optional)
            </Text>

            {/* Currency Selector */}
            <View className="mb-3 flex-row gap-2">
              {CURRENCIES.map((currency) => (
                <Pressable
                  key={currency.code}
                  onPress={() => {
                    setSelectedCurrency(currency.code);
                    impact("light");
                  }}
                  className={`flex-1 items-center justify-center rounded-xl border py-3 ${
                    selectedCurrency === currency.code
                      ? "border-plum-500 bg-plum-50 dark:bg-plum-900/30"
                      : "border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800"
                  }`}
                >
                  <Text
                    className={`font-body-medium text-sm ${
                      selectedCurrency === currency.code
                        ? "text-plum-600 dark:text-plum-400"
                        : "text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    {currency.symbol} {currency.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Price Input */}
            <View className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3">
              <Text className="font-body-medium text-base text-neutral-500 dark:text-neutral-400">
                {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol}
              </Text>
              <Controller
                control={control}
                name="priceHint"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    className="ml-2 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                    placeholder="Approximate price"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                    keyboardType="decimal-pad"
                    value={value?.exactPrice?.toString() || ""}
                    onChangeText={(text) => {
                      const price = parseFloat(text);
                      if (!isNaN(price)) {
                        onChange({
                          min: null,
                          max: null,
                          exactPrice: price,
                          currency: selectedCurrency,
                        });
                      } else if (text === "") {
                        onChange(null);
                      }
                    }}
                  />
                )}
              />
            </View>
          </View>

          {/* Money Gift / Group Contribution Toggle */}
          <View className="mb-6">
            <Controller
              control={control}
              name="isMoneyGift"
              render={({ field: { onChange, value } }) => (
                <>
                  <Pressable
                    onPress={() => {
                      onChange(!value);
                      impact("light");
                    }}
                    className={`flex-row items-center justify-between rounded-xl border p-4 ${
                      value
                        ? "border-plum-500 bg-plum-50 dark:bg-plum-900/20"
                        : "border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800"
                    }`}
                  >
                    <View className="flex-row items-center flex-1">
                      <View className={`h-10 w-10 items-center justify-center rounded-full ${
                        value
                          ? "bg-plum-100 dark:bg-plum-800"
                          : "bg-neutral-100 dark:bg-neutral-700"
                      }`}>
                        <Users size={20} color={value ? colors.plum[500] : (isDark ? colors.neutral[400] : colors.neutral[500])} />
                      </View>
                      <View className="ml-3 flex-1">
                        <Text className={`font-body-medium text-base ${
                          value
                            ? "text-plum-700 dark:text-plum-300"
                            : "text-neutral-800 dark:text-neutral-100"
                        }`}>
                          Accept Group Contributions
                        </Text>
                        <Text className="font-body text-xs text-neutral-500 dark:text-neutral-400">
                          Friends can chip in together for this item
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={value}
                      onValueChange={(newValue) => {
                        onChange(newValue);
                        impact("light");
                      }}
                      trackColor={{ false: colors.neutral[300], true: colors.plum[500] }}
                      thumbColor="white"
                    />
                  </Pressable>

                  {/* Target Amount Input (shown when money gift is enabled) */}
                  {value && (
                    <View className="mt-3">
                      <Text className="mb-2 font-body-medium text-sm text-plum-600 dark:text-plum-400">
                        Target Amount
                      </Text>
                      <View className="flex-row items-center rounded-xl border border-plum-300 dark:border-plum-700 bg-plum-50 dark:bg-plum-900/20 px-4 py-3">
                        <DollarSign size={18} color={colors.plum[500]} />
                        <Text className="ml-2 font-body-medium text-base text-plum-500">
                          {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol}
                        </Text>
                        <Controller
                          control={control}
                          name="targetAmount"
                          render={({ field: { onChange: onTargetChange, value: targetValue } }) => (
                            <TextInput
                              className="ml-2 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                              placeholder="How much do you need?"
                              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                              keyboardType="decimal-pad"
                              value={targetValue?.toString() || ""}
                              onChangeText={(text) => {
                                const amount = parseFloat(text);
                                if (!isNaN(amount)) {
                                  onTargetChange(amount);
                                } else if (text === "") {
                                  onTargetChange(null);
                                }
                              }}
                            />
                          )}
                        />
                      </View>
                      <Text className="mt-2 font-body text-xs text-plum-400 dark:text-plum-500 italic">
                        You'll see total progress, but individual contributors stay hidden
                      </Text>
                    </View>
                  )}
                </>
              )}
            />
          </View>

          {/* Submit Button */}
          <AnimatedButton
            title="Save Changes"
            onPress={handleSubmit(onSubmit)}
            loading={isLoading}
            disabled={isLoading}
            size="lg"
            hapticStyle="medium"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
