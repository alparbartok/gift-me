import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { STORAGE_KEYS } from "@/config/constants";
import type {
  Wishlist,
  WishlistItem,
  CreateWishlistItemInput,
} from "@/src/domain/entities";

interface StoredWishlistItem extends Omit<WishlistItem, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

const getStorageKey = (guestId: string): string =>
  `${STORAGE_KEYS.GUEST_WISHLIST}_${guestId}`;

const serializeItem = (item: WishlistItem): StoredWishlistItem => ({
  ...item,
  createdAt: item.createdAt.toISOString(),
  updatedAt: item.updatedAt.toISOString(),
});

const deserializeItem = (item: StoredWishlistItem): WishlistItem => ({
  ...item,
  createdAt: new Date(item.createdAt),
  updatedAt: new Date(item.updatedAt),
});

export const LocalWishlistStorage = {
  // Get a virtual wishlist for guest mode
  async getWishlist(guestId: string): Promise<Wishlist> {
    // Return a virtual wishlist that uses guestId as its ID
    return {
      id: guestId,
      userId: guestId,
      name: "My Wishlist",
      description: null,
      isDefault: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async getItems(guestId: string): Promise<WishlistItem[]> {
    const key = getStorageKey(guestId);
    const data = await AsyncStorage.getItem(key);
    if (!data) return [];

    const stored: StoredWishlistItem[] = JSON.parse(data);
    return stored.map((item) => {
      const deserialized = deserializeItem(item);
      // Ensure wishlistId is set (for backwards compatibility)
      if (!deserialized.wishlistId) {
        deserialized.wishlistId = guestId;
      }
      return deserialized;
    });
  },

  async saveItem(
    guestId: string,
    input: CreateWishlistItemInput
  ): Promise<WishlistItem> {
    const items = await this.getItems(guestId);
    const now = new Date();

    const newItem: WishlistItem = {
      id: Crypto.randomUUID(),
      wishlistId: guestId, // Use guestId as wishlistId
      title: input.title,
      description: input.description ?? null,
      shortNote: input.shortNote ?? null,
      imageUrls: input.imageUrls ?? [],
      externalLinks: input.externalLinks ?? [],
      priceHint: input.priceHint ?? null,
      priority: input.priority ?? 1,
      category: input.category ?? null,
      isMoneyGift: input.isMoneyGift ?? false,
      targetAmount: input.targetAmount ?? null,
      status: "active",
      createdAt: now,
      updatedAt: now,
    };

    items.push(newItem);
    await this.persistItems(guestId, items);
    return newItem;
  },

  async updateItem(
    guestId: string,
    itemId: string,
    updates: Partial<CreateWishlistItemInput>
  ): Promise<WishlistItem | null> {
    const items = await this.getItems(guestId);
    const index = items.findIndex((item) => item.id === itemId);

    if (index === -1) return null;

    const updatedItem: WishlistItem = {
      ...items[index],
      ...updates,
      updatedAt: new Date(),
    };

    items[index] = updatedItem;
    await this.persistItems(guestId, items);
    return updatedItem;
  },

  async deleteItem(guestId: string, itemId: string): Promise<boolean> {
    const items = await this.getItems(guestId);
    const filteredItems = items.filter((item) => item.id !== itemId);

    if (filteredItems.length === items.length) return false;

    await this.persistItems(guestId, filteredItems);
    return true;
  },

  async getItem(guestId: string, itemId: string): Promise<WishlistItem | null> {
    const items = await this.getItems(guestId);
    return items.find((item) => item.id === itemId) ?? null;
  },

  async clearAll(guestId: string): Promise<void> {
    const key = getStorageKey(guestId);
    await AsyncStorage.removeItem(key);
  },

  async getItemCount(guestId: string): Promise<number> {
    const items = await this.getItems(guestId);
    return items.length;
  },

  async persistItems(guestId: string, items: WishlistItem[]): Promise<void> {
    const key = getStorageKey(guestId);
    const serialized = items.map(serializeItem);
    await AsyncStorage.setItem(key, JSON.stringify(serialized));
  },
};

export default LocalWishlistStorage;
