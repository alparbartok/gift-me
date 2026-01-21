import React, { useState } from "react";
import { View, StyleSheet, Share, Platform } from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  Text,
  Button,
  ButtonText,
  VStack,
  HStack,
  Pressable,
  Toast,
  ToastTitle,
  useToast,
} from "@gluestack-ui/themed";
import { Copy, Share2, QrCode, Link2 } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { QRCodeDisplay } from "./QRCodeDisplay";
import {
  formatShareCodeForDisplay,
  generateShareLink,
  generateWebShareLink,
} from "@/lib/utils";
import { colors } from "@/config/theme";

interface ShareSheetProps {
  shareCode: string;
  displayName: string;
}

type ShareOption = "qr" | "code" | "link";

export const ShareSheet: React.FC<ShareSheetProps> = ({ shareCode, displayName }) => {
  const [activeOption, setActiveOption] = useState<ShareOption>("qr");
  const toast = useToast();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const shareLink = generateWebShareLink(shareCode);
  const deepLink = generateShareLink(shareCode);
  const formattedCode = formatShareCodeForDisplay(shareCode);

  // Dynamic colors based on theme
  const themeColors = {
    primary: colors.plum[500],
    text: isDark ? colors.neutral[100] : colors.neutral[800],
    textSecondary: isDark ? colors.neutral[400] : colors.neutral[500],
    textMuted: isDark ? colors.neutral[500] : colors.neutral[400],
    background: isDark ? colors.neutral[800] : colors.neutral[100],
    card: isDark ? colors.neutral[700] : colors.cream,
    border: isDark ? colors.neutral[600] : colors.neutral[200],
  };

  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    toast.show({
      placement: "top",
      render: ({ id }) => (
        <Toast nativeID={`toast-${id}`} action="success">
          <ToastTitle>{label} copied to clipboard!</ToastTitle>
        </Toast>
      ),
    });
  };

  const handleShare = async () => {
    try {
      const message = `Check out my wishlist on Gift Me!\n\nShare Code: ${formattedCode}\n\nOpen in app: ${deepLink}\nOr visit: ${shareLink}`;

      await Share.share({
        message,
        url: Platform.OS === "ios" ? shareLink : undefined,
        title: `${displayName}'s Wishlist`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  return (
    <VStack style={styles.container} space="lg">
      <Text style={[styles.title, { color: themeColors.text }]}>Share Your Wishlist</Text>
      <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
        Let friends and family see what you'd love to receive
      </Text>

      {/* Tab selector */}
      <HStack style={[styles.tabContainer, { backgroundColor: themeColors.background }]}>
        <Pressable
          style={[
            styles.tab,
            activeOption === "qr" && [styles.activeTab, { backgroundColor: themeColors.card }],
          ]}
          onPress={() => setActiveOption("qr")}
        >
          <QrCode size={20} color={activeOption === "qr" ? themeColors.primary : themeColors.textMuted} />
          <Text
            style={[
              styles.tabText,
              { color: themeColors.textMuted },
              activeOption === "qr" && { color: themeColors.primary },
            ]}
          >
            QR Code
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.tab,
            activeOption === "code" && [styles.activeTab, { backgroundColor: themeColors.card }],
          ]}
          onPress={() => setActiveOption("code")}
        >
          <Copy size={20} color={activeOption === "code" ? themeColors.primary : themeColors.textMuted} />
          <Text
            style={[
              styles.tabText,
              { color: themeColors.textMuted },
              activeOption === "code" && { color: themeColors.primary },
            ]}
          >
            Code
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.tab,
            activeOption === "link" && [styles.activeTab, { backgroundColor: themeColors.card }],
          ]}
          onPress={() => setActiveOption("link")}
        >
          <Link2 size={20} color={activeOption === "link" ? themeColors.primary : themeColors.textMuted} />
          <Text
            style={[
              styles.tabText,
              { color: themeColors.textMuted },
              activeOption === "link" && { color: themeColors.primary },
            ]}
          >
            Link
          </Text>
        </Pressable>
      </HStack>

      {/* Content based on active option */}
      <View style={styles.content}>
        {activeOption === "qr" && (
          <VStack style={styles.qrContainer} space="md">
            <QRCodeDisplay shareCode={shareCode} size={180} showCode={false} />
            <Text style={[styles.hint, { color: themeColors.textMuted }]}>
              Friends can scan this with their Gift Me! app
            </Text>
          </VStack>
        )}

        {activeOption === "code" && (
          <VStack style={styles.codeContainer} space="md">
            <View style={[styles.codeBox, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}>
              <Text style={[styles.codeText, { color: themeColors.text }]}>{formattedCode}</Text>
            </View>
            <Button
              variant="outline"
              onPress={() => copyToClipboard(shareCode, "Share code")}
              style={[styles.copyButton, { borderColor: themeColors.primary }]}
            >
              <Copy size={18} color={themeColors.primary} style={{ marginRight: 8 }} />
              <ButtonText style={{ color: themeColors.primary }}>Copy Code</ButtonText>
            </Button>
            <Text style={[styles.hint, { color: themeColors.textMuted }]}>
              Friends can enter this code in the app to find you
            </Text>
          </VStack>
        )}

        {activeOption === "link" && (
          <VStack style={styles.linkContainer} space="md">
            <View style={[styles.linkBox, { backgroundColor: themeColors.background }]}>
              <Text style={[styles.linkText, { color: themeColors.textSecondary }]} numberOfLines={2}>
                {shareLink}
              </Text>
            </View>
            <Button
              variant="outline"
              onPress={() => copyToClipboard(shareLink, "Link")}
              style={[styles.copyButton, { borderColor: themeColors.primary }]}
            >
              <Copy size={18} color={themeColors.primary} style={{ marginRight: 8 }} />
              <ButtonText style={{ color: themeColors.primary }}>Copy Link</ButtonText>
            </Button>
            <Text style={[styles.hint, { color: themeColors.textMuted }]}>
              Share this link via text, email, or social media
            </Text>
          </VStack>
        )}
      </View>

      {/* Share button */}
      <Button onPress={handleShare} style={[styles.shareButton, { backgroundColor: themeColors.primary }]}>
        <Share2 size={20} color="#fff" style={{ marginRight: 8 }} />
        <ButtonText>Share via...</ButtonText>
      </Button>
    </VStack>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
  },
  tabContainer: {
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  activeTab: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "500",
  },
  content: {
    minHeight: 280,
    justifyContent: "center",
  },
  qrContainer: {
    alignItems: "center",
  },
  codeContainer: {
    alignItems: "center",
  },
  codeBox: {
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: "dashed",
  },
  codeText: {
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: 4,
  },
  linkContainer: {
    alignItems: "center",
    width: "100%",
  },
  linkBox: {
    padding: 16,
    borderRadius: 12,
    width: "100%",
  },
  linkText: {
    fontSize: 14,
    textAlign: "center",
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  hint: {
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ShareSheet;
