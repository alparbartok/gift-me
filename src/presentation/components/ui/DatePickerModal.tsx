import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  Platform,
} from "react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { Calendar, X } from "lucide-react-native";
import { format } from "date-fns";

import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: Date) => void;
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  title?: string;
}

export function DatePickerModal({
  visible,
  onClose,
  onSelect,
  value,
  minimumDate,
  maximumDate,
  title = "Select Date",
}: DatePickerModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();

  const [tempDate, setTempDate] = useState(value);

  // Reset temp date when modal opens
  useEffect(() => {
    if (visible) {
      setTempDate(value);
    }
  }, [visible, value]);

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      // Android picker dismisses automatically
      if (event.type === "set" && selectedDate) {
        onSelect(selectedDate);
      }
      onClose();
    } else {
      // iOS - update temp date
      if (selectedDate) {
        setTempDate(selectedDate);
      }
    }
  };

  const handleConfirm = () => {
    impact("light");
    notification("success");
    onSelect(tempDate);
    onClose();
  };

  const handleCancel = () => {
    impact("light");
    onClose();
  };

  // On Android, show native picker directly (it's already a modal)
  if (Platform.OS === "android") {
    if (!visible) return null;

    return (
      <DateTimePicker
        value={value}
        mode="date"
        display="default"
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onChange={handleDateChange}
      />
    );
  }

  // iOS - show custom styled modal
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleCancel}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(200)}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable className="flex-1" onPress={handleCancel} />

        <Animated.View
          entering={SlideInDown.springify().damping(25).stiffness(120)}
          exiting={SlideOutDown.duration(200)}
          className="rounded-t-3xl bg-warmWhite dark:bg-neutral-800 overflow-hidden"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-neutral-200 dark:border-neutral-700 px-4 py-3">
            <Pressable
              onPress={handleCancel}
              className="rounded-lg p-2 active:bg-neutral-100 dark:active:bg-neutral-700"
            >
              <Text className="font-body-medium text-base text-neutral-500">
                Cancel
              </Text>
            </Pressable>

            <View className="flex-row items-center">
              <Calendar size={18} color={colors.plum[500]} />
              <Text className="ml-2 font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
                {title}
              </Text>
            </View>

            <Pressable
              onPress={handleConfirm}
              className="rounded-lg p-2 active:bg-plum-100 dark:active:bg-plum-900/30"
            >
              <Text className="font-body-semibold text-base text-plum-500">
                Done
              </Text>
            </Pressable>
          </View>

          {/* Selected Date Display */}
          <View className="items-center py-4 border-b border-neutral-100 dark:border-neutral-700">
            <Text className="font-display text-2xl text-neutral-800 dark:text-neutral-100">
              {format(tempDate, "EEEE")}
            </Text>
            <Text className="font-body text-lg text-plum-500">
              {format(tempDate, "MMMM d, yyyy")}
            </Text>
          </View>

          {/* Date Picker */}
          <View className="pb-2">
            <DateTimePicker
              value={tempDate}
              mode="date"
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={handleDateChange}
              textColor={isDark ? colors.neutral[100] : colors.neutral[800]}
              themeVariant={isDark ? "dark" : "light"}
              style={{ height: 200 }}
            />
          </View>

          {/* Quick Select Buttons */}
          <View className="flex-row justify-center gap-2 px-4 pb-6">
            {[
              { label: "Today", days: 0 },
              { label: "+7 days", days: 7 },
              { label: "+14 days", days: 14 },
              { label: "+30 days", days: 30 },
            ].map((option) => {
              const optionDate = new Date();
              optionDate.setDate(optionDate.getDate() + option.days);

              // Check if option is within bounds
              const isDisabled =
                (minimumDate && optionDate < minimumDate) ||
                (maximumDate && optionDate > maximumDate);

              return (
                <Pressable
                  key={option.label}
                  onPress={() => {
                    if (!isDisabled) {
                      setTempDate(optionDate);
                      impact("light");
                    }
                  }}
                  disabled={isDisabled}
                  className={`rounded-full px-3 py-1.5 ${
                    isDisabled
                      ? "bg-neutral-100 dark:bg-neutral-700 opacity-40"
                      : "bg-plum-100 dark:bg-plum-900/30 active:bg-plum-200"
                  }`}
                >
                  <Text
                    className={`font-body-medium text-xs ${
                      isDisabled
                        ? "text-neutral-400"
                        : "text-plum-600 dark:text-plum-400"
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default DatePickerModal;
