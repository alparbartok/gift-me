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
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import { X, Link as LinkIcon, ImagePlus, Users } from "lucide-react-native";
import { z } from "zod";
import { useColorScheme } from "nativewind";

import { handleFirebaseError, logError } from "@/lib/utils/errorHandler";
import { createWishlistItemSchema } from "@/schemas/wishlistItem.schema";
import { colors } from "@/config/theme";
import { useAuthStore } from "@/stores/authStore";
import { UnifiedWishlistRepository } from "@/src/data/repositories/UnifiedWishlistRepository";
import { LocalImageStorage } from "@/src/data/datasources/local/LocalImageStorage";
import { StorageRepository } from "@/src/data/repositories";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

type FormData = z.infer<typeof createWishlistItemSchema>;

type Currency = "USD" | "EUR" | "RON";

const CURRENCIES: { code: Currency; symbol: string; label: string }[] = [
  { code: "USD", symbol: "$", label: "USD" },
  { code: "EUR", symbol: "€", label: "EUR" },
  { code: "RON", symbol: "lei", label: "RON" },
];

export default function AddItemScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>("USD");
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { isGuest, guestId, firebaseUser } = useAuthStore();
  const { notification, impact } = useHaptics();

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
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

  // Watch for isMoneyGift and priceHint changes to auto-initialize targetAmount
  const watchedIsMoneyGift = watch("isMoneyGift");
  const watchedPriceHint = watch("priceHint");
  const watchedTargetAmount = watch("targetAmount");

  // Auto-initialize targetAmount from priceHint when money gift is enabled
  useEffect(() => {
    if (watchedIsMoneyGift && !watchedTargetAmount && watchedPriceHint?.exactPrice) {
      setValue("targetAmount", watchedPriceHint.exactPrice);
    }
  }, [watchedIsMoneyGift, watchedPriceHint?.exactPrice, watchedTargetAmount, setValue]);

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
      base64: isGuest, // Only get base64 for guest mode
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
    if (!isGuest && !firebaseUser) {
      setError("You must be logged in to add items");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let imageUrls: string[] = [];

      // Handle image upload
      if (selectedImage) {
        if (isGuest && guestId && imageBase64) {
          // Guest mode: save locally
          const localUri = await LocalImageStorage.saveImage(guestId, imageBase64, "image/jpeg");
          imageUrls = [localUri];
        } else if (!isGuest && firebaseUser) {
          // Authenticated users: upload to Firebase Storage
          const tempItemId = `temp_${Date.now()}`;
          const uploadedUrl = await StorageRepository.uploadItemImage(
            selectedImage,
            firebaseUser.uid,
            tempItemId
          );
          imageUrls = [uploadedUrl];
        }
      }

      await UnifiedWishlistRepository.createItem({
        ...data,
        imageUrls: imageUrls.length > 0 ? imageUrls : data.imageUrls,
      });

      notification("success");
      router.back();
    } catch (err) {
      const appError = handleFirebaseError(err);
      logError(appError, "AddItem");
      setError(appError.message);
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
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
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
              {isGuest && (
                <Text className="mt-1 font-body text-xs text-neutral-400 dark:text-neutral-500">
                  Stored locally on your device
                </Text>
              )}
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
                className={`rounded-xl border bg-cream dark:bg-neutral-800 px-4 pt-3 pb-4 font-body text-base text-neutral-800 dark:text-neutral-100 ${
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
                className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 pt-3 pb-4 font-body text-base text-neutral-800 dark:text-neutral-100"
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
            <Text
              className="mr-2 font-display text-lg text-neutral-500 dark:text-neutral-400"
              style={{ height: 28, textAlignVertical: "center" }}
            >
              {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol}
            </Text>
            <Controller
              control={control}
              name="priceHint"
              render={({ field: { onChange, value, onBlur } }) => (
                <TextInput
                  className="flex-1 font-display text-lg text-neutral-800 dark:text-neutral-100"
                  placeholder="0.00"
                  placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                  keyboardType="decimal-pad"
                  value={value?.exactPrice != null ? value.exactPrice.toString() : ""}
                  onChangeText={(text) => {
                    // Allow empty or valid decimal input
                    if (text === "" || text === ".") {
                      onChange(null);
                      return;
                    }
                    // Remove non-numeric except decimal
                    const cleaned = text.replace(/[^0-9.]/g, "");
                    const price = parseFloat(cleaned);
                    if (!isNaN(price)) {
                      onChange({
                        min: null,
                        max: null,
                        exactPrice: price,
                        currency: selectedCurrency,
                      });
                    }
                  }}
                  onBlur={() => {
                    // Format to 2 decimal places on blur
                    if (value?.exactPrice != null) {
                      onChange({
                        ...value,
                        exactPrice: Math.round(value.exactPrice * 100) / 100,
                      });
                    }
                    onBlur();
                  }}
                  style={{ height: 28, padding: 0 }}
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
                      <Text
                        className="mr-2 font-body-medium text-base text-plum-500"
                        style={{ height: 24, textAlignVertical: "center" }}
                      >
                        {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol}
                      </Text>
                      <Controller
                        control={control}
                        name="targetAmount"
                        render={({ field: { onChange: onTargetChange, value: targetValue, onBlur: onTargetBlur } }) => (
                          <TextInput
                            className="flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                            placeholder="0.00"
                            placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                            keyboardType="decimal-pad"
                            value={targetValue != null ? targetValue.toString() : ""}
                            onChangeText={(text) => {
                              if (text === "" || text === ".") {
                                onTargetChange(null);
                                return;
                              }
                              const cleaned = text.replace(/[^0-9.]/g, "");
                              const amount = parseFloat(cleaned);
                              if (!isNaN(amount)) {
                                onTargetChange(amount);
                              }
                            }}
                            onBlur={() => {
                              if (targetValue != null) {
                                onTargetChange(Math.round(targetValue * 100) / 100);
                              }
                              onTargetBlur();
                            }}
                            style={{ height: 24, padding: 0 }}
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
          title="Add to Wishlist"
          onPress={handleSubmit(onSubmit)}
          loading={isLoading}
          disabled={isLoading}
          size="lg"
          hapticStyle="medium"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
