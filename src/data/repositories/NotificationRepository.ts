import {
  collection,
  doc,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
  Unsubscribe,
  getCountFromServer,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { notificationConverter } from "../datasources/firebase/converters";
import type { Notification, CreateNotificationInput } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

// Notifications are stored as subcollection under the user
// Path: users/{userId}/notifications/{notificationId}

// Helper to get notifications collection for a user
const getNotificationsRef = (userId: string) =>
  collection(
    firestore,
    COLLECTIONS.USERS,
    userId,
    COLLECTIONS.NOTIFICATIONS
  ).withConverter(notificationConverter);

export const NotificationRepository = {
  // Get notifications for a user (with optional limit)
  async getNotifications(userId: string, maxResults?: number): Promise<Notification[]> {
    const notificationsRef = getNotificationsRef(userId);
    let q = query(notificationsRef, orderBy("createdAt", "desc"));

    if (maxResults) {
      q = query(q, limit(maxResults));
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get unread notification count
  async getUnreadCount(userId: string): Promise<number> {
    const notificationsRef = getNotificationsRef(userId);
    const q = query(notificationsRef, where("read", "==", false));

    try {
      const countSnapshot = await getCountFromServer(q);
      return countSnapshot.data().count;
    } catch {
      // Fallback: count manually
      const snapshot = await getDocs(q);
      return snapshot.size;
    }
  },

  // Create a new notification
  async createNotification(userId: string, input: CreateNotificationInput): Promise<Notification> {
    const notificationsRef = getNotificationsRef(userId);
    const now = new Date();

    const newNotification: Omit<Notification, "id"> = {
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data ?? {},
      read: false,
      createdAt: now,
    };

    const docRef = await addDoc(notificationsRef, newNotification as Notification);

    return {
      ...newNotification,
      id: docRef.id,
    };
  },

  // Mark a single notification as read
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const notificationRef = doc(getNotificationsRef(userId), notificationId);
    await updateDoc(notificationRef, { read: true });
  },

  // Mark all notifications as read
  async markAllAsRead(userId: string): Promise<void> {
    const notificationsRef = getNotificationsRef(userId);
    const q = query(notificationsRef, where("read", "==", false));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return;

    const batch = writeBatch(firestore);
    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, { read: true });
    });

    await batch.commit();
  },

  // Delete a notification
  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    const notificationRef = doc(getNotificationsRef(userId), notificationId);
    await deleteDoc(notificationRef);
  },

  // Delete all notifications for a user
  async deleteAllNotifications(userId: string): Promise<void> {
    const notificationsRef = getNotificationsRef(userId);
    const snapshot = await getDocs(notificationsRef);

    if (snapshot.empty) return;

    const batch = writeBatch(firestore);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
  },

  // Get a single notification by ID
  async getNotification(userId: string, notificationId: string): Promise<Notification | null> {
    const notificationRef = doc(getNotificationsRef(userId), notificationId);
    const snapshot = await getDoc(notificationRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Subscribe to notifications (real-time)
  subscribeToNotifications(
    userId: string,
    callback: (notifications: Notification[]) => void,
    maxResults?: number
  ): Unsubscribe {
    const notificationsRef = getNotificationsRef(userId);
    let q = query(notificationsRef, orderBy("createdAt", "desc"));

    if (maxResults) {
      q = query(q, limit(maxResults));
    }

    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map((doc) => doc.data());
      callback(notifications);
    });
  },

  // Subscribe to unread count (real-time)
  subscribeToUnreadCount(
    userId: string,
    callback: (count: number) => void
  ): Unsubscribe {
    const notificationsRef = getNotificationsRef(userId);
    const q = query(notificationsRef, where("read", "==", false));

    return onSnapshot(q, (snapshot) => {
      callback(snapshot.size);
    });
  },
};

export default NotificationRepository;
