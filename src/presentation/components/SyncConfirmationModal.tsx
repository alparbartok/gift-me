import { useState } from "react";
import { View, Text, Modal, ActivityIndicator } from "react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { Cloud, Trash2, CheckCircle, AlertCircle } from "lucide-react-native";

import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import type { GuestSyncInfo, SyncResult } from "@/src/data/services";

interface SyncConfirmationModalProps {
  visible: boolean;
  syncInfo: GuestSyncInfo | null;
  onSync: () => Promise<SyncResult>;
  onDiscard: () => Promise<void>;
  onClose: () => void;
}

type SyncState = "confirm" | "syncing" | "success" | "error";

export function SyncConfirmationModal({
  visible,
  syncInfo,
  onSync,
  onDiscard,
  onClose,
}: SyncConfirmationModalProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { notification } = useHaptics();
  const [syncState, setSyncState] = useState<SyncState>("confirm");
  const [progressMessage, setProgressMessage] = useState("");
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  const handleSync = async () => {
    setSyncState("syncing");
    setProgressMessage("Starting sync...");

    try {
      const result = await onSync();
      setSyncResult(result);

      if (result.success) {
        notification("success");
        setSyncState("success");
      } else {
        notification("error");
        setSyncState("error");
      }
    } catch {
      notification("error");
      setSyncState("error");
    }
  };

  const handleDiscard = async () => {
    setSyncState("syncing");
    setProgressMessage("Discarding guest data...");

    try {
      await onDiscard();
      notification("success");
      onClose();
    } catch {
      notification("error");
      setSyncState("error");
    }
  };

  const handleClose = () => {
    setSyncState("confirm");
    setProgressMessage("");
    setSyncResult(null);
    onClose();
  };

  const renderContent = () => {
    switch (syncState) {
      case "confirm":
        return (
          <>
            <View className="mb-4 h-16 w-16 items-center justify-center self-center rounded-full bg-plum-100 dark:bg-plum-900/30">
              <Cloud size={32} color={colors.plum[500]} />
            </View>

            <Text className="mb-2 text-center font-display text-xl text-neutral-800 dark:text-neutral-100">
              Sync Your Wishlist?
            </Text>

            <Text className="mb-6 text-center font-body text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
              You have {syncInfo?.itemCount ?? 0} item
              {(syncInfo?.itemCount ?? 0) !== 1 ? "s" : ""}{" "}
              {syncInfo?.imageCount ? `and ${syncInfo.imageCount} image${syncInfo.imageCount !== 1 ? "s" : ""} ` : ""}
              saved locally. Would you like to sync them to your account?
            </Text>

            <View className="gap-3">
              <AnimatedButton
                title="Sync to Cloud"
                onPress={handleSync}
                leftIcon={<Cloud size={18} color="white" />}
                hapticStyle="medium"
              />

              <AnimatedButton
                title="Discard & Start Fresh"
                variant="outline"
                onPress={handleDiscard}
                leftIcon={
                  <Trash2
                    size={18}
                    color={isDark ? colors.neutral[400] : colors.neutral[600]}
                  />
                }
              />
            </View>
          </>
        );

      case "syncing":
        return (
          <>
            <ActivityIndicator
              size="large"
              color={colors.plum[500]}
              style={{ marginBottom: 16 }}
            />
            <Text className="text-center font-body text-base text-neutral-600 dark:text-neutral-400">
              {progressMessage}
            </Text>
          </>
        );

      case "success":
        return (
          <>
            <View className="mb-4 h-16 w-16 items-center justify-center self-center rounded-full bg-gold-100 dark:bg-gold-700/30">
              <CheckCircle size={32} color={colors.gold[500]} />
            </View>

            <Text className="mb-2 text-center font-display text-xl text-neutral-800 dark:text-neutral-100">
              Sync Complete!
            </Text>

            <Text className="mb-6 text-center font-body text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
              Successfully synced {syncResult?.itemsSynced ?? 0} item
              {(syncResult?.itemsSynced ?? 0) !== 1 ? "s" : ""}
              {syncResult?.imagesMigrated
                ? ` and ${syncResult.imagesMigrated} image${syncResult.imagesMigrated !== 1 ? "s" : ""}`
                : ""}{" "}
              to your account.
            </Text>

            <AnimatedButton
              title="Continue"
              onPress={handleClose}
              hapticStyle="light"
            />
          </>
        );

      case "error":
        return (
          <>
            <View className="mb-4 h-16 w-16 items-center justify-center self-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertCircle size={32} color={colors.error} />
            </View>

            <Text className="mb-2 text-center font-display text-xl text-neutral-800 dark:text-neutral-100">
              Sync Failed
            </Text>

            <Text className="mb-6 text-center font-body text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
              {syncResult?.errors?.[0] ?? "Something went wrong. Please try again."}
            </Text>

            <View className="gap-3">
              <AnimatedButton
                title="Try Again"
                onPress={handleSync}
                hapticStyle="medium"
              />

              <AnimatedButton
                title="Skip for Now"
                variant="ghost"
                onPress={handleClose}
              />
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
      onRequestClose={syncState !== "syncing" ? handleClose : undefined}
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
    </Modal>
  );
}

export default SyncConfirmationModal;
