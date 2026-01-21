import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  Unsubscribe,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { giftExchangeConverter } from "../datasources/firebase/converters";
import type {
  GiftExchange,
  CreateGiftExchangeInput,
  JoinGiftExchangeInput,
  GiftExchangeParticipant,
  GiftExchangeStatus,
} from "@/src/domain/entities";
import { generateAssignments } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

// Gift exchanges are stored as subcollection under groups
// Path: groups/{groupId}/exchanges/{exchangeId}

// Helper to get exchanges collection for a group
const getExchangesRef = (groupId: string) =>
  collection(
    firestore,
    COLLECTIONS.GROUPS,
    groupId,
    COLLECTIONS.EXCHANGES
  ).withConverter(giftExchangeConverter);

export const GiftExchangeRepository = {
  // Get all exchanges for a group
  async getExchanges(groupId: string): Promise<GiftExchange[]> {
    const exchangesRef = getExchangesRef(groupId);
    const q = query(exchangesRef, orderBy("eventDate", "asc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get a single exchange by ID
  async getExchange(groupId: string, exchangeId: string): Promise<GiftExchange | null> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    const snapshot = await getDoc(exchangeRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Create a new exchange
  async createExchange(
    creatorId: string,
    creatorInfo: Omit<JoinGiftExchangeInput, "userId">,
    input: CreateGiftExchangeInput
  ): Promise<GiftExchange> {
    const exchangesRef = getExchangesRef(input.groupId);
    const now = new Date();

    // Creator automatically joins as first participant
    const creatorParticipant: GiftExchangeParticipant = {
      userId: creatorId,
      displayName: creatorInfo.displayName,
      photoURL: creatorInfo.photoURL,
      joinedAt: now,
      wishlistId: creatorInfo.wishlistId ?? null,
    };

    const newExchange: Omit<GiftExchange, "id"> = {
      groupId: input.groupId,
      name: input.name,
      description: input.description ?? null,
      eventDate: input.eventDate,
      budget: input.budget ?? null,
      status: "draft",
      participants: { [creatorId]: creatorParticipant },
      assignments: {},
      signupDeadline: input.signupDeadline ?? null,
      createdBy: creatorId,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(exchangesRef, newExchange as GiftExchange);

    return {
      ...newExchange,
      id: docRef.id,
    };
  },

  // Update exchange details
  async updateExchange(
    groupId: string,
    exchangeId: string,
    updates: Partial<Pick<GiftExchange, "name" | "description" | "eventDate" | "budget" | "signupDeadline">>
  ): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    const updateData: Record<string, unknown> = {
      ...updates,
      updatedAt: serverTimestamp(),
    };

    // Convert Date objects to Timestamps
    if (updates.eventDate) {
      updateData.eventDate = Timestamp.fromDate(updates.eventDate);
    }
    if (updates.signupDeadline) {
      updateData.signupDeadline = Timestamp.fromDate(updates.signupDeadline);
    }

    await updateDoc(exchangeRef, updateData);
  },

  // Update exchange status
  async updateStatus(
    groupId: string,
    exchangeId: string,
    status: GiftExchangeStatus
  ): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    await updateDoc(exchangeRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  },

  // Open signup for an exchange
  async openSignup(groupId: string, exchangeId: string): Promise<void> {
    await this.updateStatus(groupId, exchangeId, "signup");
  },

  // Join an exchange
  async joinExchange(
    groupId: string,
    exchangeId: string,
    input: JoinGiftExchangeInput
  ): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    const now = new Date();

    const participant: GiftExchangeParticipant = {
      userId: input.userId,
      displayName: input.displayName,
      photoURL: input.photoURL,
      joinedAt: now,
      wishlistId: input.wishlistId ?? null,
    };

    // Use dot notation to update specific participant
    await updateDoc(exchangeRef, {
      [`participants.${input.userId}`]: {
        userId: participant.userId,
        displayName: participant.displayName,
        photoURL: participant.photoURL,
        joinedAt: Timestamp.fromDate(participant.joinedAt),
        wishlistId: participant.wishlistId,
      },
      updatedAt: serverTimestamp(),
    });
  },

  // Leave an exchange
  async leaveExchange(
    groupId: string,
    exchangeId: string,
    userId: string
  ): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    const exchange = await this.getExchange(groupId, exchangeId);

    if (!exchange) {
      throw new Error("Exchange not found");
    }

    // Remove participant
    const { [userId]: _, ...remainingParticipants } = exchange.participants;

    await updateDoc(exchangeRef, {
      participants: remainingParticipants,
      updatedAt: serverTimestamp(),
    });
  },

  // Link a wishlist to participant's entry
  async linkWishlist(
    groupId: string,
    exchangeId: string,
    userId: string,
    wishlistId: string | null
  ): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);

    await updateDoc(exchangeRef, {
      [`participants.${userId}.wishlistId`]: wishlistId,
      updatedAt: serverTimestamp(),
    });
  },

  // Generate assignments for an exchange
  async generateAssignments(groupId: string, exchangeId: string): Promise<Record<string, string>> {
    const exchange = await this.getExchange(groupId, exchangeId);

    if (!exchange) {
      throw new Error("Exchange not found");
    }

    const participantIds = Object.keys(exchange.participants);

    if (participantIds.length < 2) {
      throw new Error("Need at least 2 participants to generate assignments");
    }

    const assignments = generateAssignments(participantIds);

    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    await updateDoc(exchangeRef, {
      assignments,
      status: "assigned",
      updatedAt: serverTimestamp(),
    });

    return assignments;
  },

  // Reveal assignments to participants
  async revealAssignments(groupId: string, exchangeId: string): Promise<void> {
    await this.updateStatus(groupId, exchangeId, "revealed");
  },

  // Complete an exchange
  async completeExchange(groupId: string, exchangeId: string): Promise<void> {
    await this.updateStatus(groupId, exchangeId, "completed");
  },

  // Delete an exchange
  async deleteExchange(groupId: string, exchangeId: string): Promise<void> {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);
    await deleteDoc(exchangeRef);
  },

  // Subscribe to all exchanges in a group (real-time)
  subscribeToExchanges(
    groupId: string,
    callback: (exchanges: GiftExchange[]) => void
  ): Unsubscribe {
    const exchangesRef = getExchangesRef(groupId);
    const q = query(exchangesRef, orderBy("eventDate", "asc"));

    return onSnapshot(q, (snapshot) => {
      const exchanges = snapshot.docs.map((doc) => doc.data());
      callback(exchanges);
    });
  },

  // Subscribe to a single exchange (real-time)
  subscribeToExchange(
    groupId: string,
    exchangeId: string,
    callback: (exchange: GiftExchange | null) => void
  ): Unsubscribe {
    const exchangeRef = doc(getExchangesRef(groupId), exchangeId);

    return onSnapshot(exchangeRef, (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    });
  },
};

export default GiftExchangeRepository;
