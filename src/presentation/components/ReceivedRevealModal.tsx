import { View, Text, Modal, Pressable, Image } from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut, BounceIn } from "react-native-reanimated";
import { Gift, User as UserIcon, X } from "lucide-react-native";

import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";

interface GiverInfo {
  userId: string;
  displayName: string;
  photoURL: string | null;
}

interface ReceivedRevealModalProps {
  visible: boolean;
  onClose: () => void;
  itemTitle: string;
  giver: GiverInfo | null;
  onSendThankYou: () => void;
  onMaybeLater: () => void;
}

export function ReceivedRevealModal({
  visible,
  onClose,
  itemTitle,
  giver,
  onSendThankYou,
  onMaybeLater,
}: ReceivedRevealModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          className="w-full max-w-sm rounded-3xl bg-warmWhite p-6 dark:bg-neutral-800"
        >
          {/* Close button */}
          <Pressable
            onPress={onClose}
            className="absolute right-4 top-4 h-8 w-8 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
          >
            <X size={18} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
          </Pressable>

          {/* Celebration icon */}
          <Animated.View
            entering={BounceIn.delay(200)}
            className="mb-4 items-center"
          >
            <View className="h-20 w-20 items-center justify-center rounded-full bg-gold-100 dark:bg-gold-900/30">
              <Text className="text-4xl">🎉</Text>
            </View>
          </Animated.View>

          {/* Title */}
          <Text className="mb-2 text-center font-display-bold text-2xl text-neutral-800 dark:text-neutral-100">
            Surprise!
          </Text>

          {/* Item title */}
          <Text
            className="mb-6 text-center font-body text-base text-neutral-500 dark:text-neutral-400"
            numberOfLines={2}
          >
            Someone got you "{itemTitle}"
          </Text>

          {/* Giver reveal */}
          {giver ? (
            <View className="mb-6 items-center">
              <Text className="mb-3 text-center font-body text-sm text-neutral-500 dark:text-neutral-400">
                This gift was from:
              </Text>
              <View className="flex-row items-center rounded-xl bg-plum-50 px-4 py-3 dark:bg-plum-900/20">
                {giver.photoURL ? (
                  <Image
                    source={{ uri: giver.photoURL }}
                    className="h-12 w-12 rounded-full"
                  />
                ) : (
                  <View className="h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-800">
                    <UserIcon size={24} color={colors.plum[500]} />
                  </View>
                )}
                <Text className="ml-3 font-display-semibold text-lg text-plum-700 dark:text-plum-300">
                  {giver.displayName}
                </Text>
              </View>
            </View>
          ) : (
            <View className="mb-6 items-center">
              <View className="flex-row items-center rounded-xl bg-neutral-100 px-4 py-3 dark:bg-neutral-700">
                <Gift size={20} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                <Text className="ml-2 font-body text-sm text-neutral-600 dark:text-neutral-400">
                  Anonymous giver
                </Text>
              </View>
            </View>
          )}

          {/* Question */}
          <Text className="mb-4 text-center font-body text-base text-neutral-600 dark:text-neutral-300">
            Would you like to say thanks?
          </Text>

          {/* Action buttons */}
          <View className="gap-3">
            <AnimatedButton
              title="Send Thank You"
              onPress={onSendThankYou}
              hapticStyle="medium"
              disabled={!giver}
            />
            <AnimatedButton
              title="Maybe Later"
              variant="outline"
              onPress={onMaybeLater}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default ReceivedRevealModal;
