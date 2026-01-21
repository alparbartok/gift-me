import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";
import { firebaseApp } from "@/lib/firebase";
import { LocalWishlistStorage } from "../datasources/local/LocalWishlistStorage";
import { LocalImageStorage } from "../datasources/local/LocalImageStorage";
import { WishlistRepository } from "../repositories/WishlistRepository";
import type { WishlistItem } from "@/src/domain/entities";

export interface SyncResult {
  success: boolean;
  itemsSynced: number;
  imagesMigrated: number;
  errors: string[];
}

export interface GuestSyncInfo {
  itemCount: number;
  imageCount: number;
  guestId: string;
}

const getFirebaseStorage = () => getStorage(firebaseApp);

export const GuestDataSyncService = {
  async getGuestSyncInfo(guestId: string): Promise<GuestSyncInfo> {
    const itemCount = await LocalWishlistStorage.getItemCount(guestId);
    const imageCount = await LocalImageStorage.getImageCount(guestId);

    return {
      itemCount,
      imageCount,
      guestId,
    };
  },

  async syncGuestDataToFirestore(
    guestId: string,
    userId: string,
    onProgress?: (message: string) => void
  ): Promise<SyncResult> {
    const errors: string[] = [];
    let imagesMigrated = 0;
    let itemsSynced = 0;

    try {
      onProgress?.("Loading guest wishlist items...");
      const guestItems = await LocalWishlistStorage.getItems(guestId);

      if (guestItems.length === 0) {
        return {
          success: true,
          itemsSynced: 0,
          imagesMigrated: 0,
          errors: [],
        };
      }

      // Step 1: Migrate images and get new URLs
      onProgress?.("Migrating images to cloud storage...");
      const imageUrlMapping = new Map<string, string>();

      for (const item of guestItems) {
        for (const imageUrl of item.imageUrls) {
          if (LocalImageStorage.isLocalUri(imageUrl)) {
            try {
              const parsed = LocalImageStorage.parseLocalUri(imageUrl);
              if (parsed) {
                const cloudUrl = await this.uploadImageToCloud(
                  parsed.guestId,
                  parsed.imageId,
                  userId
                );
                if (cloudUrl) {
                  imageUrlMapping.set(imageUrl, cloudUrl);
                  imagesMigrated++;
                  onProgress?.(`Migrated ${imagesMigrated} images...`);
                }
              }
            } catch (err) {
              const message =
                err instanceof Error ? err.message : "Unknown error";
              errors.push(`Failed to migrate image ${imageUrl}: ${message}`);
            }
          }
        }
      }

      // Step 2: Update items with new image URLs and sync to Firestore
      onProgress?.("Syncing wishlist items to cloud...");

      for (const item of guestItems) {
        try {
          // Replace local image URLs with cloud URLs
          const updatedImageUrls = item.imageUrls.map(
            (url) => imageUrlMapping.get(url) ?? url
          );

          // Create item in Firestore (strip the id since Firestore will generate a new one)
          const itemInput = {
            title: item.title,
            description: item.description,
            shortNote: item.shortNote,
            imageUrls: updatedImageUrls.filter(
              (url) => !LocalImageStorage.isLocalUri(url)
            ),
            externalLinks: item.externalLinks,
            priceHint: item.priceHint,
            priority: item.priority,
            category: item.category,
            isMoneyGift: item.isMoneyGift,
            targetAmount: item.targetAmount,
          };

          await WishlistRepository.createItem(userId, itemInput);
          itemsSynced++;
          onProgress?.(`Synced ${itemsSynced} of ${guestItems.length} items...`);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Unknown error";
          errors.push(`Failed to sync item "${item.title}": ${message}`);
        }
      }

      // Step 3: Clear guest data after successful sync
      if (errors.length === 0) {
        onProgress?.("Cleaning up guest data...");
        await this.clearGuestData(guestId);
      }

      return {
        success: errors.length === 0,
        itemsSynced,
        imagesMigrated,
        errors,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      return {
        success: false,
        itemsSynced,
        imagesMigrated,
        errors: [...errors, `Sync failed: ${message}`],
      };
    }
  },

  async uploadImageToCloud(
    guestId: string,
    imageId: string,
    userId: string
  ): Promise<string | null> {
    const imageData = await LocalImageStorage.getImage(guestId, imageId);
    if (!imageData) return null;

    const storage = getFirebaseStorage();
    const imagePath = `users/${userId}/wishlist-images/${imageId}`;
    const imageRef = ref(storage, imagePath);

    // Upload as base64 data URL
    const dataUrl = `data:${imageData.mimeType};base64,${imageData.base64}`;
    await uploadString(imageRef, dataUrl, "data_url");

    // Get the download URL
    return getDownloadURL(imageRef);
  },

  async clearGuestData(guestId: string): Promise<void> {
    await Promise.all([
      LocalWishlistStorage.clearAll(guestId),
      LocalImageStorage.clearAll(guestId),
    ]);
  },

  async hasGuestData(guestId: string): Promise<boolean> {
    const itemCount = await LocalWishlistStorage.getItemCount(guestId);
    return itemCount > 0;
  },
};

export default GuestDataSyncService;
