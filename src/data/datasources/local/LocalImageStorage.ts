import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { STORAGE_KEYS } from "@/config/constants";

interface StoredImage {
  id: string;
  base64: string;
  mimeType: string;
  createdAt: string;
}

interface ImageStore {
  [imageId: string]: StoredImage;
}

const getStorageKey = (guestId: string): string =>
  `${STORAGE_KEYS.GUEST_IMAGES}_${guestId}`;

export const LocalImageStorage = {
  async getImageStore(guestId: string): Promise<ImageStore> {
    const key = getStorageKey(guestId);
    const data = await AsyncStorage.getItem(key);
    if (!data) return {};
    return JSON.parse(data);
  },

  async saveImage(
    guestId: string,
    base64: string,
    mimeType: string = "image/jpeg"
  ): Promise<string> {
    const imageId = Crypto.randomUUID();
    const store = await this.getImageStore(guestId);

    store[imageId] = {
      id: imageId,
      base64,
      mimeType,
      createdAt: new Date().toISOString(),
    };

    const key = getStorageKey(guestId);
    await AsyncStorage.setItem(key, JSON.stringify(store));

    // Return a local URI format for referencing this image
    return `local://${guestId}/${imageId}`;
  },

  async getImage(
    guestId: string,
    imageId: string
  ): Promise<{ base64: string; mimeType: string } | null> {
    const store = await this.getImageStore(guestId);
    const image = store[imageId];
    if (!image) return null;
    return { base64: image.base64, mimeType: image.mimeType };
  },

  async getBase64DataUri(guestId: string, imageId: string): Promise<string | null> {
    const image = await this.getImage(guestId, imageId);
    if (!image) return null;
    return `data:${image.mimeType};base64,${image.base64}`;
  },

  async deleteImage(guestId: string, imageId: string): Promise<boolean> {
    const store = await this.getImageStore(guestId);
    if (!store[imageId]) return false;

    delete store[imageId];
    const key = getStorageKey(guestId);
    await AsyncStorage.setItem(key, JSON.stringify(store));
    return true;
  },

  async getAllImages(
    guestId: string
  ): Promise<Array<{ id: string; base64: string; mimeType: string }>> {
    const store = await this.getImageStore(guestId);
    return Object.values(store).map(({ id, base64, mimeType }) => ({
      id,
      base64,
      mimeType,
    }));
  },

  async clearAll(guestId: string): Promise<void> {
    const key = getStorageKey(guestId);
    await AsyncStorage.removeItem(key);
  },

  async getImageCount(guestId: string): Promise<number> {
    const store = await this.getImageStore(guestId);
    return Object.keys(store).length;
  },

  parseLocalUri(uri: string): { guestId: string; imageId: string } | null {
    if (!uri.startsWith("local://")) return null;
    const parts = uri.replace("local://", "").split("/");
    if (parts.length !== 2) return null;
    return { guestId: parts[0], imageId: parts[1] };
  },

  isLocalUri(uri: string): boolean {
    return uri.startsWith("local://");
  },
};

export default LocalImageStorage;
