import type { FirestoreTimestamp } from "@/types";

export type GroupRole = "owner" | "admin" | "member";

export interface GroupMemberInfo {
  displayName: string;
  photoURL: string | null;
  birthday: Date | null;
  role: GroupRole;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  iconName: string | null;
  color: string | null;
  createdBy: string;
  memberIds: string[];
  members: Record<string, GroupMemberInfo>;
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupDTO {
  id: string;
  name: string;
  description: string | null;
  iconName: string | null;
  color: string | null;
  createdBy: string;
  memberIds: string[];
  members: Record<
    string,
    {
      displayName: string;
      photoURL: string | null;
      birthday: FirestoreTimestamp | null;
      role: GroupRole;
    }
  >;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface CreateGroupInput {
  name: string;
  description?: string | null;
  iconName?: string | null;
  color?: string | null;
  creatorId: string;
  creatorInfo: Omit<GroupMemberInfo, "role">;
}

export const createGroup = (
  input: CreateGroupInput
): Omit<Group, "id" | "createdAt" | "updatedAt"> => ({
  name: input.name,
  description: input.description ?? null,
  iconName: input.iconName ?? null,
  color: input.color ?? null,
  createdBy: input.creatorId,
  memberIds: [input.creatorId],
  members: {
    [input.creatorId]: {
      ...input.creatorInfo,
      role: "owner",
    },
  },
});

// Default group colors (pastel variants)
export const GROUP_COLORS = [
  "#fca5a5", // pastel red
  "#fdba74", // pastel orange
  "#fde047", // pastel yellow
  "#86efac", // pastel green
  "#67e8f9", // pastel cyan
  "#93c5fd", // pastel blue
  "#c4b5fd", // pastel violet
  "#f9a8d4", // pastel pink
] as const;

// Default group icons
export const GROUP_ICONS = [
  "users",
  "home",
  "heart",
  "briefcase",
  "gift",
  "star",
  "cake",
  "sparkles",
] as const;
