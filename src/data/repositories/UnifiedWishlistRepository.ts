import { Unsubscribe } from "firebase/firestore";
import { useAuthStore } from "@/stores/authStore";
import { LocalWishlistStorage } from "../datasources/local/LocalWishlistStorage";
import { WishlistRepository } from "./WishlistRepository";
import type {
  Wishlist,
  WishlistItem,
  CreateWishlistItemInput,
  ItemStatus,
} from "@/src/domain/entities";

// Cache for the current wishlist ID per user
let cachedWishlistId: string | null = null;
let cachedUserId: string | null = null;

const getAuthState = () => {
  const state = useAuthStore.getState();
  return {
    isGuest: state.isGuest,
    guestId: state.guestId,
    userId: state.firebaseUser?.uid ?? null,
  };
};

// Reset cache when user changes
const resetCacheIfUserChanged = (userId: string | null) => {
  if (cachedUserId !== userId) {
    cachedWishlistId = null;
    cachedUserId = userId;
  }
};

export const UnifiedWishlistRepository = {
  // Get current wishlist (creates default if needed)
  async getCurrentWishlist(): Promise<Wishlist | null> {
    const { isGuest, guestId, userId } = getAuthState();

    if (isGuest && guestId) {
      // Return a virtual wishlist for guest mode
      return LocalWishlistStorage.getWishlist(guestId);
    }

    if (userId) {
      resetCacheIfUserChanged(userId);

      // If we have a cached wishlist ID, try to get that wishlist
      if (cachedWishlistId) {
        const wishlist = await WishlistRepository.getWishlist(cachedWishlistId);
        if (wishlist) return wishlist;
        // If wishlist was deleted, clear cache
        cachedWishlistId = null;
      }

      // Get or create default wishlist
      const wishlist = await WishlistRepository.getOrCreateDefaultWishlist(userId);
      cachedWishlistId = wishlist.id;
      return wishlist;
    }

    return null;
  },

  // Get current wishlist ID (creates default if needed)
  async getCurrentWishlistId(): Promise<string | null> {
    const { isGuest, guestId, userId } = getAuthState();

    if (isGuest && guestId) {
      // For guest mode, use guestId as wishlist ID
      return guestId;
    }

    if (userId) {
      resetCacheIfUserChanged(userId);

      if (cachedWishlistId) {
        return cachedWishlistId;
      }

      const wishlist = await WishlistRepository.getOrCreateDefaultWishlist(userId);
      cachedWishlistId = wishlist.id;
      return cachedWishlistId;
    }

    return null;
  },

  async getItems(status?: ItemStatus): Promise<WishlistItem[]> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      const items = await LocalWishlistStorage.getItems(guestId);
      if (status) {
        return items.filter((item) => item.status === status);
      }
      return items.sort((a, b) => {
        // Sort by priority desc, then by createdAt desc
        if (b.priority !== a.priority) return b.priority - a.priority;
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      return WishlistRepository.getItems(wishlistId, status);
    }

    return [];
  },

  async getActiveItems(): Promise<WishlistItem[]> {
    return this.getItems("active");
  },

  async getItem(itemId: string): Promise<WishlistItem | null> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      return LocalWishlistStorage.getItem(guestId, itemId);
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      return WishlistRepository.getItem(wishlistId, itemId);
    }

    return null;
  },

  async createItem(input: CreateWishlistItemInput): Promise<WishlistItem> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      return LocalWishlistStorage.saveItem(guestId, input);
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      return WishlistRepository.createItem(wishlistId, input);
    }

    throw new Error("No authenticated user or guest session");
  },

  async updateItem(
    itemId: string,
    updates: Partial<Omit<WishlistItem, "id" | "wishlistId" | "createdAt">>
  ): Promise<void> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      await LocalWishlistStorage.updateItem(guestId, itemId, updates);
      return;
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      await WishlistRepository.updateItem(wishlistId, itemId, updates);
      return;
    }

    throw new Error("No authenticated user or guest session");
  },

  async deleteItem(itemId: string): Promise<void> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      await LocalWishlistStorage.deleteItem(guestId, itemId);
      return;
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      await WishlistRepository.deleteItem(wishlistId, itemId);
      return;
    }

    throw new Error("No authenticated user or guest session");
  },

  async archiveItem(itemId: string): Promise<void> {
    await this.updateItem(itemId, { status: "archived" });
  },

  async markAsPurchased(itemId: string): Promise<void> {
    await this.updateItem(itemId, { status: "purchased" });
  },

  async markAsReceived(itemId: string): Promise<void> {
    await this.updateItem(itemId, { status: "received" });
  },

  async restoreItem(itemId: string): Promise<void> {
    await this.updateItem(itemId, { status: "active" });
  },

  async updatePriority(itemId: string, priority: number): Promise<void> {
    await this.updateItem(itemId, { priority });
  },

  subscribeToItems(
    callback: (items: WishlistItem[]) => void,
    status?: ItemStatus
  ): Unsubscribe | null {
    const { isGuest, guestId, userId } = getAuthState();

    // For guest mode, we don't have real-time subscriptions
    // The caller should use polling or manual refresh
    if (isGuest && guestId) {
      // Immediately fetch and call callback
      this.getItems(status).then(callback);
      // Return a no-op unsubscribe function
      return () => {};
    }

    if (userId) {
      resetCacheIfUserChanged(userId);

      // We need to get the wishlist ID first, then subscribe
      // This is async, so we handle it specially
      let unsubscribe: Unsubscribe | null = null;
      let isCancelled = false;

      this.getCurrentWishlistId().then((wishlistId) => {
        if (isCancelled || !wishlistId) return;
        unsubscribe = WishlistRepository.subscribeToItems(wishlistId, callback, status);
      });

      return () => {
        isCancelled = true;
        unsubscribe?.();
      };
    }

    return null;
  },

  subscribeToItem(
    itemId: string,
    callback: (item: WishlistItem | null) => void
  ): Unsubscribe | null {
    const { isGuest, guestId, userId } = getAuthState();

    if (isGuest && guestId) {
      // For guest mode, immediately fetch and call callback
      this.getItem(itemId).then(callback);
      return () => {};
    }

    if (userId) {
      resetCacheIfUserChanged(userId);

      // We need to get the wishlist ID first, then subscribe
      let unsubscribe: Unsubscribe | null = null;
      let isCancelled = false;

      this.getCurrentWishlistId().then((wishlistId) => {
        if (isCancelled || !wishlistId) return;
        unsubscribe = WishlistRepository.subscribeToItem(wishlistId, itemId, callback);
      });

      return () => {
        isCancelled = true;
        unsubscribe?.();
      };
    }

    return null;
  },

  async getItemCount(): Promise<number> {
    const { isGuest, guestId } = getAuthState();

    if (isGuest && guestId) {
      return LocalWishlistStorage.getItemCount(guestId);
    }

    const wishlistId = await this.getCurrentWishlistId();
    if (wishlistId) {
      const items = await WishlistRepository.getItems(wishlistId);
      return items.length;
    }

    return 0;
  },

  isGuestMode(): boolean {
    return getAuthState().isGuest;
  },

  // Clear cache (useful when signing out)
  clearCache(): void {
    cachedWishlistId = null;
    cachedUserId = null;
  },
};

export default UnifiedWishlistRepository;
