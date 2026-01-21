import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

type ImpactStyle = "light" | "medium" | "heavy";
type NotificationType = "success" | "warning" | "error";

export function useHaptics() {
  const isHapticsAvailable = Platform.OS !== "web";

  const impact = (style: ImpactStyle = "light") => {
    if (!isHapticsAvailable) return;

    const styleMap = {
      light: Haptics.ImpactFeedbackStyle.Light,
      medium: Haptics.ImpactFeedbackStyle.Medium,
      heavy: Haptics.ImpactFeedbackStyle.Heavy,
    };

    Haptics.impactAsync(styleMap[style]);
  };

  const notification = (type: NotificationType) => {
    if (!isHapticsAvailable) return;

    const typeMap = {
      success: Haptics.NotificationFeedbackType.Success,
      warning: Haptics.NotificationFeedbackType.Warning,
      error: Haptics.NotificationFeedbackType.Error,
    };

    Haptics.notificationAsync(typeMap[type]);
  };

  const selection = () => {
    if (!isHapticsAvailable) return;
    Haptics.selectionAsync();
  };

  return {
    impact,
    notification,
    selection,
    isHapticsAvailable,
  };
}
