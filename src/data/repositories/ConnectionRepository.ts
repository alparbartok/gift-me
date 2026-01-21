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
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { connectionConverter } from "../datasources/firebase/converters";
import type {
  Connection,
  ConnectionStatus,
  ConnectionUserInfo,
  CreateConnectionInput,
} from "@/src/domain/entities";
import { generateConnectionId } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

const connectionsRef = collection(firestore, COLLECTIONS.CONNECTIONS).withConverter(
  connectionConverter
);

export const ConnectionRepository = {
  // Get all connections for a user
  async getConnections(userId: string): Promise<Connection[]> {
    const q = query(connectionsRef, where("userIds", "array-contains", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get accepted connections only
  async getAcceptedConnections(userId: string): Promise<Connection[]> {
    const q = query(
      connectionsRef,
      where("userIds", "array-contains", userId),
      where("status", "==", "accepted")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get pending connection requests (where user is the recipient)
  async getPendingRequests(userId: string): Promise<Connection[]> {
    const q = query(
      connectionsRef,
      where("userIds", "array-contains", userId),
      where("status", "==", "pending")
    );

    const snapshot = await getDocs(q);
    // Filter to only show requests where user is NOT the initiator
    return snapshot.docs
      .map((doc) => doc.data())
      .filter((conn) => conn.initiatedBy !== userId);
  },

  // Get sent connection requests (where user is the initiator)
  async getSentRequests(userId: string): Promise<Connection[]> {
    const q = query(
      connectionsRef,
      where("userIds", "array-contains", userId),
      where("status", "==", "pending"),
      where("initiatedBy", "==", userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get connection between two users
  async getConnection(userId1: string, userId2: string): Promise<Connection | null> {
    const id = generateConnectionId(userId1, userId2);
    const docRef = doc(connectionsRef, id);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Check if two users are connected
  async areConnected(userId1: string, userId2: string): Promise<boolean> {
    const connection = await this.getConnection(userId1, userId2);
    return connection?.status === "accepted";
  },

  // Send connection request
  async sendRequest(input: CreateConnectionInput): Promise<Connection> {
    const id = generateConnectionId(input.initiatorId, input.targetId);

    // Check if connection already exists
    const existing = await this.getConnection(input.initiatorId, input.targetId);
    if (existing) {
      throw new Error("Connection already exists");
    }

    const now = new Date();
    const sortedIds = [input.initiatorId, input.targetId].sort();
    const connection: Connection = {
      id,
      userIds: [sortedIds[0], sortedIds[1]] as [string, string],
      users: {
        [input.initiatorId]: input.initiatorInfo,
        [input.targetId]: input.targetInfo,
      },
      status: "pending",
      initiatedBy: input.initiatorId,
      createdAt: now,
      acceptedAt: null,
    };

    const docRef = doc(connectionsRef, id);
    await setDoc(docRef, connection);

    return connection;
  },

  // Accept connection request
  async acceptRequest(userId1: string, userId2: string): Promise<void> {
    const id = generateConnectionId(userId1, userId2);
    const docRef = doc(connectionsRef, id);

    await updateDoc(docRef, {
      status: "accepted",
      acceptedAt: serverTimestamp(),
    });
  },

  // Reject/decline connection request
  async rejectRequest(userId1: string, userId2: string): Promise<void> {
    const id = generateConnectionId(userId1, userId2);
    const docRef = doc(connectionsRef, id);
    await deleteDoc(docRef);
  },

  // Block a connection
  async blockConnection(userId1: string, userId2: string): Promise<void> {
    const id = generateConnectionId(userId1, userId2);
    const docRef = doc(connectionsRef, id);

    const existing = await this.getConnection(userId1, userId2);
    if (existing) {
      await updateDoc(docRef, { status: "blocked" });
    } else {
      // Create a blocked connection record
      const now = new Date();
      const sortedIds = [userId1, userId2].sort();
      await setDoc(docRef, {
        id,
        userIds: [sortedIds[0], sortedIds[1]] as [string, string],
        users: {},
        status: "blocked",
        initiatedBy: userId1,
        createdAt: now,
        acceptedAt: null,
      });
    }
  },

  // Remove connection
  async removeConnection(userId1: string, userId2: string): Promise<void> {
    const id = generateConnectionId(userId1, userId2);
    const docRef = doc(connectionsRef, id);
    await deleteDoc(docRef);
  },

  // Update user info in all connections (when user updates their profile)
  async updateUserInfoInConnections(
    userId: string,
    userInfo: ConnectionUserInfo
  ): Promise<void> {
    const connections = await this.getConnections(userId);

    await Promise.all(
      connections.map(async (conn) => {
        const docRef = doc(connectionsRef, conn.id);
        await updateDoc(docRef, {
          [`users.${userId}`]: {
            displayName: userInfo.displayName,
            photoURL: userInfo.photoURL,
            birthday: userInfo.birthday,
          },
        });
      })
    );
  },

  // Subscribe to all connections
  subscribeToConnections(
    userId: string,
    callback: (connections: Connection[]) => void
  ): Unsubscribe {
    const q = query(connectionsRef, where("userIds", "array-contains", userId));

    return onSnapshot(q, (snapshot) => {
      const connections = snapshot.docs.map((doc) => doc.data());
      callback(connections);
    });
  },

  // Subscribe to pending requests
  subscribeToPendingRequests(
    userId: string,
    callback: (requests: Connection[]) => void
  ): Unsubscribe {
    const q = query(
      connectionsRef,
      where("userIds", "array-contains", userId),
      where("status", "==", "pending")
    );

    return onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs
        .map((doc) => doc.data())
        .filter((conn) => conn.initiatedBy !== userId);
      callback(requests);
    });
  },

  // Get the other user's ID from a connection
  getOtherUserId(connection: Connection, currentUserId: string): string {
    return connection.userIds.find((id) => id !== currentUserId) ?? "";
  },

  // Get the other user's info from a connection
  getOtherUserInfo(
    connection: Connection,
    currentUserId: string
  ): ConnectionUserInfo | null {
    const otherId = this.getOtherUserId(connection, currentUserId);
    return connection.users[otherId] ?? null;
  },

  // Delete all connections for a user (for account deletion)
  async deleteAllForUser(userId: string): Promise<void> {
    const connections = await this.getConnections(userId);

    await Promise.all(
      connections.map(async (conn) => {
        const docRef = doc(connectionsRef, conn.id);
        await deleteDoc(docRef);
      })
    );
  },
};
