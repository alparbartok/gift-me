import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Switch,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { X, Gift, Eye, EyeOff, Calendar, ChevronRight } from "lucide-react-native";

import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { WishlistRepository } from "@/src/data/repositories/WishlistRepository";
import type { Wishlist, WishlistEvent } from "@/src/domain/entities";
import { EVENT_CONFIG } from "@/src/domain/entities";
import { EventSelectorSheet } from "./EventSelectorSheet";
import { EventCountdownBadge } from "./EventCountdownBadge";

interface WishlistSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
  wishlist: Wishlist | null;
  onUpdate?: (wishlist: Wishlist) => void;
}

export function WishlistSettingsSheet({
  visible,
  onClose,
  wishlist,
  onUpdate,
}: WishlistSettingsSheetProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification, impact } = useHaptics();

  const [surpriseMode, setSurpriseMode] = useState(true);
  const [event, setEvent] = useState<WishlistEvent | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEventUpdating, setIsEventUpdating] = useState(false);
  const [showEventSelector, setShowEventSelector] = useState(false);

  // Sync with wishlist prop
  useEffect(() => {
    if (wishlist) {
      setSurpriseMode(wishlist.surpriseMode);
      setEvent(wishlist.event);
    }
  }, [wishlist]);

  const handleSurpriseModeChange = async (newValue: boolean) => {
    if (!wishlist || isUpdating) return;

    impact("light");
    // Optimistic update - change immediately
    setSurpriseMode(newValue);
    onUpdate?.({ ...wishlist, surpriseMode: newValue });
    setIsUpdating(true);

    try {
      await WishlistRepository.updateSurpriseMode(wishlist.id, newValue);
    } catch (error) {
      console.error("Error updating surprise mode:", error);
      // Revert on error
      setSurpriseMode(!newValue);
      onUpdate?.({ ...wishlist, surpriseMode: !newValue });
      notification("error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEventChange = async (newEvent: WishlistEvent | null) => {
    if (!wishlist) return;

    setIsEventUpdating(true);
    setEvent(newEvent);

    try {
      await WishlistRepository.updateEvent(wishlist.id, newEvent);
      notification("success");
      onUpdate?.({ ...wishlist, event: newEvent });
    } catch (error) {
      console.error("Error updating event:", error);
      setEvent(wishlist.event); // Revert on error
      notification("error");
    } finally {
      setIsEventUpdating(false);
    }
  };

  return (
  <>
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 items-center justify-end bg-black/50"
        onPress={onClose}
      >
        <Pressable onPress={(e) => e.stopPropagation()}>
          <Animated.View
            entering={FadeIn}
            exiting={FadeOut}
            className="w-screen rounded-t-3xl bg-warmWhite p-6 dark:bg-neutral-800"
          >
            {/* Header */}
            <View className="mb-6 flex-row items-center justify-between">
              <Text className="font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
                Wishlist Settings
              </Text>
              <Pressable
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
              >
                <X size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
              </Pressable>
            </View>

            {/* Surprise Mode Toggle */}
            <Pressable
              onPress={() => handleSurpriseModeChange(!surpriseMode)}
              disabled={isUpdating}
              className={`mb-4 rounded-xl border p-4 ${
                surpriseMode
                  ? "border-plum-300 bg-plum-50 dark:border-plum-700 dark:bg-plum-900/20"
                  : "border-neutral-200 bg-cream dark:border-neutral-700 dark:bg-neutral-700"
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <View
                    className={`h-12 w-12 items-center justify-center rounded-full ${
                      surpriseMode
                        ? "bg-plum-100 dark:bg-plum-800"
                        : "bg-neutral-100 dark:bg-neutral-600"
                    }`}
                  >
                    <Gift
                      size={24}
                      color={surpriseMode ? colors.plum[500] : (isDark ? colors.neutral[400] : colors.neutral[500])}
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text
                      className={`font-display-semibold text-base ${
                        surpriseMode
                          ? "text-plum-700 dark:text-plum-300"
                          : "text-neutral-800 dark:text-neutral-100"
                      }`}
                    >
                      Surprise Mode
                    </Text>
                    <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                      Keep gift coordination hidden from you
                    </Text>
                  </View>
                </View>
                <Switch
                  value={surpriseMode}
                  onValueChange={handleSurpriseModeChange}
                  disabled={isUpdating}
                  trackColor={{ false: colors.neutral[300], true: colors.plum[500] }}
                  thumbColor="white"
                />
              </View>
            </Pressable>

            {/* Event Section */}
            <Pressable
              onPress={() => {
                impact("light");
                onClose(); // Close settings first
                setTimeout(() => setShowEventSelector(true), 300); // Then open event selector
              }}
              disabled={isEventUpdating}
              className={`mb-4 rounded-xl border p-4 ${
                event
                  ? "border-gold-300 bg-gold-50 dark:border-gold-700 dark:bg-gold-900/20"
                  : "border-neutral-200 bg-cream dark:border-neutral-700 dark:bg-neutral-700"
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <View
                    className={`h-12 w-12 items-center justify-center rounded-full ${
                      event
                        ? "bg-gold-100 dark:bg-gold-800"
                        : "bg-neutral-100 dark:bg-neutral-600"
                    }`}
                  >
                    <Calendar
                      size={24}
                      color={event ? colors.gold[500] : (isDark ? colors.neutral[400] : colors.neutral[500])}
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text
                      className={`font-display-semibold text-base ${
                        event
                          ? "text-gold-700 dark:text-gold-300"
                          : "text-neutral-800 dark:text-neutral-100"
                      }`}
                    >
                      {event ? event.name : "Link to Event"}
                    </Text>
                    <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                      {event
                        ? `${EVENT_CONFIG[event.type].label}${event.recurring ? " (Recurring)" : ""}`
                        : "Add a date for countdown display"}
                    </Text>
                  </View>
                </View>
                {isEventUpdating ? (
                  <ActivityIndicator size="small" color={colors.gold[500]} />
                ) : event ? (
                  <EventCountdownBadge event={event} size="small" showIcon={false} />
                ) : (
                  <ChevronRight
                    size={20}
                    color={isDark ? colors.neutral[400] : colors.neutral[500]}
                  />
                )}
              </View>
            </Pressable>

            {/* Explanation */}
            <View className="rounded-xl bg-neutral-100 p-4 dark:bg-neutral-700">
              <View className="mb-3 flex-row items-center">
                {surpriseMode ? (
                  <EyeOff size={18} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                ) : (
                  <Eye size={18} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                )}
                <Text className="ml-2 font-body-medium text-sm text-neutral-600 dark:text-neutral-300">
                  {surpriseMode ? "When ON:" : "When OFF:"}
                </Text>
              </View>

              {surpriseMode ? (
                <View className="gap-2">
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} You won't see who reserved items
                  </Text>
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} Group gift contributors stay hidden
                  </Text>
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} The surprise stays a surprise!
                  </Text>
                </View>
              ) : (
                <View className="gap-2">
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} You can see who claimed each item
                  </Text>
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} Good for coordinating with family
                  </Text>
                  <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                    {"\u2022"} But no surprises on gift day!
                  </Text>
                </View>
              )}
            </View>

            {/* Bottom padding for home indicator */}
            <View className="h-6" />
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>

    {/* Event Selector Sheet - outside Modal to avoid nesting */}
    <EventSelectorSheet
      visible={showEventSelector}
      onClose={() => setShowEventSelector(false)}
      currentEvent={event}
      onSave={handleEventChange}
    />
  </>
  );
}

export default WishlistSettingsSheet;
