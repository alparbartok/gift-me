import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  getDocs,
  onSnapshot,
  Unsubscribe,
  addDoc,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { wishlistConverter, wishlistItemConverter } from "../datasources/firebase/converters";
import type {
  Wishlist,
  CreateWishlistInput,
  WishlistItem,
  CreateWishlistItemInput,
  ItemStatus,
} from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

// Helper to get wishlists collection
const getWishlistsRef = () =>
  collection(firestore, COLLECTIONS.WISHLISTS).withConverter(wishlistConverter);

// Helper to get items collection for a wishlist
const getWishlistItemsRef = (wishlistId: string) =>
  collection(
    firestore,
    COLLECTIONS.WISHLISTS,
    wishlistId,
    COLLECTIONS.WISHLIST_ITEMS
  ).withConverter(wishlistItemConverter);

export const WishlistRepository = {
  // ========== WISHLIST OPERATIONS ==========

  // Create a new wishlist
  async createWishlist(input: CreateWishlistInput): Promise<Wishlist> {
    const wishlistsRef = getWishlistsRef();
    const now = new Date();

    const newWishlist: Omit<Wishlist, "id"> = {
      userId: input.userId,
      name: input.name,
      description: input.description ?? null,
      isDefault: input.isDefault ?? false,
      surpriseMode: input.surpriseMode ?? true, // Default to true
      event: input.event ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(wishlistsRef, newWishlist as Wishlist);

    return {
      ...newWishlist,
      id: docRef.id,
    };
  },

  // Get all wishlists for a user
  async getWishlists(userId: string): Promise<Wishlist[]> {
    const wishlistsRef = getWishlistsRef();
    const q = query(
      wishlistsRef,
      where("userId", "==", userId),
      orderBy("createdAt", "asc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get default wishlist for a user
  async getDefaultWishlist(userId: string): Promise<Wishlist | null> {
    const wishlistsRef = getWishlistsRef();
    const q = query(
      wishlistsRef,
      where("userId", "==", userId),
      where("isDefault", "==", true),
      limit(1)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.length > 0 ? snapshot.docs[0].data() : null;
  },

  // Get or create default wishlist for a user
  async getOrCreateDefaultWishlist(userId: string): Promise<Wishlist> {
    // First, try to get existing default wishlist
    const existing = await this.getDefaultWishlist(userId);
    if (existing) {
      return existing;
    }

    // Create a new default wishlist
    return this.createWishlist({
      userId,
      name: "My Wishlist",
      isDefault: true,
    });
  },

  // Get a wishlist by ID
  async getWishlist(wishlistId: string): Promise<Wishlist | null> {
    const docRef = doc(getWishlistsRef(), wishlistId);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Update a wishlist
  async updateWishlist(
    wishlistId: string,
    updates: Partial<Omit<Wishlist, "id" | "userId" | "createdAt">>
  ): Promise<void> {
    const docRef = doc(getWishlistsRef(), wishlistId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = { ...updates, updatedAt: serverTimestamp() };
    await updateDoc(docRef, updateData);
  },

  // Update surprise mode setting
  async updateSurpriseMode(wishlistId: string, surpriseMode: boolean): Promise<void> {
    await this.updateWishlist(wishlistId, { surpriseMode });
  },

  // Update event setting
  async updateEvent(wishlistId: string, event: Wishlist["event"]): Promise<void> {
    await this.updateWishlist(wishlistId, { event });
  },

  // Delete a wishlist and all its items
  async deleteWishlist(wishlistId: string): Promise<void> {
    // First, delete all items in the wishlist
    const itemsRef = getWishlistItemsRef(wishlistId);
    const itemsSnapshot = await getDocs(itemsRef);
    const deletePromises = itemsSnapshot.docs.map((d) => deleteDoc(d.ref));
    await Promise.all(deletePromises);

    // Then delete the wishlist itself
    const docRef = doc(getWishlistsRef(), wishlistId);
    await deleteDoc(docRef);
  },

  // Subscribe to user's wishlists
  subscribeToWishlists(
    userId: string,
    callback: (wishlists: Wishlist[]) => void
  ): Unsubscribe {
    const wishlistsRef = getWishlistsRef();
    const q = query(
      wishlistsRef,
      where("userId", "==", userId),
      orderBy("createdAt", "asc")
    );

    return onSnapshot(q, (snapshot) => {
      const wishlists = snapshot.docs.map((doc) => doc.data());
      callback(wishlists);
    });
  },

  // ========== ITEM OPERATIONS ==========

  // Get all items in a wishlist
  async getItems(wishlistId: string, status?: ItemStatus): Promise<WishlistItem[]> {
    const itemsRef = getWishlistItemsRef(wishlistId);
    let q = query(itemsRef, orderBy("priority", "desc"), orderBy("createdAt", "desc"));

    if (status) {
      q = query(itemsRef, where("status", "==", status), orderBy("priority", "desc"));
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get active items only (most common query)
  async getActiveItems(wishlistId: string): Promise<WishlistItem[]> {
    return this.getItems(wishlistId, "active");
  },

  // Get a single item by ID
  async getItem(wishlistId: string, itemId: string): Promise<WishlistItem | null> {
    const docRef = doc(getWishlistItemsRef(wishlistId), itemId);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Create a new wishlist item
  async createItem(
    wishlistId: string,
    input: CreateWishlistItemInput
  ): Promise<WishlistItem> {
    const itemsRef = getWishlistItemsRef(wishlistId);
    const now = new Date();

    const newItem: Omit<WishlistItem, "id"> = {
      wishlistId,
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

    const docRef = await addDoc(itemsRef, newItem as WishlistItem);

    return {
      ...newItem,
      id: docRef.id,
    };
  },

  // Update a wishlist item
  async updateItem(
    wishlistId: string,
    itemId: string,
    updates: Partial<Omit<WishlistItem, "id" | "wishlistId" | "createdAt">>
  ): Promise<void> {
    const docRef = doc(getWishlistItemsRef(wishlistId), itemId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = { ...updates, updatedAt: serverTimestamp() };
    await updateDoc(docRef, updateData);
  },

  // Delete a wishlist item
  async deleteItem(wishlistId: string, itemId: string): Promise<void> {
    const docRef = doc(getWishlistItemsRef(wishlistId), itemId);
    await deleteDoc(docRef);
  },

  // Archive an item (soft delete)
  async archiveItem(wishlistId: string, itemId: string): Promise<void> {
    await this.updateItem(wishlistId, itemId, { status: "archived" });
  },

  // Mark as purchased
  async markAsPurchased(wishlistId: string, itemId: string): Promise<void> {
    await this.updateItem(wishlistId, itemId, { status: "purchased" });
  },

  // Restore an archived item
  async restoreItem(wishlistId: string, itemId: string): Promise<void> {
    await this.updateItem(wishlistId, itemId, { status: "active" });
  },

  // Update item priority
  async updatePriority(
    wishlistId: string,
    itemId: string,
    priority: number
  ): Promise<void> {
    await this.updateItem(wishlistId, itemId, { priority });
  },

  // Subscribe to wishlist items (real-time)
  subscribeToItems(
    wishlistId: string,
    callback: (items: WishlistItem[]) => void,
    status?: ItemStatus
  ): Unsubscribe {
    const itemsRef = getWishlistItemsRef(wishlistId);
    let q = query(itemsRef, orderBy("priority", "desc"), orderBy("createdAt", "desc"));

    if (status) {
      q = query(itemsRef, where("status", "==", status), orderBy("priority", "desc"));
    }

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => doc.data());
        callback(items);
      },
      (error) => {
        console.error("Error in wishlist subscription:", error);
        // Still call callback with empty array so UI doesn't hang
        callback([]);
      }
    );
  },

  // Subscribe to a single item (real-time)
  subscribeToItem(
    wishlistId: string,
    itemId: string,
    callback: (item: WishlistItem | null) => void
  ): Unsubscribe {
    const docRef = doc(getWishlistItemsRef(wishlistId), itemId);
    return onSnapshot(docRef, (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    });
  },

  // Delete all wishlists and items for a user (for account deletion)
  async deleteAllForUser(userId: string): Promise<void> {
    const wishlists = await this.getWishlists(userId);

    // Delete each wishlist (which also deletes its items)
    await Promise.all(
      wishlists.map((wishlist) => this.deleteWishlist(wishlist.id))
    );
  },
};
