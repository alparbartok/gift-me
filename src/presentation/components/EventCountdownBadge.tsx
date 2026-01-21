import { View, Text } from "react-native";
import { useColorScheme } from "nativewind";
import {
  Cake,
  Gift,
  Sparkles,
  Heart,
  Baby,
  GraduationCap,
  Home,
  Calendar,
  type LucideIcon,
} from "lucide-react-native";

import type { WishlistEvent, EventType, CountdownStatus } from "@/src/domain/entities";
import { getCountdownStatus, formatCountdown, getNextOccurrence } from "@/src/domain/entities";

// Map event types to Lucide icons
const EVENT_ICONS: Record<EventType, LucideIcon> = {
  birthday: Cake,
  christmas: Gift,
  hanukkah: Sparkles,
  wedding: Heart,
  baby_shower: Baby,
  graduation: GraduationCap,
  housewarming: Home,
  anniversary: Heart,
  other: Calendar,
};

// Status-based colors
const STATUS_COLORS: Record<
  CountdownStatus,
  { bg: string; bgDark: string; text: string; textDark: string; icon: string; iconDark: string }
> = {
  far: {
    bg: "bg-neutral-100",
    bgDark: "dark:bg-neutral-700",
    text: "text-neutral-600",
    textDark: "dark:text-neutral-300",
    icon: "#6B5C6B",
    iconDark: "#CCC4CC",
  },
  approaching: {
    bg: "bg-gold-100",
    bgDark: "dark:bg-gold-700/40",
    text: "text-gold-700",
    textDark: "dark:text-gold-300",
    icon: "#A67B2E",
    iconDark: "#E0C28F",
  },
  urgent: {
    bg: "bg-red-100",
    bgDark: "dark:bg-red-900/40",
    text: "text-red-700",
    textDark: "dark:text-red-300",
    icon: "#B91C1C",
    iconDark: "#FCA5A5",
  },
  today: {
    bg: "bg-green-100",
    bgDark: "dark:bg-green-900/40",
    text: "text-green-700",
    textDark: "dark:text-green-300",
    icon: "#15803D",
    iconDark: "#86EFAC",
  },
  past: {
    bg: "bg-neutral-100",
    bgDark: "dark:bg-neutral-800",
    text: "text-neutral-500",
    textDark: "dark:text-neutral-500",
    icon: "#8A7A8A",
    iconDark: "#8A7A8A",
  },
};

// Size configurations
const SIZE_CONFIG = {
  small: {
    container: "px-2 py-1 rounded-md",
    icon: 12,
    text: "text-xs",
    gap: "gap-1",
  },
  medium: {
    container: "px-3 py-1.5 rounded-lg",
    icon: 14,
    text: "text-sm",
    gap: "gap-1.5",
  },
  large: {
    container: "px-4 py-2 rounded-xl",
    icon: 18,
    text: "text-base",
    gap: "gap-2",
  },
} as const;

interface EventCountdownBadgeProps {
  event: WishlistEvent;
  size?: "small" | "medium" | "large";
  showIcon?: boolean;
  showEventName?: boolean;
}

export function EventCountdownBadge({
  event,
  size = "medium",
  showIcon = true,
  showEventName = false,
}: EventCountdownBadgeProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  // For recurring events, use next occurrence
  const effectiveDate = event.recurring ? getNextOccurrence(event.date) : event.date;
  const status = getCountdownStatus(effectiveDate);
  const countdownText = formatCountdown(effectiveDate);

  const Icon = EVENT_ICONS[event.type];
  const statusColors = STATUS_COLORS[status];
  const sizeConfig = SIZE_CONFIG[size];

  const iconColor = isDark ? statusColors.iconDark : statusColors.icon;

  return (
    <View
      className={`flex-row items-center ${sizeConfig.container} ${sizeConfig.gap} ${statusColors.bg} ${statusColors.bgDark}`}
    >
      {showIcon && <Icon size={sizeConfig.icon} color={iconColor} />}

      {showEventName && (
        <Text
          className={`font-body-medium ${sizeConfig.text} ${statusColors.text} ${statusColors.textDark}`}
          numberOfLines={1}
        >
          {event.name}
        </Text>
      )}

      <Text
        className={`font-body-semibold ${sizeConfig.text} ${statusColors.text} ${statusColors.textDark}`}
      >
        {countdownText}
      </Text>
    </View>
  );
}

export default EventCountdownBadge;
