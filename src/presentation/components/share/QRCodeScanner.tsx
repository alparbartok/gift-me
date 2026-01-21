import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Alert, Dimensions } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { Text, Button, ButtonText, Pressable } from "@gluestack-ui/themed";
import { X } from "lucide-react-native";
import { isValidShareCode, normalizeShareCode } from "@/lib/utils";
import { APP_SCHEME } from "@/config/constants";

interface QRCodeScannerProps {
  onScan: (shareCode: string) => void;
  onClose: () => void;
}

const { width } = Dimensions.get("window");
const SCAN_AREA_SIZE = width * 0.7;

export const QRCodeScanner: React.FC<QRCodeScannerProps> = ({ onScan, onClose }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const handleBarCodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (scanned) return;

      const { data } = result;

      // Extract share code from deep link or direct code
      let shareCode: string | null = null;

      // Check if it's a deep link
      if (data.startsWith(`${APP_SCHEME}://wishlist/`)) {
        shareCode = data.replace(`${APP_SCHEME}://wishlist/`, "");
      } else if (data.startsWith("https://giftme.app/wishlist/")) {
        shareCode = data.replace("https://giftme.app/wishlist/", "");
      } else if (isValidShareCode(data)) {
        // Direct share code
        shareCode = data;
      }

      if (shareCode && isValidShareCode(shareCode)) {
        setScanned(true);
        onScan(normalizeShareCode(shareCode));
      } else {
        // Invalid QR code
        Alert.alert(
          "Invalid QR Code",
          "This QR code doesn't contain a valid Gift Me! share code.",
          [
            {
              text: "Try Again",
              onPress: () => setScanned(false),
            },
            {
              text: "Cancel",
              onPress: onClose,
              style: "cancel",
            },
          ]
        );
      }
    },
    [scanned, onScan, onClose]
  );

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>
          Camera permission is required to scan QR codes
        </Text>
        <Button onPress={requestPermission} style={styles.permissionButton}>
          <ButtonText>Grant Permission</ButtonText>
        </Button>
        <Button variant="outline" onPress={onClose} style={styles.cancelButton}>
          <ButtonText>Cancel</ButtonText>
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        {/* Top overlay */}
        <View style={styles.overlayTop} />

        {/* Middle row with scan area */}
        <View style={styles.overlayMiddle}>
          <View style={styles.overlaySide} />
          <View style={styles.scanArea}>
            {/* Corner markers */}
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>
          <View style={styles.overlaySide} />
        </View>

        {/* Bottom overlay with instructions */}
        <View style={styles.overlayBottom}>
          <Text style={styles.instructionText}>
            Point your camera at a Gift Me! QR code
          </Text>

          <Button
            variant="outline"
            onPress={() => setTorch(!torch)}
            style={styles.torchButton}
          >
            <ButtonText style={styles.torchButtonText}>
              {torch ? "Turn Off Flash" : "Turn On Flash"}
            </ButtonText>
          </Button>
        </View>
      </View>

      {/* Close button */}
      <Pressable style={styles.closeButton} onPress={onClose}>
        <X size={24} color="white" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#fff",
  },
  permissionText: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
    color: "#333",
  },
  permissionButton: {
    marginBottom: 12,
    minWidth: 200,
  },
  cancelButton: {
    minWidth: 200,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  overlayMiddle: {
    flexDirection: "row",
  },
  overlaySide: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  scanArea: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    position: "relative",
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    alignItems: "center",
    paddingTop: 24,
  },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderColor: "#fff",
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  instructionText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
  },
  torchButton: {
    borderColor: "#fff",
  },
  torchButtonText: {
    color: "#fff",
  },
  closeButton: {
    position: "absolute",
    top: 60,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
});

export default QRCodeScanner;
