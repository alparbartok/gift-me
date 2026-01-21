import React from "react";
import { View, StyleSheet } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { Text } from "@gluestack-ui/themed";
import { generateShareLink, formatShareCodeForDisplay } from "@/lib/utils";

interface QRCodeDisplayProps {
  shareCode: string;
  size?: number;
  showCode?: boolean;
  backgroundColor?: string;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  shareCode,
  size = 200,
  showCode = true,
  backgroundColor = "white",
}) => {
  const shareLink = generateShareLink(shareCode);

  return (
    <View style={styles.container}>
      <View style={[styles.qrContainer, { backgroundColor }]}>
        <QRCode
          value={shareLink}
          size={size}
          backgroundColor={backgroundColor}
          color="#000"
          ecl="M" // Medium error correction level
        />
      </View>

      {showCode && (
        <View style={styles.codeContainer}>
          <Text style={styles.label}>Share Code</Text>
          <Text style={styles.code}>{formatShareCodeForDisplay(shareCode)}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 16,
  },
  qrContainer: {
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  codeContainer: {
    alignItems: "center",
    gap: 4,
  },
  label: {
    fontSize: 14,
    color: "#666",
  },
  code: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#333",
  },
});

export default QRCodeDisplay;
