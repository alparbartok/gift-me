import type { FirestoreTimestamp } from "@/types";

export interface UserSettings {
  birthdayRemindersEnabled: boolean;
  reminderDaysBefore: number;
  privacyLevel: "public" | "connections_only" | "private";
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  birthday: Date | null;
  shareCode: string;
  createdAt: Date;
  updatedAt: Date;
  expoTokens: string[];
  onboardingCompleted: boolean;
  settings: UserSettings;
}

export interface UserDTO {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  birthday: FirestoreTimestamp | null;
  shareCode: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
  expoTokens: string[];
  onboardingCompleted: boolean;
  settings: UserSettings;
}

export const createDefaultUserSettings = (): UserSettings => ({
  birthdayRemindersEnabled: true,
  reminderDaysBefore: 7,
  privacyLevel: "connections_only",
});

export const createUser = (
  uid: string,
  email: string,
  displayName: string,
  shareCode: string
): Omit<User, "createdAt" | "updatedAt"> => ({
  uid,
  email,
  displayName,
  photoURL: null,
  birthday: null,
  shareCode,
  expoTokens: [],
  onboardingCompleted: false,
  settings: createDefaultUserSettings(),
});
