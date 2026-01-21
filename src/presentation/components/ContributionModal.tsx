import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
  Pressable,
  Alert,
} from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { Coins, MessageSquare, EyeOff, X, Check, Trash2 } from "lucide-react-native";

import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import {
  useCreateContribution,
  useUpdateContribution,
  useDeleteContribution,
} from "@/src/presentation/hooks/useMoneyGifts";
import type { MoneyGift } from "@/src/domain/entities";

interface ContributionModalProps {
  visible: boolean;
  onClose: () => void;
  itemTitle: string;
  wishlistOwnerId: string;
  itemId: string;
  targetAmount: number;
  currency: string;
  existingContribution?: MoneyGift | null;
  currentProgress?: {
    totalContributed: number;
    percentage: number;
    remaining: number;
  };
  defaultAmount?: number; // Pre-fill with item price or suggested amount
}

type ModalState = "input" | "submitting" | "success";

export function ContributionModal({
  visible,
  onClose,
  itemTitle,
  wishlistOwnerId,
  itemId,
  targetAmount,
  currency,
  existingContribution,
  currentProgress,
  defaultAmount,
}: ContributionModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification } = useHaptics();

  const [modalState, setModalState] = useState<ModalState>("input");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  const createContribution = useCreateContribution();
  const updateContribution = useUpdateContribution();
  const deleteContribution = useDeleteContribution();

  const currencySymbol = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency;

  // Pre-fill form if editing existing contribution or use default amount
  useEffect(() => {
    if (visible) {
      if (existingContribution) {
        setAmount(existingContribution.amount.toString());
        setMessage(existingContribution.message || "");
        setIsAnonymous(existingContribution.isAnonymousToOwner);
      } else {
        // Use default amount if provided, otherwise empty
        setAmount(defaultAmount ? defaultAmount.toString() : "");
        setMessage("");
        setIsAnonymous(false);
      }
      setModalState("input");
    }
  }, [visible, existingContribution, defaultAmount]);

  const handleSubmit = useCallback(async () => {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid contribution amount.");
      return;
    }

    setModalState("submitting");

    try {
      // TODO: PAYMENT INTEGRATION
      // 1. Show payment sheet (Stripe/PayPal)
      // 2. Process payment with parsedAmount and currency
      // 3. On payment success, create contribution record
      // 4. On payment failure, show error and return
      //
      // Example Stripe integration:
      // const { paymentIntent, error } = await confirmPayment({
      //   paymentMethodType: 'Card',
      //   amount: parsedAmount * 100, // cents
      //   currency: currency.toLowerCase(),
      // });
      // if (error) {
      //   throw new Error(error.message);
      // }

      // For now: Create contribution directly (honor system)
      if (existingContribution) {
        // Update existing contribution
        await updateContribution.mutateAsync({
          giftId: existingContribution.id,
          amount: parsedAmount,
          wishlistOwnerId,
          itemId,
        });
      } else {
        // Create new contribution
        await createContribution.mutateAsync({
          wishlistOwnerId,
          itemId,
          amount: parsedAmount,
          currency,
          message: message.trim() || null,
          isAnonymousToOwner: isAnonymous,
        });
      }

      notification("success");
      setModalState("success");

      // Auto-close after success
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (error) {
      notification("error");
      setModalState("input");
      Alert.alert(
        "Error",
        existingContribution
          ? "Failed to update contribution. Please try again."
          : "Failed to create contribution. Please try again."
      );
    }
  }, [
    amount,
    message,
    isAnonymous,
    existingContribution,
    wishlistOwnerId,
    itemId,
    currency,
    createContribution,
    updateContribution,
    notification,
  ]);

  const handleDelete = useCallback(async () => {
    if (!existingContribution) return;

    Alert.alert(
      "Remove Contribution",
      "Are you sure you want to remove your contribution?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setModalState("submitting");
            try {
              await deleteContribution.mutateAsync({
                giftId: existingContribution.id,
                wishlistOwnerId,
                itemId,
              });
              notification("success");
              handleClose();
            } catch (error) {
              notification("error");
              setModalState("input");
              Alert.alert("Error", "Failed to remove contribution. Please try again.");
            }
          },
        },
      ]
    );
  }, [existingContribution, wishlistOwnerId, itemId, deleteContribution, notification]);

  const handleClose = useCallback(() => {
    setModalState("input");
    setAmount("");
    setMessage("");
    setIsAnonymous(false);
    onClose();
  }, [onClose]);

  const renderContent = () => {
    switch (modalState) {
      case "submitting":
        return (
          <View className="items-center py-8">
            <ActivityIndicator size="large" color={colors.plum[500]} />
            <Text className="mt-4 font-body text-base text-neutral-600 dark:text-neutral-400">
              {existingContribution ? "Updating contribution..." : "Processing..."}
            </Text>
          </View>
        );

      case "success":
        return (
          <View className="items-center py-8">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <Check size={32} color="#16a34a" />
            </View>
            <Text className="text-center font-display text-xl text-neutral-800 dark:text-neutral-100">
              {existingContribution ? "Contribution Updated!" : "Thank You!"}
            </Text>
            <Text className="mt-2 text-center font-body text-base text-neutral-600 dark:text-neutral-400">
              Your contribution of {currencySymbol}
              {parseFloat(amount).toFixed(2)} has been recorded.
            </Text>
          </View>
        );

      case "input":
      default:
        return (
          <>
            {/* Header with close button */}
            <View className="mb-4 flex-row items-center justify-between">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                <Coins size={20} color={colors.plum[500]} />
              </View>
              <Pressable
                onPress={handleClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
              >
                <X size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
              </Pressable>
            </View>

            <Text className="mb-1 font-display text-xl text-neutral-800 dark:text-neutral-100">
              {existingContribution ? "Update Contribution" : "Contribute"}
            </Text>
            <Text
              className="mb-4 font-body text-sm text-neutral-500 dark:text-neutral-400"
              numberOfLines={1}
            >
              for {itemTitle}
            </Text>

            {/* Progress info */}
            {currentProgress && (
              <View className="mb-4 rounded-lg bg-neutral-100 p-3 dark:bg-neutral-700">
                <View className="mb-2 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-600">
                  <View
                    className="h-full rounded-full bg-plum-500"
                    style={{ width: `${currentProgress.percentage}%` }}
                  />
                </View>
                <Text className="text-center font-body text-xs text-neutral-600 dark:text-neutral-400">
                  {currencySymbol}
                  {currentProgress.totalContributed.toFixed(2)} of {currencySymbol}
                  {targetAmount.toFixed(2)} raised ({currentProgress.percentage}%)
                </Text>
              </View>
            )}

            {/* Amount Input */}
            <Text className="mb-2 font-body text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Amount
            </Text>
            <View className="mb-4 flex-row items-center rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-600 dark:bg-neutral-700">
              <Text className="mr-2 font-display text-lg text-neutral-500 dark:text-neutral-400">
                {currencySymbol}
              </Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                className="flex-1 font-display text-xl text-neutral-800 dark:text-neutral-100"
              />
            </View>

            {/* Message Input */}
            <Text className="mb-2 font-body text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Message (optional)
            </Text>
            <View className="mb-4 flex-row items-start rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-600 dark:bg-neutral-700">
              <MessageSquare
                size={18}
                color={isDark ? colors.neutral[500] : colors.neutral[400]}
                style={{ marginTop: 2, marginRight: 8 }}
              />
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Add a note..."
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                multiline
                numberOfLines={2}
                className="flex-1 font-body text-base text-neutral-800 dark:text-neutral-100"
                style={{ textAlignVertical: "top", minHeight: 48 }}
              />
            </View>

            {/* Anonymous toggle - only for new contributions */}
            {!existingContribution && (
              <Pressable
                onPress={() => setIsAnonymous(!isAnonymous)}
                className="mb-6 flex-row items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-600 dark:bg-neutral-700"
              >
                <View className="flex-row items-center">
                  <EyeOff
                    size={18}
                    color={isDark ? colors.neutral[400] : colors.neutral[600]}
                    style={{ marginRight: 12 }}
                  />
                  <View>
                    <Text className="font-body text-base text-neutral-800 dark:text-neutral-100">
                      Hide from owner
                    </Text>
                    <Text className="font-body text-xs text-neutral-500 dark:text-neutral-400">
                      Only other friends will see your name
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  trackColor={{ false: colors.neutral[300], true: colors.plum[500] }}
                  thumbColor="white"
                />
              </Pressable>
            )}

            {/* Action buttons */}
            <View className="gap-3">
              <AnimatedButton
                title={existingContribution ? "Update Contribution" : "Contribute"}
                onPress={handleSubmit}
                hapticStyle="medium"
                disabled={!amount || parseFloat(amount) <= 0}
              />

              {existingContribution && (
                <AnimatedButton
                  title="Remove Contribution"
                  variant="outline"
                  onPress={handleDelete}
                  leftIcon={
                    <Trash2
                      size={18}
                      color={isDark ? colors.neutral[400] : colors.neutral[600]}
                    />
                  }
                />
              )}
            </View>
          </>
        );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={modalState !== "submitting" ? handleClose : undefined}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-6">
          <Animated.View
            entering={FadeIn}
            exiting={FadeOut}
            className="w-full max-w-sm rounded-2xl bg-warmWhite p-6 dark:bg-neutral-800"
          >
            {renderContent()}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default ContributionModal;
