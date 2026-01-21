import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from "firebase/storage";
import { firebaseStorage } from "@/lib/firebase";

/**
 * Repository for handling Firebase Storage operations
 */
export const StorageRepository = {
  /**
   * Upload an image from a local URI to Firebase Storage
   * @param uri - Local file URI (e.g., from expo-image-picker)
   * @param path - Storage path (e.g., "users/userId/items/itemId")
   * @returns Download URL of the uploaded image
   */
  async uploadImage(uri: string, path: string): Promise<string> {
    try {
      // Determine content type from URI or default to jpeg
      let contentType = "image/jpeg";
      if (uri.toLowerCase().includes(".png")) {
        contentType = "image/png";
      } else if (uri.toLowerCase().includes(".gif")) {
        contentType = "image/gif";
      } else if (uri.toLowerCase().includes(".webp")) {
        contentType = "image/webp";
      }

      // Create blob using XMLHttpRequest (more reliable on React Native)
      const blob = await new Promise<Blob>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.onload = function () {
          resolve(xhr.response);
        };
        xhr.onerror = function (e) {
          console.error("XHR error:", e);
          reject(new Error("Failed to load image"));
        };
        xhr.responseType = "blob";
        xhr.open("GET", uri, true);
        xhr.send(null);
      });

      // Create storage reference
      const storageRef = ref(firebaseStorage, path);

      // Upload the blob with metadata
      const metadata = {
        contentType,
      };
      const uploadResult = await uploadBytes(storageRef, blob, metadata);

      // Get and return the download URL
      const downloadURL = await getDownloadURL(uploadResult.ref);
      return downloadURL;
    } catch (error: any) {
      console.error("Error uploading image:", error);
      console.error("Error code:", error?.code);
      console.error("Error message:", error?.message);
      console.error("Server response:", error?.serverResponse);
      throw error;
    }
  },

  /**
   * Upload a wishlist item image
   * @param uri - Local file URI
   * @param userId - User ID
   * @param itemId - Wishlist item ID
   * @returns Download URL
   */
  async uploadItemImage(uri: string, userId: string, itemId: string): Promise<string> {
    const timestamp = Date.now();
    const path = `users/${userId}/items/${itemId}/image_${timestamp}.jpg`;
    return this.uploadImage(uri, path);
  },

  /**
   * Upload a user profile image
   * @param uri - Local file URI
   * @param userId - User ID
   * @returns Download URL
   */
  async uploadProfileImage(uri: string, userId: string): Promise<string> {
    const timestamp = Date.now();
    const path = `users/${userId}/profile/avatar_${timestamp}.jpg`;
    return this.uploadImage(uri, path);
  },

  /**
   * Upload a group icon/image
   * @param uri - Local file URI
   * @param groupId - Group ID
   * @returns Download URL
   */
  async uploadGroupImage(uri: string, groupId: string): Promise<string> {
    const timestamp = Date.now();
    const path = `groups/${groupId}/icon_${timestamp}.jpg`;
    return this.uploadImage(uri, path);
  },

  /**
   * Delete an image from storage
   * @param url - The download URL of the image to delete
   */
  async deleteImage(url: string): Promise<void> {
    try {
      // Extract the path from the URL
      const storageRef = ref(firebaseStorage, url);
      await deleteObject(storageRef);
    } catch (error) {
      console.error("Error deleting image:", error);
      // Don't throw - the image might already be deleted
    }
  },

  /**
   * Delete all images in a folder
   * @param folderPath - Storage folder path
   */
  async deleteFolder(folderPath: string): Promise<void> {
    try {
      const folderRef = ref(firebaseStorage, folderPath);
      const listResult = await listAll(folderRef);

      // Delete all files in the folder
      const deletePromises = listResult.items.map((itemRef) =>
        deleteObject(itemRef)
      );

      await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting folder:", error);
      // Don't throw - folder might not exist
    }
  },

  /**
   * Delete all item images for a user
   * @param userId - User ID
   * @param itemId - Item ID
   */
  async deleteItemImages(userId: string, itemId: string): Promise<void> {
    return this.deleteFolder(`users/${userId}/items/${itemId}`);
  },

  /**
   * Delete all user data from storage
   * @param userId - User ID
   */
  async deleteUserStorage(userId: string): Promise<void> {
    return this.deleteFolder(`users/${userId}`);
  },
};

export default StorageRepository;
