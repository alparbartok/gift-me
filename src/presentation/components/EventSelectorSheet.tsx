import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  Switch,
  Platform,
} from "react-native";
import { useColorScheme } from "nativewind";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import {
  X,
  Cake,
  Gift,
  Sparkles,
  Heart,
  Baby,
  GraduationCap,
  Home,
  Calendar,
  Trash2,
  Check,
  type LucideIcon,
} from "lucide-react-native";

import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { WishlistEvent, EventType } from "@/src/domain/entities";
import { EVENT_CONFIG, EVENT_TYPES } from "@/src/domain/entities";

// Map event types to Lucide icons
const EVENT_ICONS: Record<EventType, LucideIcon> = {
  birthday: Cake,
  christmas: Gift,
  hanukkah: Sparkles,
  wedding: Heart,
  baby_shower: Baby,
  graduation: GraduationCap,
  housewarming: Home,
  anniversary: Heart,
  other: Calendar,
};

interface EventSelectorSheetProps {
  visible: boolean;
  onClose: () => void;
  currentEvent: WishlistEvent | null;
  onSave: (event: WishlistEvent | null) => void;
}

export function EventSelectorSheet({
  visible,
  onClose,
  currentEvent,
  onSave,
}: EventSelectorSheetProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();
  const insets = useSafeAreaInsets();

  const [selectedType, setSelectedType] = useState<EventType | null>(null);
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState(new Date());
  const [recurring, setRecurring] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Reset form when opening
  useEffect(() => {
    if (visible) {
      if (currentEvent) {
        setSelectedType(currentEvent.type);
        setEventName(currentEvent.name);
        setEventDate(currentEvent.date);
        setRecurring(currentEvent.recurring);
      } else {
        setSelectedType(null);
        setEventName("");
        setEventDate(new Date());
        setRecurring(false);
      }
    }
  }, [visible, currentEvent]);

  // Auto-fill name when selecting event type
  useEffect(() => {
    if (selectedType && !eventName) {
      setEventName(EVENT_CONFIG[selectedType].label);
    }
  }, [selectedType]);

  const handleTypeSelect = (type: EventType) => {
    impact("light");
    setSelectedType(type);
    // Auto-set recurring for birthday/anniversary
    if (type === "birthday" || type === "anniversary") {
      setRecurring(true);
    }
  };

  const handleDateChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (date) {
      setEventDate(date);
    }
  };

  const handleSave = () => {
    if (!selectedType) {
      notification("warning");
      return;
    }

    impact("medium");
    const event: WishlistEvent = {
      name: eventName || EVENT_CONFIG[selectedType].label,
      type: selectedType,
      date: eventDate,
      recurring,
      endDate: null,
    };
    onSave(event);
    notification("success");
    onClose();
  };

  const handleRemoveEvent = () => {
    impact("medium");
    onSave(null);
    notification("success");
    onClose();
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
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
            className="max-h-[85%] w-screen rounded-t-3xl bg-warmWhite p-6 dark:bg-neutral-800"
          >
            {/* Header */}
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
                Link to Event
              </Text>
              <Pressable
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
              >
                <X size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[70vh]">
              {/* Event Type Selection */}
              <Text className="mb-3 font-body-medium text-sm text-neutral-600 dark:text-neutral-400">
                Event Type
              </Text>
              <View className="mb-6 flex-row flex-wrap gap-2">
                {EVENT_TYPES.map((type) => {
                  const Icon = EVENT_ICONS[type];
                  const config = EVENT_CONFIG[type];
                  const isSelected = selectedType === type;

                  return (
                    <Pressable
                      key={type}
                      onPress={() => handleTypeSelect(type)}
                      className={`flex-row items-center rounded-full px-3 py-2 ${
                        isSelected
                          ? "bg-plum-500"
                          : "bg-neutral-100 dark:bg-neutral-700"
                      }`}
                    >
                      <Icon
                        size={16}
                        color={
                          isSelected
                            ? "white"
                            : isDark
                            ? colors.neutral[400]
                            : colors.neutral[600]
                        }
                      />
                      <Text
                        className={`ml-1.5 font-body-medium text-sm ${
                          isSelected
                            ? "text-white"
                            : "text-neutral-700 dark:text-neutral-300"
                        }`}
                      >
                        {config.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedType && (
                <>
                  {/* Event Name */}
                  <Text className="mb-2 font-body-medium text-sm text-neutral-600 dark:text-neutral-400">
                    Event Name
                  </Text>
                  <TextInput
                    value={eventName}
                    onChangeText={setEventName}
                    placeholder={EVENT_CONFIG[selectedType].label}
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                    className="mb-6 rounded-xl border border-neutral-200 bg-cream p-4 font-body text-base text-neutral-800 dark:border-neutral-700 dark:bg-neutral-700 dark:text-neutral-100"
                  />

                  {/* Event Date */}
                  <Text className="mb-2 font-body-medium text-sm text-neutral-600 dark:text-neutral-400">
                    Event Date
                  </Text>
                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    className="mb-6 rounded-xl border border-neutral-200 bg-cream p-4 dark:border-neutral-700 dark:bg-neutral-700"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center">
                        <Calendar size={20} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                        <Text className="ml-3 font-body text-base text-neutral-800 dark:text-neutral-100">
                          {formatDate(eventDate)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>

                  {/* Date Picker */}
                  {showDatePicker && (
                    <View className="mb-4">
                      <DateTimePicker
                        value={eventDate}
                        mode="date"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={handleDateChange}
                        themeVariant={isDark ? "dark" : "light"}
                      />
                      {Platform.OS === "ios" && (
                        <Pressable
                          onPress={() => setShowDatePicker(false)}
                          className="mt-2 items-center rounded-lg bg-plum-500 py-2"
                        >
                          <Text className="font-body-semibold text-white">Done</Text>
                        </Pressable>
                      )}
                    </View>
                  )}

                  {/* Recurring Toggle */}
                  <Pressable
                    onPress={() => {
                      impact("light");
                      setRecurring(!recurring);
                    }}
                    className="mb-6 flex-row items-center justify-between rounded-xl border border-neutral-200 bg-cream p-4 dark:border-neutral-700 dark:bg-neutral-700"
                  >
                    <View className="flex-1">
                      <Text className="font-body-medium text-base text-neutral-800 dark:text-neutral-100">
                        Recurring Event
                      </Text>
                      <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                        Repeats yearly (e.g., birthdays)
                      </Text>
                    </View>
                    <Switch
                      value={recurring}
                      onValueChange={(value) => {
                        impact("light");
                        setRecurring(value);
                      }}
                      trackColor={{ false: colors.neutral[300], true: colors.plum[500] }}
                      thumbColor="white"
                    />
                  </Pressable>
                </>
              )}

              {/* Action Buttons */}
              <View className="gap-3">
                <Pressable
                  onPress={handleSave}
                  disabled={!selectedType}
                  className={`flex-row items-center justify-center rounded-xl py-4 ${
                    selectedType
                      ? "bg-plum-500 active:bg-plum-600"
                      : "bg-neutral-200 dark:bg-neutral-700"
                  }`}
                >
                  <Check
                    size={20}
                    color={selectedType ? "white" : isDark ? colors.neutral[500] : colors.neutral[400]}
                  />
                  <Text
                    className={`ml-2 font-body-semibold text-base ${
                      selectedType ? "text-white" : "text-neutral-400 dark:text-neutral-500"
                    }`}
                  >
                    Save Event
                  </Text>
                </Pressable>

                {currentEvent && (
                  <Pressable
                    onPress={handleRemoveEvent}
                    className="flex-row items-center justify-center rounded-xl border border-red-200 bg-red-50 py-4 active:bg-red-100 dark:border-red-900 dark:bg-red-900/20"
                  >
                    <Trash2 size={20} color={isDark ? "#FCA5A5" : "#DC2626"} />
                    <Text className="ml-2 font-body-semibold text-base text-red-600 dark:text-red-400">
                      Remove Event
                    </Text>
                  </Pressable>
                )}
              </View>
            </ScrollView>

            {/* Bottom padding for home indicator */}
            <View style={{ height: Math.max(insets.bottom, 24) }} />
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default EventSelectorSheet;
