import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { NotificationRepository } from "@/src/data/repositories/NotificationRepository";
import { QUERY_KEYS } from "@/config/constants";
import type { Notification, CreateNotificationInput } from "@/src/domain/entities";

// Query for notifications (with optional limit)
export function useNotifications(userId: string | undefined, maxResults?: number) {
  return useQuery({
    queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX, userId, maxResults],
    queryFn: () => NotificationRepository.getNotifications(userId!, maxResults),
    enabled: !!userId,
  });
}

// Query for unread notification count
export function useUnreadCount(userId: string | undefined) {
  return useQuery({
    queryKey: [QUERY_KEYS.UNREAD_COUNT, userId],
    queryFn: () => NotificationRepository.getUnreadCount(userId!),
    enabled: !!userId,
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

// Real-time subscription to notifications
export function useNotificationsRealtime(userId: string | undefined, maxResults?: number) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = NotificationRepository.subscribeToNotifications(
      userId,
      (receivedNotifications) => {
        setNotifications(receivedNotifications);
        setIsLoading(false);
      },
      maxResults
    );

    return () => unsubscribe();
  }, [userId, maxResults]);

  return { data: notifications, isLoading, error };
}

// Real-time subscription to unread count
export function useUnreadCountRealtime(userId: string | undefined) {
  const [count, setCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setCount(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = NotificationRepository.subscribeToUnreadCount(
      userId,
      (unreadCount) => {
        setCount(unreadCount);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return { count, isLoading };
}

// Mutation to create a notification
export function useCreateNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, input }: { userId: string; input: CreateNotificationInput }) =>
      NotificationRepository.createNotification(userId, input),
    onSuccess: (notification) => {
      // Invalidate notifications query
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX],
      });
      // Invalidate unread count
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.UNREAD_COUNT],
      });
    },
  });
}

// Mutation to mark a notification as read
export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, notificationId }: { userId: string; notificationId: string }) =>
      NotificationRepository.markAsRead(userId, notificationId),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX, userId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.UNREAD_COUNT, userId],
      });
    },
  });
}

// Mutation to mark all notifications as read
export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => NotificationRepository.markAllAsRead(userId),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX, userId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.UNREAD_COUNT, userId],
      });
    },
  });
}

// Mutation to delete a notification
export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, notificationId }: { userId: string; notificationId: string }) =>
      NotificationRepository.deleteNotification(userId, notificationId),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX, userId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.UNREAD_COUNT, userId],
      });
    },
  });
}

// Mutation to delete all notifications
export function useDeleteAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => NotificationRepository.deleteAllNotifications(userId),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.NOTIFICATIONS_INBOX, userId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.UNREAD_COUNT, userId],
      });
    },
  });
}
