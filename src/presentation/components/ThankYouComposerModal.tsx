import { useState, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { X, Camera, Check } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";

import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { useCreateThankYouNote } from "@/src/presentation/hooks/useThankYouNotes";
import { useAuthStore } from "@/stores/authStore";
import type { ThankYouReaction } from "@/src/domain/entities";
import { REACTION_EMOJIS, REACTION_LABELS } from "@/src/domain/entities/ThankYouNote";

interface GiverInfo {
  userId: string;
  displayName: string;
  photoURL: string | null;
}

interface ThankYouComposerModalProps {
  visible: boolean;
  onClose: () => void;
  itemId: string;
  itemTitle: string;
  giver: GiverInfo;
  onSuccess?: () => void;
}

type ModalState = "composing" | "sending" | "success";

const REACTIONS: ThankYouReaction[] = ["heart", "star", "party", "hug"];

export function ThankYouComposerModal({
  visible,
  onClose,
  itemId,
  itemTitle,
  giver,
  onSuccess,
}: ThankYouComposerModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification, impact } = useHaptics();
  const { firebaseUser } = useAuthStore();
  const createThankYou = useCreateThankYouNote();

  const [modalState, setModalState] = useState<ModalState>("composing");
  const [selectedReaction, setSelectedReaction] = useState<ThankYouReaction | null>(null);
  const [message, setMessage] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const handleSelectReaction = (reaction: ThankYouReaction) => {
    impact("light");
    setSelectedReaction(reaction === selectedReaction ? null : reaction);
  };

  const handlePickPhoto = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert("Permission Required", "Please allow access to your photo library.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUri(null);
  };

  const handleSend = useCallback(async () => {
    if (!firebaseUser) {
      Alert.alert("Error", "You must be logged in to send a thank you.");
      return;
    }

    if (!selectedReaction && !message.trim()) {
      Alert.alert("Add Something", "Please add a reaction or message to send your thanks.");
      return;
    }

    setModalState("sending");

    try {
      // TODO: Upload photo to Firebase Storage if photoUri exists
      // For now, we skip image upload

      await createThankYou.mutateAsync({
        itemId,
        itemTitle,
        fromUserId: firebaseUser.uid,
        fromUserName: firebaseUser.displayName || "Someone",
        fromUserPhotoURL: firebaseUser.photoURL,
        toUserId: giver.userId,
        message: message.trim() || null,
        reaction: selectedReaction,
        imageUrl: null, // TODO: Use uploaded image URL
      });

      notification("success");
      setModalState("success");

      // Auto-close after success
      setTimeout(() => {
        handleClose();
        onSuccess?.();
      }, 1500);
    } catch (error) {
      console.error("Error sending thank you:", error);
      notification("error");
      setModalState("composing");
      Alert.alert("Error", "Failed to send thank you. Please try again.");
    }
  }, [
    firebaseUser,
    selectedReaction,
    message,
    itemId,
    itemTitle,
    giver,
    createThankYou,
    notification,
    onSuccess,
  ]);

  const handleClose = useCallback(() => {
    setModalState("composing");
    setSelectedReaction(null);
    setMessage("");
    setPhotoUri(null);
    onClose();
  }, [onClose]);

  const renderContent = () => {
    switch (modalState) {
      case "sending":
        return (
          <View className="items-center py-8">
            <ActivityIndicator size="large" color={colors.plum[500]} />
            <Text className="mt-4 font-body text-base text-neutral-600 dark:text-neutral-400">
              Sending your thanks...
            </Text>
          </View>
        );

      case "success":
        return (
          <View className="items-center py-8">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <Check size={32} color="#16a34a" />
            </View>
            <Text className="text-center font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
              Thank You Sent!
            </Text>
            <Text className="mt-2 text-center font-body text-base text-neutral-600 dark:text-neutral-400">
              {giver.displayName} will receive your message.
            </Text>
          </View>
        );

      case "composing":
      default:
        return (
          <>
            {/* Header */}
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
                Say Thanks to {giver.displayName.split(" ")[0]}
              </Text>
              <Pressable
                onPress={handleClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
              >
                <X size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
              </Pressable>
            </View>

            {/* Item info */}
            <Text
              className="mb-6 font-body text-sm text-neutral-500 dark:text-neutral-400"
              numberOfLines={1}
            >
              for "{itemTitle}"
            </Text>

            {/* Reaction Picker */}
            <Text className="mb-3 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Pick a reaction:
            </Text>
            <View className="mb-6 flex-row gap-3">
              {REACTIONS.map((reaction) => (
                <Pressable
                  key={reaction}
                  onPress={() => handleSelectReaction(reaction)}
                  className={`flex-1 items-center rounded-xl border-2 py-3 ${
                    selectedReaction === reaction
                      ? "border-plum-500 bg-plum-50 dark:bg-plum-900/20"
                      : "border-neutral-200 bg-cream dark:border-neutral-700 dark:bg-neutral-700"
                  }`}
                >
                  <Text className="text-2xl">{REACTION_EMOJIS[reaction]}</Text>
                  <Text
                    className={`mt-1 font-body text-xs ${
                      selectedReaction === reaction
                        ? "text-plum-600 dark:text-plum-400"
                        : "text-neutral-500 dark:text-neutral-400"
                    }`}
                  >
                    {REACTION_LABELS[reaction]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Message Input */}
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Add a message (optional):
            </Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Thank you so much! I love it!"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
              multiline
              numberOfLines={3}
              className="mb-4 min-h-[80px] rounded-xl border border-neutral-200 bg-cream px-4 py-3 font-body text-base text-neutral-800 dark:border-neutral-700 dark:bg-neutral-700 dark:text-neutral-100"
              style={{ textAlignVertical: "top" }}
            />

            {/* Photo Picker */}
            <Text className="mb-2 font-body-medium text-sm text-neutral-700 dark:text-neutral-300">
              Add a photo (optional):
            </Text>
            {photoUri ? (
              <View className="mb-6 relative">
                <Image
                  source={{ uri: photoUri }}
                  className="h-32 w-full rounded-xl"
                  resizeMode="cover"
                />
                <Pressable
                  onPress={handleRemovePhoto}
                  className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-black/50"
                >
                  <X size={16} color="white" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handlePickPhoto}
                className="mb-6 flex-row items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 py-4 dark:border-neutral-600"
              >
                <Camera size={20} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                <Text className="ml-2 font-body text-sm text-neutral-500 dark:text-neutral-400">
                  Add Photo
                </Text>
              </Pressable>
            )}

            {/* Send Button */}
            <AnimatedButton
              title="Send Thank You"
              onPress={handleSend}
              hapticStyle="medium"
              disabled={!selectedReaction && !message.trim()}
            />
          </>
        );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={modalState !== "sending" ? handleClose : undefined}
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

export default ThankYouComposerModal;
