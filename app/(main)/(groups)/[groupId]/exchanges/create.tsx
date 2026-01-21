import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Gift, Calendar, Clock, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { format, addDays } from "date-fns";

import { colors } from "@/config/theme";
import { DatePickerModal } from "@/src/presentation/components/ui";
import { useCreateGiftExchange } from "@/src/presentation/hooks";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/config/constants";
import type { GiftExchangeBudget } from "@/src/domain/entities";

export default function CreateExchangeScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { user, firebaseUser } = useAuthStore();
  const { impact, notification } = useHaptics();

  const createExchange = useCreateGiftExchange();

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(addDays(new Date(), 30));
  const [showEventDatePicker, setShowEventDatePicker] = useState(false);
  const [signupDeadline, setSignupDeadline] = useState<Date | null>(null);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [hasBudget, setHasBudget] = useState(false);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);

  const isLoading = createExchange.isPending;

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Name Required", "Please enter a name for the exchange.");
      return;
    }

    if (!groupId) {
      Alert.alert("Error", "Group information not available. Please go back and try again.");
      return;
    }

    if (!firebaseUser) {
      Alert.alert("Not Logged In", "Please log in to create an exchange.");
      return;
    }

    impact("medium");

    try {
      let budget: GiftExchangeBudget | null = null;
      if (hasBudget && (budgetMin || budgetMax)) {
        budget = {
          min: budgetMin ? parseFloat(budgetMin) : null,
          max: budgetMax ? parseFloat(budgetMax) : null,
          currency,
        };
      }

      await createExchange.mutateAsync({
        creatorId: firebaseUser.uid,
        creatorInfo: {
          displayName: user?.displayName || firebaseUser.displayName || "Unknown",
          photoURL: user?.photoURL || firebaseUser.photoURL || null,
          wishlistId: null,
        },
        input: {
          groupId,
          name: name.trim(),
          description: description.trim() || null,
          eventDate,
          budget,
          signupDeadline,
        },
      });

      notification("success");
      router.back();
    } catch (error) {
      notification("error");
      Alert.alert("Error", "Failed to create exchange. Please try again.");
    }
  };

  const handleCancel = () => {
    impact("light");
    router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: "Create Exchange",
          headerLeft: () => (
            <Pressable
              onPress={handleCancel}
              className="rounded-lg p-2 active:bg-neutral-100 dark:active:bg-neutral-700"
            >
              <X size={22} color={colors.plum[500]} />
            </Pressable>
          ),
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={[]}>
          <ScrollView
            className="flex-1 px-4 pt-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Header Icon */}
            <View className="mb-6 items-center">
              <View className="h-20 w-20 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                <Gift size={40} color={colors.plum[500]} />
              </View>
              <Text className="mt-4 text-center font-body text-sm text-neutral-500 dark:text-neutral-400">
                Create a gift exchange for your group members to participate in
              </Text>
            </View>

            {/* Name Input */}
            <View className="mb-4">
              <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                Exchange Name *
              </Text>
              <TextInput
                className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 font-body text-base text-neutral-800 dark:text-neutral-100"
                placeholder="e.g., Christmas 2024 Secret Santa"
                placeholderTextColor={colors.neutral[400]}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Description Input */}
            <View className="mb-4">
              <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                Description (Optional)
              </Text>
              <TextInput
                className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 font-body text-base text-neutral-800 dark:text-neutral-100"
                placeholder="Add some details about this exchange..."
                placeholderTextColor={colors.neutral[400]}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: "top" }}
              />
            </View>

            {/* Event Date */}
            <View className="mb-4">
              <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                Event Date *
              </Text>
              <Pressable
                onPress={() => setShowEventDatePicker(true)}
                className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3"
              >
                <Calendar size={20} color={colors.plum[500]} />
                <Text className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100">
                  {format(eventDate, "EEEE, MMMM d, yyyy")}
                </Text>
              </Pressable>
            </View>

            {/* Signup Deadline */}
            <View className="mb-4">
              <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                Signup Deadline (Optional)
              </Text>
              <Pressable
                onPress={() => setShowDeadlinePicker(true)}
                className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3"
              >
                <Clock size={20} color={colors.plum[500]} />
                <Text className="ml-3 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100">
                  {signupDeadline
                    ? format(signupDeadline, "EEEE, MMMM d, yyyy")
                    : "No deadline set"}
                </Text>
                {signupDeadline && (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setSignupDeadline(null);
                    }}
                    className="ml-2 rounded-full bg-neutral-200 dark:bg-neutral-700 p-1"
                  >
                    <X size={14} color={colors.neutral[500]} />
                  </Pressable>
                )}
              </Pressable>
            </View>

            {/* Budget Section */}
            <View className="mb-6">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
                  Budget Range (Optional)
                </Text>
                <Pressable
                  onPress={() => setHasBudget(!hasBudget)}
                  className={`h-6 w-11 rounded-full ${
                    hasBudget ? "bg-plum-500" : "bg-neutral-300 dark:bg-neutral-600"
                  }`}
                >
                  <View
                    className={`mt-0.5 h-5 w-5 rounded-full bg-white shadow-sm ${
                      hasBudget ? "ml-5" : "ml-0.5"
                    }`}
                  />
                </Pressable>
              </View>

              {hasBudget && (
                <View className="mt-2">
                  {/* Currency Selector */}
                  <View className="mb-3 flex-row gap-2">
                    {CURRENCIES.map((c) => (
                      <Pressable
                        key={c.code}
                        onPress={() => {
                          setCurrency(c.code);
                          impact("light");
                        }}
                        className={`flex-1 items-center justify-center rounded-xl border py-2 ${
                          currency === c.code
                            ? "border-plum-500 bg-plum-50 dark:bg-plum-900/30"
                            : "border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800"
                        }`}
                      >
                        <Text
                          className={`font-body-medium text-sm ${
                            currency === c.code
                              ? "text-plum-600 dark:text-plum-400"
                              : "text-neutral-600 dark:text-neutral-400"
                          }`}
                        >
                          {c.symbol} {c.code}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {/* Budget Inputs */}
                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <Text className="mb-1 font-body text-xs text-neutral-500">Minimum</Text>
                      <View className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-3 py-2">
                        <Text className="font-body-medium text-base text-neutral-400">
                          {CURRENCIES.find((c) => c.code === currency)?.symbol}
                        </Text>
                        <TextInput
                          className="ml-2 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                          placeholder="0"
                          placeholderTextColor={colors.neutral[400]}
                          value={budgetMin}
                          onChangeText={setBudgetMin}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                    <View className="flex-1">
                      <Text className="mb-1 font-body text-xs text-neutral-500">Maximum</Text>
                      <View className="flex-row items-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-3 py-2">
                        <Text className="font-body-medium text-base text-neutral-400">
                          {CURRENCIES.find((c) => c.code === currency)?.symbol}
                        </Text>
                        <TextInput
                          className="ml-2 flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                          placeholder="50"
                          placeholderTextColor={colors.neutral[400]}
                          value={budgetMax}
                          onChangeText={setBudgetMax}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Info Box */}
            <View className="mb-6 rounded-xl bg-plum-50 dark:bg-plum-900/20 p-4">
              <Text className="font-body-medium text-sm text-plum-700 dark:text-plum-300">
                What happens next?
              </Text>
              <Text className="mt-1 font-body text-sm text-plum-600 dark:text-plum-400">
                1. Create the exchange (you'll be added automatically){"\n"}
                2. Open signups for group members to join{"\n"}
                3. Once everyone has joined, draw names{"\n"}
                4. Reveal assignments to participants
              </Text>
            </View>
          </ScrollView>

          {/* Create Button */}
          <View className="border-t border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 pb-8 pt-4">
            <Pressable
              onPress={handleCreate}
              disabled={isLoading || !name.trim()}
              className={`rounded-xl py-4 ${
                isLoading || !name.trim()
                  ? "bg-neutral-300 dark:bg-neutral-700"
                  : "bg-plum-500 active:bg-plum-600"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-center font-body-semibold text-base text-white">
                  Create Exchange
                </Text>
              )}
            </Pressable>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {/* Date Picker Modals */}
      <DatePickerModal
        visible={showEventDatePicker}
        onClose={() => setShowEventDatePicker(false)}
        onSelect={(date) => setEventDate(date)}
        value={eventDate}
        minimumDate={new Date()}
        title="Event Date"
      />

      <DatePickerModal
        visible={showDeadlinePicker}
        onClose={() => setShowDeadlinePicker(false)}
        onSelect={(date) => setSignupDeadline(date)}
        value={signupDeadline || addDays(new Date(), 7)}
        minimumDate={new Date()}
        maximumDate={eventDate}
        title="Signup Deadline"
      />
    </>
  );
}
