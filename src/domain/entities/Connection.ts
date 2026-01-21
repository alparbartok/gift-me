import type { FirestoreTimestamp } from "@/types";

export type ConnectionStatus = "pending" | "accepted" | "blocked";

export interface ConnectionUserInfo {
  displayName: string;
  photoURL: string | null;
  birthday: Date | null;
}

export interface Connection {
  id: string;
  userIds: [string, string];
  users: Record<string, ConnectionUserInfo>;
  status: ConnectionStatus;
  initiatedBy: string;
  createdAt: Date;
  acceptedAt: Date | null;
}

export interface ConnectionDTO {
  id: string;
  userIds: [string, string];
  users: Record<
    string,
    {
      displayName: string;
      photoURL: string | null;
      birthday: FirestoreTimestamp | null;
    }
  >;
  status: ConnectionStatus;
  initiatedBy: string;
  createdAt: FirestoreTimestamp;
  acceptedAt: FirestoreTimestamp | null;
}

// Generate a canonical connection ID (smaller ID first)
export const generateConnectionId = (
  userId1: string,
  userId2: string
): string => {
  return userId1 < userId2 ? `${userId1}_${userId2}` : `${userId2}_${userId1}`;
};

export interface CreateConnectionInput {
  initiatorId: string;
  initiatorInfo: ConnectionUserInfo;
  targetId: string;
  targetInfo: ConnectionUserInfo;
}

export const createConnection = (
  input: CreateConnectionInput
): Omit<Connection, "id" | "createdAt" | "acceptedAt"> => ({
  userIds: [input.initiatorId, input.targetId].sort() as [string, string],
  users: {
    [input.initiatorId]: input.initiatorInfo,
    [input.targetId]: input.targetInfo,
  },
  status: "pending",
  initiatedBy: input.initiatorId,
});
