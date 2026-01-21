import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  Unsubscribe,
  addDoc,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { moneyGiftConverter } from "../datasources/firebase/converters";
import type {
  MoneyGift,
  MoneyGiftStatus,
  CreateMoneyGiftInput,
  MoneyGiftAggregate,
} from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

const moneyGiftsRef = collection(firestore, COLLECTIONS.MONEY_GIFTS).withConverter(
  moneyGiftConverter
);

export const MoneyGiftRepository = {
  // Get all contributions for an item (for non-owners - full details)
  async getContributionsForItem(
    wishlistOwnerId: string,
    itemId: string,
    viewerId: string
  ): Promise<MoneyGift[]> {
    // Security rules will prevent owner from seeing contributor details
    const q = query(
      moneyGiftsRef,
      where("wishlistOwnerId", "==", wishlistOwnerId),
      where("itemId", "==", itemId)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get aggregated amount for an item (what owner sees - anonymous total)
  async getAggregateForItem(
    wishlistOwnerId: string,
    itemId: string
  ): Promise<MoneyGiftAggregate> {
    const q = query(
      moneyGiftsRef,
      where("wishlistOwnerId", "==", wishlistOwnerId),
      where("itemId", "==", itemId),
      where("status", "==", "confirmed")
    );

    const snapshot = await getDocs(q);
    const gifts = snapshot.docs.map((doc) => doc.data());

    if (gifts.length === 0) {
      return {
        itemId,
        totalAmount: 0,
        currency: "USD",
        contributorCount: 0,
      };
    }

    return {
      itemId,
      totalAmount: gifts.reduce((sum, g) => sum + g.amount, 0),
      currency: gifts[0].currency, // Assume same currency
      contributorCount: gifts.length,
    };
  },

  // Get contributions made by a user
  async getContributionsByUser(userId: string): Promise<MoneyGift[]> {
    const q = query(moneyGiftsRef, where("contributorId", "==", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get a specific contribution
  async getContribution(giftId: string): Promise<MoneyGift | null> {
    const docRef = doc(moneyGiftsRef, giftId);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Create a money gift contribution
  async createContribution(input: CreateMoneyGiftInput): Promise<MoneyGift> {
    const now = new Date();

    const newGift: Omit<MoneyGift, "id"> = {
      wishlistOwnerId: input.wishlistOwnerId,
      itemId: input.itemId,
      contributorId: input.contributorId,
      contributorName: input.contributorName,
      amount: input.amount,
      currency: input.currency,
      message: input.message ?? null,
      isAnonymousToOwner: input.isAnonymousToOwner ?? false,
      createdAt: now,
      status: "confirmed",
    };

    const docRef = await addDoc(moneyGiftsRef, newGift as MoneyGift);

    return {
      ...newGift,
      id: docRef.id,
    };
  },

  // Update contribution status
  async updateStatus(giftId: string, status: MoneyGiftStatus): Promise<void> {
    const docRef = doc(moneyGiftsRef, giftId);
    await updateDoc(docRef, { status });
  },

  // Update contribution amount
  async updateAmount(giftId: string, amount: number): Promise<void> {
    const docRef = doc(moneyGiftsRef, giftId);
    await updateDoc(docRef, { amount });
  },

  // Delete a contribution
  async deleteContribution(giftId: string): Promise<void> {
    const docRef = doc(moneyGiftsRef, giftId);
    await deleteDoc(docRef);
  },

  // Subscribe to contributions for an item (for non-owners)
  subscribeToContributionsForItem(
    wishlistOwnerId: string,
    itemId: string,
    callback: (contributions: MoneyGift[]) => void
  ): Unsubscribe {
    const q = query(
      moneyGiftsRef,
      where("wishlistOwnerId", "==", wishlistOwnerId),
      where("itemId", "==", itemId)
    );

    return onSnapshot(q, (snapshot) => {
      const contributions = snapshot.docs.map((doc) => doc.data());
      callback(contributions);
    });
  },

  // Subscribe to user's contributions
  subscribeToUserContributions(
    userId: string,
    callback: (contributions: MoneyGift[]) => void
  ): Unsubscribe {
    const q = query(moneyGiftsRef, where("contributorId", "==", userId));

    return onSnapshot(q, (snapshot) => {
      const contributions = snapshot.docs.map((doc) => doc.data());
      callback(contributions);
    });
  },

  // Calculate total contributed to an item
  async getTotalContributed(
    wishlistOwnerId: string,
    itemId: string
  ): Promise<number> {
    const aggregate = await this.getAggregateForItem(wishlistOwnerId, itemId);
    return aggregate.totalAmount;
  },

  // Calculate remaining amount for a money gift goal
  async getRemainingAmount(
    wishlistOwnerId: string,
    itemId: string,
    targetAmount: number
  ): Promise<number> {
    const total = await this.getTotalContributed(wishlistOwnerId, itemId);
    return Math.max(0, targetAmount - total);
  },

  // Get progress percentage for a money gift
  async getProgressPercentage(
    wishlistOwnerId: string,
    itemId: string,
    targetAmount: number
  ): Promise<number> {
    if (targetAmount <= 0) return 100;
    const total = await this.getTotalContributed(wishlistOwnerId, itemId);
    return Math.min(100, Math.round((total / targetAmount) * 100));
  },
};
