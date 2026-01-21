import {
  QueryDocumentSnapshot,
  SnapshotOptions,
  FirestoreDataConverter,
  Timestamp,
  serverTimestamp,
  DocumentData,
} from "firebase/firestore";
import type {
  User,
  Wishlist,
  WishlistItem,
  Reservation,
  Connection,
  Group,
  MoneyGift,
  ThankYouNote,
  ThankYouReaction,
  WishlistEvent,
  WishlistEventDTO,
  Notification,
  GiftExchange,
  GiftExchangeParticipant,
} from "@/src/domain/entities";

// Helper to convert Firestore Timestamp to Date
const timestampToDate = (timestamp: Timestamp | null | undefined): Date | null => {
  return timestamp?.toDate() ?? null;
};

// User Converter
export const userConverter: FirestoreDataConverter<User> = {
  toFirestore(user: User): DocumentData {
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      birthday: user.birthday ? Timestamp.fromDate(user.birthday) : null,
      shareCode: user.shareCode,
      expoTokens: user.expoTokens,
      onboardingCompleted: user.onboardingCompleted,
      settings: user.settings,
      createdAt: user.createdAt ? Timestamp.fromDate(user.createdAt) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): User {
    const data = snapshot.data(options);
    return {
      uid: data.uid,
      email: data.email,
      displayName: data.displayName,
      photoURL: data.photoURL,
      birthday: timestampToDate(data.birthday),
      shareCode: data.shareCode,
      expoTokens: data.expoTokens ?? [],
      onboardingCompleted: data.onboardingCompleted ?? false,
      settings: data.settings ?? {
        birthdayRemindersEnabled: true,
        reminderDaysBefore: 7,
        privacyLevel: "connections_only",
      },
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};

// Wishlist Converter
export const wishlistConverter: FirestoreDataConverter<Wishlist> = {
  toFirestore(wishlist: Wishlist): DocumentData {
    return {
      userId: wishlist.userId,
      name: wishlist.name,
      description: wishlist.description,
      isDefault: wishlist.isDefault,
      surpriseMode: wishlist.surpriseMode,
      event: wishlist.event
        ? {
            name: wishlist.event.name,
            type: wishlist.event.type,
            date: Timestamp.fromDate(wishlist.event.date),
            recurring: wishlist.event.recurring,
            endDate: wishlist.event.endDate
              ? Timestamp.fromDate(wishlist.event.endDate)
              : null,
          }
        : null,
      createdAt: wishlist.createdAt ? Timestamp.fromDate(wishlist.createdAt) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): Wishlist {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      userId: data.userId,
      name: data.name,
      description: data.description ?? null,
      isDefault: data.isDefault ?? false,
      surpriseMode: data.surpriseMode ?? true, // Default to true for existing wishlists
      event: data.event
        ? {
            name: data.event.name,
            type: data.event.type,
            date: data.event.date?.toDate() ?? new Date(),
            recurring: data.event.recurring ?? false,
            endDate: timestampToDate(data.event.endDate),
          }
        : null,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};

// WishlistItem Converter
export const wishlistItemConverter: FirestoreDataConverter<WishlistItem> = {
  toFirestore(item: WishlistItem): DocumentData {
    return {
      wishlistId: item.wishlistId,
      title: item.title,
      description: item.description,
      shortNote: item.shortNote,
      imageUrls: item.imageUrls,
      externalLinks: item.externalLinks,
      priceHint: item.priceHint,
      priority: item.priority,
      category: item.category,
      isMoneyGift: item.isMoneyGift,
      targetAmount: item.targetAmount,
      status: item.status,
      createdAt: item.createdAt ? Timestamp.fromDate(item.createdAt) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): WishlistItem {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      wishlistId: data.wishlistId,
      title: data.title,
      description: data.description,
      shortNote: data.shortNote,
      imageUrls: data.imageUrls ?? [],
      externalLinks: data.externalLinks ?? [],
      priceHint: data.priceHint,
      priority: data.priority ?? 1,
      category: data.category,
      isMoneyGift: data.isMoneyGift ?? false,
      targetAmount: data.targetAmount,
      status: data.status ?? "active",
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};

// Reservation Converter
export const reservationConverter: FirestoreDataConverter<Reservation> = {
  toFirestore(reservation: Reservation): DocumentData {
    return {
      wishlistOwnerId: reservation.wishlistOwnerId,
      itemId: reservation.itemId,
      reservedBy: reservation.reservedBy,
      reservedByName: reservation.reservedByName,
      reservedByPhotoURL: reservation.reservedByPhotoURL,
      reservedAt: reservation.reservedAt
        ? Timestamp.fromDate(reservation.reservedAt)
        : serverTimestamp(),
      status: reservation.status,
      notes: reservation.notes,
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): Reservation {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      wishlistOwnerId: data.wishlistOwnerId,
      itemId: data.itemId,
      reservedBy: data.reservedBy,
      reservedByName: data.reservedByName,
      reservedByPhotoURL: data.reservedByPhotoURL,
      reservedAt: data.reservedAt?.toDate() ?? new Date(),
      status: data.status,
      notes: data.notes,
    };
  },
};

// Connection Converter
export const connectionConverter: FirestoreDataConverter<Connection> = {
  toFirestore(connection: Connection): DocumentData {
    const usersData: Record<string, { displayName: string; photoURL: string | null; birthday: Timestamp | null }> = {};
    for (const [userId, info] of Object.entries(connection.users)) {
      usersData[userId] = {
        displayName: info.displayName,
        photoURL: info.photoURL,
        birthday: info.birthday ? Timestamp.fromDate(info.birthday) : null,
      };
    }

    return {
      userIds: connection.userIds,
      users: usersData,
      status: connection.status,
      initiatedBy: connection.initiatedBy,
      createdAt: connection.createdAt
        ? Timestamp.fromDate(connection.createdAt)
        : serverTimestamp(),
      acceptedAt: connection.acceptedAt
        ? Timestamp.fromDate(connection.acceptedAt)
        : null,
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): Connection {
    const data = snapshot.data(options);
    const users: Connection["users"] = {};

    for (const [userId, info] of Object.entries(data.users || {})) {
      const userInfo = info as { displayName: string; photoURL: string | null; birthday: Timestamp | null };
      users[userId] = {
        displayName: userInfo.displayName,
        photoURL: userInfo.photoURL,
        birthday: timestampToDate(userInfo.birthday),
      };
    }

    return {
      id: snapshot.id,
      userIds: data.userIds,
      users,
      status: data.status,
      initiatedBy: data.initiatedBy,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      acceptedAt: timestampToDate(data.acceptedAt),
    };
  },
};

// Group Converter
export const groupConverter: FirestoreDataConverter<Group> = {
  toFirestore(group: Group): DocumentData {
    const membersData: Record<string, { displayName: string; photoURL: string | null; birthday: Timestamp | null; role: string }> = {};
    for (const [userId, info] of Object.entries(group.members)) {
      membersData[userId] = {
        displayName: info.displayName,
        photoURL: info.photoURL,
        birthday: info.birthday ? Timestamp.fromDate(info.birthday) : null,
        role: info.role,
      };
    }

    return {
      name: group.name,
      description: group.description,
      iconName: group.iconName,
      color: group.color,
      createdBy: group.createdBy,
      memberIds: group.memberIds,
      members: membersData,
      createdAt: group.createdAt
        ? Timestamp.fromDate(group.createdAt)
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): Group {
    const data = snapshot.data(options);
    const members: Group["members"] = {};

    for (const [userId, info] of Object.entries(data.members || {})) {
      const memberInfo = info as { displayName: string; photoURL: string | null; birthday: Timestamp | null; role: string };
      members[userId] = {
        displayName: memberInfo.displayName,
        photoURL: memberInfo.photoURL,
        birthday: timestampToDate(memberInfo.birthday),
        role: memberInfo.role as "owner" | "admin" | "member",
      };
    }

    return {
      id: snapshot.id,
      name: data.name,
      description: data.description,
      iconName: data.iconName,
      color: data.color,
      createdBy: data.createdBy,
      memberIds: data.memberIds ?? [],
      members,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};

// MoneyGift Converter
export const moneyGiftConverter: FirestoreDataConverter<MoneyGift> = {
  toFirestore(gift: MoneyGift): DocumentData {
    return {
      wishlistOwnerId: gift.wishlistOwnerId,
      itemId: gift.itemId,
      contributorId: gift.contributorId,
      contributorName: gift.contributorName,
      amount: gift.amount,
      currency: gift.currency,
      message: gift.message,
      isAnonymousToOwner: gift.isAnonymousToOwner,
      createdAt: gift.createdAt
        ? Timestamp.fromDate(gift.createdAt)
        : serverTimestamp(),
      status: gift.status,
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): MoneyGift {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      wishlistOwnerId: data.wishlistOwnerId,
      itemId: data.itemId,
      contributorId: data.contributorId,
      contributorName: data.contributorName,
      amount: data.amount,
      currency: data.currency,
      message: data.message,
      isAnonymousToOwner: data.isAnonymousToOwner ?? false,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      status: data.status,
    };
  },
};

// ShareCode converter (simple key-value mapping)
export interface ShareCode {
  code: string;
  userId: string;
}

export const shareCodeConverter: FirestoreDataConverter<ShareCode> = {
  toFirestore(shareCode: ShareCode): DocumentData {
    return {
      code: shareCode.code,
      userId: shareCode.userId,
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): ShareCode {
    const data = snapshot.data(options);
    return {
      code: data.code,
      userId: data.userId,
    };
  },
};

// ThankYouNote Converter
export const thankYouNoteConverter: FirestoreDataConverter<ThankYouNote> = {
  toFirestore(note: ThankYouNote): DocumentData {
    return {
      itemId: note.itemId,
      itemTitle: note.itemTitle,
      fromUserId: note.fromUserId,
      fromUserName: note.fromUserName,
      fromUserPhotoURL: note.fromUserPhotoURL,
      toUserId: note.toUserId,
      message: note.message,
      reaction: note.reaction,
      imageUrl: note.imageUrl,
      createdAt: note.createdAt
        ? Timestamp.fromDate(note.createdAt)
        : serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): ThankYouNote {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      itemId: data.itemId,
      itemTitle: data.itemTitle,
      fromUserId: data.fromUserId,
      fromUserName: data.fromUserName,
      fromUserPhotoURL: data.fromUserPhotoURL ?? null,
      toUserId: data.toUserId,
      message: data.message ?? null,
      reaction: (data.reaction as ThankYouReaction) ?? null,
      imageUrl: data.imageUrl ?? null,
      createdAt: data.createdAt?.toDate() ?? new Date(),
    };
  },
};

// Notification Converter
export const notificationConverter: FirestoreDataConverter<Notification> = {
  toFirestore(notification: Notification): DocumentData {
    return {
      type: notification.type,
      title: notification.title,
      body: notification.body,
      data: notification.data,
      read: notification.read,
      createdAt: notification.createdAt
        ? Timestamp.fromDate(notification.createdAt)
        : serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): Notification {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      type: data.type,
      title: data.title,
      body: data.body,
      data: data.data ?? {},
      read: data.read ?? false,
      createdAt: data.createdAt?.toDate() ?? new Date(),
    };
  },
};

// GiftExchange Converter
export const giftExchangeConverter: FirestoreDataConverter<GiftExchange> = {
  toFirestore(exchange: GiftExchange): DocumentData {
    // Convert participants to DTO format
    const participantsDTO: Record<string, unknown> = {};
    for (const [userId, participant] of Object.entries(exchange.participants)) {
      participantsDTO[userId] = {
        userId: participant.userId,
        displayName: participant.displayName,
        photoURL: participant.photoURL,
        joinedAt: Timestamp.fromDate(participant.joinedAt),
        wishlistId: participant.wishlistId,
      };
    }

    return {
      groupId: exchange.groupId,
      name: exchange.name,
      description: exchange.description,
      eventDate: Timestamp.fromDate(exchange.eventDate),
      budget: exchange.budget,
      status: exchange.status,
      participants: participantsDTO,
      assignments: exchange.assignments,
      signupDeadline: exchange.signupDeadline
        ? Timestamp.fromDate(exchange.signupDeadline)
        : null,
      createdBy: exchange.createdBy,
      createdAt: exchange.createdAt
        ? Timestamp.fromDate(exchange.createdAt)
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot,
    options?: SnapshotOptions
  ): GiftExchange {
    const data = snapshot.data(options);

    // Convert participants from DTO format
    const participants: Record<string, GiftExchangeParticipant> = {};
    for (const [userId, participantData] of Object.entries(data.participants || {})) {
      const p = participantData as {
        userId: string;
        displayName: string;
        photoURL: string | null;
        joinedAt: Timestamp;
        wishlistId: string | null;
      };
      participants[userId] = {
        userId: p.userId,
        displayName: p.displayName,
        photoURL: p.photoURL,
        joinedAt: p.joinedAt?.toDate() ?? new Date(),
        wishlistId: p.wishlistId,
      };
    }

    return {
      id: snapshot.id,
      groupId: data.groupId,
      name: data.name,
      description: data.description ?? null,
      eventDate: data.eventDate?.toDate() ?? new Date(),
      budget: data.budget ?? null,
      status: data.status ?? "draft",
      participants,
      assignments: data.assignments ?? {},
      signupDeadline: timestampToDate(data.signupDeadline),
      createdBy: data.createdBy,
      createdAt: data.createdAt?.toDate() ?? new Date(),
      updatedAt: data.updatedAt?.toDate() ?? new Date(),
    };
  },
};
