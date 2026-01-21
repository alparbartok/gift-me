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
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { userConverter, shareCodeConverter, ShareCode } from "../datasources/firebase/converters";
import type { User, UserSettings } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";
import { generateShareCode } from "@/lib/utils";

const usersRef = collection(firestore, COLLECTIONS.USERS).withConverter(userConverter);
const shareCodesRef = collection(firestore, COLLECTIONS.SHARE_CODES).withConverter(shareCodeConverter);

export const UserRepository = {
  // Get user by ID
  async getById(userId: string): Promise<User | null> {
    const docRef = doc(usersRef, userId);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Get user by share code
  async getByShareCode(code: string): Promise<User | null> {
    const codeDocRef = doc(shareCodesRef, code.toUpperCase());
    const codeSnapshot = await getDoc(codeDocRef);

    if (!codeSnapshot.exists()) {
      return null;
    }

    const shareCodeData = codeSnapshot.data();
    return this.getById(shareCodeData.userId);
  },

  // Search users by email or display name
  async searchUsers(searchTerm: string, limit = 20): Promise<User[]> {
    // Search by email (exact match)
    const emailQuery = query(
      usersRef,
      where("email", "==", searchTerm.toLowerCase())
    );
    const emailResults = await getDocs(emailQuery);

    const users: User[] = [];
    emailResults.forEach((doc) => users.push(doc.data()));

    return users.slice(0, limit);
  },

  // Create new user
  async create(user: Omit<User, "createdAt" | "updatedAt">): Promise<User> {
    const docRef = doc(usersRef, user.uid);
    const now = new Date();
    const fullUser: User = {
      ...user,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(docRef, fullUser);

    // Also create share code document for lookup
    await this.createShareCode(user.shareCode, user.uid);

    return fullUser;
  },

  // Create share code document
  async createShareCode(code: string, userId: string): Promise<void> {
    const codeDocRef = doc(shareCodesRef, code.toUpperCase());
    await setDoc(codeDocRef, { code: code.toUpperCase(), userId });
  },

  // Generate unique share code
  async generateUniqueShareCode(): Promise<string> {
    let code = generateShareCode();
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      const existing = await getDoc(doc(shareCodesRef, code));
      if (!existing.exists()) {
        return code;
      }
      code = generateShareCode();
      attempts++;
    }

    // Fallback with timestamp for uniqueness
    return generateShareCode() + Date.now().toString(36).slice(-2).toUpperCase();
  },

  // Update user
  async update(userId: string, updates: Partial<User>): Promise<void> {
    const docRef = doc(usersRef, userId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = { ...updates, updatedAt: serverTimestamp() };

    // Convert Date fields to Firestore Timestamps (converter not applied on updateDoc)
    if (updateData.birthday !== undefined) {
      updateData.birthday = updateData.birthday ? Timestamp.fromDate(updateData.birthday) : null;
    }
    if (updateData.createdAt instanceof Date) {
      updateData.createdAt = Timestamp.fromDate(updateData.createdAt);
    }

    await updateDoc(docRef, updateData);
  },

  // Update user settings
  async updateSettings(userId: string, settings: Partial<UserSettings>): Promise<void> {
    const user = await this.getById(userId);
    if (!user) throw new Error("User not found");

    await this.update(userId, {
      settings: { ...user.settings, ...settings },
    });
  },

  // Add expo push token
  async addExpoPushToken(userId: string, token: string): Promise<void> {
    const user = await this.getById(userId);
    if (!user) throw new Error("User not found");

    const tokens = user.expoTokens ?? [];
    if (!tokens.includes(token)) {
      await this.update(userId, {
        expoTokens: [...tokens, token],
      });
    }
  },

  // Remove expo push token
  async removeExpoPushToken(userId: string, token: string): Promise<void> {
    const user = await this.getById(userId);
    if (!user) throw new Error("User not found");

    await this.update(userId, {
      expoTokens: user.expoTokens.filter((t) => t !== token),
    });
  },

  // Complete onboarding
  async completeOnboarding(userId: string): Promise<void> {
    await this.update(userId, { onboardingCompleted: true });
  },

  // Subscribe to user changes (real-time)
  subscribeToUser(userId: string, callback: (user: User | null) => void): Unsubscribe {
    const docRef = doc(usersRef, userId);
    return onSnapshot(docRef, (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    });
  },

  // Delete user and their share code (for account deletion)
  async deleteUser(userId: string): Promise<void> {
    // Get user to find share code
    const user = await this.getById(userId);

    // Delete share code document if exists
    if (user?.shareCode) {
      const codeDocRef = doc(shareCodesRef, user.shareCode.toUpperCase());
      await deleteDoc(codeDocRef);
    }

    // Delete user document
    const userDocRef = doc(usersRef, userId);
    await deleteDoc(userDocRef);
  },
};
