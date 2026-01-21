import React from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { ListTodo, X, Check, Gift } from "lucide-react-native";

import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { Wishlist } from "@/src/domain/entities";

interface WishlistPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (wishlistId: string) => void;
  wishlists: Wishlist[];
  selectedWishlistId?: string | null;
  isLoading?: boolean;
  title?: string;
  subtitle?: string;
}

export function WishlistPickerModal({
  visible,
  onClose,
  onSelect,
  wishlists,
  selectedWishlistId,
  isLoading = false,
  title = "Link Wishlist",
  subtitle = "Choose a wishlist to share with your Secret Santa",
}: WishlistPickerModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();

  const handleSelect = (wishlistId: string) => {
    impact("light");
    onSelect(wishlistId);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(200)}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable className="flex-1" onPress={onClose} />

        <Animated.View
          entering={SlideInDown.springify().damping(20)}
          exiting={SlideOutDown.duration(200)}
          className="max-h-[70%] rounded-t-3xl bg-warmWhite dark:bg-neutral-800 overflow-hidden"
        >
          {/* Header */}
          <View className="border-b border-neutral-200 dark:border-neutral-700 px-4 py-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                  <ListTodo size={20} color={colors.plum[500]} />
                </View>
                <View>
                  <Text className="font-display-semibold text-lg text-neutral-800 dark:text-neutral-100">
                    {title}
                  </Text>
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {subtitle}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700 active:bg-neutral-200"
              >
                <X size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
              </Pressable>
            </View>
          </View>

          {/* Content */}
          {isLoading ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color={colors.plum[500]} />
              <Text className="mt-4 font-body text-sm text-neutral-500 dark:text-neutral-400">
                Loading wishlists...
              </Text>
            </View>
          ) : wishlists.length === 0 ? (
            <View className="items-center justify-center py-12 px-8">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700">
                <Gift size={32} color={colors.neutral[400]} />
              </View>
              <Text className="mt-4 text-center font-display-semibold text-base text-neutral-700 dark:text-neutral-300">
                No Wishlists Yet
              </Text>
              <Text className="mt-2 text-center font-body text-sm text-neutral-500 dark:text-neutral-400">
                Create a wishlist first to share it with your Secret Santa.
              </Text>
            </View>
          ) : (
            <FlatList
              data={wishlists}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
              renderItem={({ item }) => {
                const isSelected = selectedWishlistId === item.id;
                const itemCount = item.itemCount ?? 0;

                return (
                  <Pressable
                    onPress={() => handleSelect(item.id)}
                    className={`mb-3 flex-row items-center rounded-xl border p-4 ${
                      isSelected
                        ? "border-plum-500 bg-plum-50 dark:bg-plum-900/20"
                        : "border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800"
                    } active:bg-neutral-50 dark:active:bg-neutral-700`}
                  >
                    <View
                      className={`mr-3 h-12 w-12 items-center justify-center rounded-xl ${
                        isSelected
                          ? "bg-plum-500"
                          : "bg-plum-100 dark:bg-plum-900/30"
                      }`}
                    >
                      <ListTodo
                        size={24}
                        color={isSelected ? "white" : colors.plum[500]}
                      />
                    </View>

                    <View className="flex-1">
                      <Text
                        className={`font-body-semibold text-base ${
                          isSelected
                            ? "text-plum-700 dark:text-plum-400"
                            : "text-neutral-800 dark:text-neutral-100"
                        }`}
                      >
                        {item.name}
                      </Text>
                      <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                        {item.event && ` • ${item.event.name}`}
                      </Text>
                    </View>

                    {isSelected && (
                      <View className="h-6 w-6 items-center justify-center rounded-full bg-plum-500">
                        <Check size={14} color="white" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              }}
            />
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default WishlistPickerModal;
