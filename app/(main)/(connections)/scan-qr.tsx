import React, { useState } from "react";
import { View, Text, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";

import { QRCodeScanner } from "@/src/presentation/components/share";
import { useSendRequestByShareCode } from "@/src/presentation/hooks";
import { colors } from "@/config/theme";

export default function ScanQRScreen() {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const sendRequest = useSendRequestByShareCode();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const handleScan = async (shareCode: string) => {
    if (isProcessing) return;

    setIsProcessing(true);

    try {
      await sendRequest.mutateAsync(shareCode);
      Alert.alert(
        "Request Sent!",
        "Your connection request has been sent successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to send connection request";

      Alert.alert("Error", errorMessage, [
        {
          text: "Try Again",
          onPress: () => setIsProcessing(false),
        },
        {
          text: "Cancel",
          onPress: () => router.back(),
          style: "cancel",
        },
      ]);
    }
  };

  const handleClose = () => {
    router.back();
  };

  if (isProcessing) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 gap-4">
        <ActivityIndicator size="large" color={colors.plum[500]} />
        <Text className="text-base text-neutral-600 dark:text-neutral-400">
          Sending connection request...
        </Text>
      </View>
    );
  }

  return <QRCodeScanner onScan={handleScan} onClose={handleClose} />;
}
