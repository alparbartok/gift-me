import { View, Text, ScrollView, RefreshControl, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  UserPlus,
  Users,
  Gift,
  Wallet,
  Cake,
  Calendar,
  CalendarPlus,
  Clock,
  type LucideIcon,
} from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";

import { useAuthStore } from "@/stores/authStore";
import {
  useNotificationsRealtime,
  useMarkAsRead,
  useMarkAllAsRead,
  useDeleteNotification,
} from "@/src/presentation/hooks/useNotifications";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { colors } from "@/config/theme";
import type { Notification, NotificationType } from "@/src/domain/entities";
import { NOTIFICATION_CONFIG } from "@/src/domain/entities";

// Map notification types to Lucide icons
const NOTIFICATION_ICONS: Record<NotificationType, LucideIcon> = {
  connection_request: UserPlus,
  connection_accepted: Users,
  item_reserved: Gift,
  money_contributed: Wallet,
  birthday_reminder: Cake,
  event_reminder: Calendar,
  exchange_signup_open: CalendarPlus,
  exchange_assigned: Gift,
  exchange_reminder: Clock,
};

interface NotificationCardProps {
  notification: Notification;
  onPress: () => void;
  onDelete: () => void;
}

function NotificationCard({ notification, onPress, onDelete }: NotificationCardProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact } = useHaptics();

  const timeAgo = formatDistanceToNow(notification.createdAt, { addSuffix: true });
  const config = NOTIFICATION_CONFIG[notification.type];
  const Icon = NOTIFICATION_ICONS[notification.type];

  const handlePress = () => {
    impact("light");
    onPress();
  };

  const handleLongPress = () => {
    impact("medium");
    Alert.alert("Delete Notification", "Are you sure you want to delete this notification?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: onDelete,
      },
    ]);
  };

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      className={`mb-3 rounded-2xl p-4 ${
        notification.read
          ? "bg-cream dark:bg-neutral-800"
          : "bg-plum-50 dark:bg-plum-900/20"
      }`}
    >
      <View className="flex-row items-start">
        {/* Icon */}
        <View
          className="h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundColor: `${config.color}20` }}
        >
          <Icon size={24} color={config.color} />
        </View>

        {/* Content */}
        <View className="ml-3 flex-1">
          <View className="flex-row items-center justify-between">
            <Text
              className={`font-display-semibold text-base ${
                notification.read
                  ? "text-neutral-700 dark:text-neutral-300"
                  : "text-neutral-800 dark:text-neutral-100"
              }`}
              numberOfLines={1}
            >
              {notification.title}
            </Text>
            {!notification.read && (
              <View className="ml-2 h-2.5 w-2.5 rounded-full bg-plum-500" />
            )}
          </View>
          <Text
            className="mt-0.5 font-body text-sm text-neutral-600 dark:text-neutral-400"
            numberOfLines={2}
          >
            {notification.body}
          </Text>
          <Text className="mt-1.5 font-body text-xs text-neutral-500 dark:text-neutral-500">
            {timeAgo}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function EmptyState() {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
        <BellOff size={40} color={colors.neutral[400]} />
      </View>
      <Text className="mb-2 text-center font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
        No Notifications
      </Text>
      <Text className="text-center font-body text-base text-neutral-500 dark:text-neutral-400">
        You're all caught up! New notifications will appear here.
      </Text>
    </View>
  );
}

export default function NotificationsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();
  const { notification: hapticNotification, impact } = useHaptics();

  const userId = firebaseUser?.uid || "";

  const { data: notifications, isLoading } = useNotificationsRealtime(userId);
  const markAsReadMutation = useMarkAsRead();
  const markAllAsReadMutation = useMarkAllAsRead();
  const deleteNotificationMutation = useDeleteNotification();

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(main)/(profile)");
    }
  };

  const handleNotificationPress = async (notification: Notification) => {
    // Mark as read if not already
    if (!notification.read) {
      try {
        await markAsReadMutation.mutateAsync({
          userId,
          notificationId: notification.id,
        });
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }

    // Navigate based on deep link
    if (notification.data.deepLink) {
      router.push(notification.data.deepLink as any);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await deleteNotificationMutation.mutateAsync({
        userId,
        notificationId,
      });
      hapticNotification("success");
    } catch (error) {
      console.error("Error deleting notification:", error);
      hapticNotification("error");
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    impact("medium");
    try {
      await markAllAsReadMutation.mutateAsync(userId);
      hapticNotification("success");
    } catch (error) {
      console.error("Error marking all as read:", error);
      hapticNotification("error");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center border-b border-neutral-100 px-4 py-4 dark:border-neutral-800">
        <Pressable
          onPress={handleGoBack}
          className="mr-4 h-10 w-10 items-center justify-center rounded-full bg-cream dark:bg-neutral-800"
        >
          <ArrowLeft size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
            Notifications
          </Text>
          {unreadCount > 0 && (
            <Text className="font-body text-xs text-plum-500">
              {unreadCount} unread
            </Text>
          )}
        </View>
        {unreadCount > 0 && (
          <Pressable
            onPress={handleMarkAllAsRead}
            disabled={markAllAsReadMutation.isPending}
            className="h-10 w-10 items-center justify-center rounded-full bg-cream dark:bg-neutral-800"
          >
            <CheckCheck
              size={20}
              color={isDark ? colors.neutral[400] : colors.neutral[600]}
            />
          </Pressable>
        )}
      </View>

      {/* Content */}
      {notifications && notifications.length > 0 ? (
        <ScrollView
          className="flex-1 px-4 pt-4"
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              tintColor={colors.plum[500]}
            />
          }
        >
          {notifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onPress={() => handleNotificationPress(notification)}
              onDelete={() => handleDeleteNotification(notification.id)}
            />
          ))}
          <View className="h-8" />
        </ScrollView>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <Text className="font-body text-base text-neutral-500 dark:text-neutral-400">
            Loading...
          </Text>
        </View>
      ) : (
        <EmptyState />
      )}
    </SafeAreaView>
  );
}
