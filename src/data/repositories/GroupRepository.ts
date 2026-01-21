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
  addDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { groupConverter } from "../datasources/firebase/converters";
import type {
  Group,
  GroupRole,
  GroupMemberInfo,
  CreateGroupInput,
} from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

const groupsRef = collection(firestore, COLLECTIONS.GROUPS).withConverter(groupConverter);

export const GroupRepository = {
  // Get all groups for a user
  async getGroups(userId: string): Promise<Group[]> {
    const q = query(groupsRef, where("memberIds", "array-contains", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get a single group
  async getGroup(groupId: string): Promise<Group | null> {
    const docRef = doc(groupsRef, groupId);
    const snapshot = await getDoc(docRef);
    return snapshot.exists() ? snapshot.data() : null;
  },

  // Get groups created by a user
  async getOwnedGroups(userId: string): Promise<Group[]> {
    const q = query(groupsRef, where("createdBy", "==", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Create a new group
  async createGroup(input: CreateGroupInput): Promise<Group> {
    const now = new Date();

    const newGroup: Omit<Group, "id"> = {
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
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(groupsRef, newGroup as Group);

    return {
      ...newGroup,
      id: docRef.id,
    };
  },

  // Update group details
  async updateGroup(
    groupId: string,
    updates: Partial<Pick<Group, "name" | "description" | "iconName" | "color">>
  ): Promise<void> {
    const docRef = doc(groupsRef, groupId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = { ...updates, updatedAt: serverTimestamp() };
    await updateDoc(docRef, updateData);
  },

  // Delete a group
  async deleteGroup(groupId: string): Promise<void> {
    const docRef = doc(groupsRef, groupId);
    await deleteDoc(docRef);
  },

  // Add a member to a group
  async addMember(
    groupId: string,
    userId: string,
    memberInfo: Omit<GroupMemberInfo, "role">,
    role: GroupRole = "member"
  ): Promise<void> {
    const docRef = doc(groupsRef, groupId);

    await updateDoc(docRef, {
      memberIds: arrayUnion(userId),
      [`members.${userId}`]: {
        ...memberInfo,
        role,
      },
      updatedAt: serverTimestamp(),
    });
  },

  // Remove a member from a group
  async removeMember(groupId: string, userId: string): Promise<void> {
    const group = await this.getGroup(groupId);
    if (!group) throw new Error("Group not found");

    // Can't remove the owner
    if (group.createdBy === userId) {
      throw new Error("Cannot remove group owner");
    }

    const docRef = doc(groupsRef, groupId);

    // Remove from memberIds array and members map
    const updatedMembers = { ...group.members };
    delete updatedMembers[userId];

    await updateDoc(docRef, {
      memberIds: arrayRemove(userId),
      members: updatedMembers,
      updatedAt: serverTimestamp(),
    });
  },

  // Update member role
  async updateMemberRole(
    groupId: string,
    userId: string,
    role: GroupRole
  ): Promise<void> {
    const group = await this.getGroup(groupId);
    if (!group) throw new Error("Group not found");

    // Can't change owner's role
    if (group.createdBy === userId && role !== "owner") {
      throw new Error("Cannot change owner's role");
    }

    const docRef = doc(groupsRef, groupId);
    await updateDoc(docRef, {
      [`members.${userId}.role`]: role,
      updatedAt: serverTimestamp(),
    });
  },

  // Update member info (when user updates their profile)
  async updateMemberInfo(
    groupId: string,
    userId: string,
    info: Omit<GroupMemberInfo, "role">
  ): Promise<void> {
    const group = await this.getGroup(groupId);
    if (!group) throw new Error("Group not found");

    const currentRole = group.members[userId]?.role ?? "member";

    const docRef = doc(groupsRef, groupId);
    await updateDoc(docRef, {
      [`members.${userId}`]: {
        ...info,
        role: currentRole,
      },
      updatedAt: serverTimestamp(),
    });
  },

  // Update user info across all their groups
  async updateUserInfoInGroups(
    userId: string,
    info: Omit<GroupMemberInfo, "role">
  ): Promise<void> {
    const groups = await this.getGroups(userId);

    await Promise.all(
      groups.map(async (group) => {
        await this.updateMemberInfo(group.id, userId, info);
      })
    );
  },

  // Check if user is a member
  async isMember(groupId: string, userId: string): Promise<boolean> {
    const group = await this.getGroup(groupId);
    return group?.memberIds.includes(userId) ?? false;
  },

  // Check if user is admin or owner
  async isAdminOrOwner(groupId: string, userId: string): Promise<boolean> {
    const group = await this.getGroup(groupId);
    if (!group) return false;

    const role = group.members[userId]?.role;
    return role === "admin" || role === "owner";
  },

  // Get members of a group
  async getMembers(groupId: string): Promise<Array<{ userId: string } & GroupMemberInfo>> {
    const group = await this.getGroup(groupId);
    if (!group) return [];

    return Object.entries(group.members).map(([userId, info]) => ({
      userId,
      ...info,
    }));
  },

  // Subscribe to groups
  subscribeToGroups(
    userId: string,
    callback: (groups: Group[]) => void
  ): Unsubscribe {
    const q = query(groupsRef, where("memberIds", "array-contains", userId));

    return onSnapshot(q, (snapshot) => {
      const groups = snapshot.docs.map((doc) => doc.data());
      callback(groups);
    });
  },

  // Subscribe to a single group
  subscribeToGroup(
    groupId: string,
    callback: (group: Group | null) => void
  ): Unsubscribe {
    const docRef = doc(groupsRef, groupId);

    return onSnapshot(docRef, (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    });
  },

  // Leave all groups (for account deletion)
  async leaveAllGroups(userId: string): Promise<void> {
    const groups = await this.getGroups(userId);

    await Promise.all(
      groups.map(async (group) => {
        // If user is the owner and only member, delete the group
        if (group.createdBy === userId && group.memberIds.length === 1) {
          await this.deleteGroup(group.id);
        } else if (group.createdBy === userId) {
          // Transfer ownership to another member before leaving
          const otherMemberId = group.memberIds.find((id) => id !== userId);
          if (otherMemberId) {
            const docRef = doc(groupsRef, group.id);
            const updatedMembers = { ...group.members };
            updatedMembers[otherMemberId] = {
              ...updatedMembers[otherMemberId],
              role: "owner",
            };
            delete updatedMembers[userId];

            await updateDoc(docRef, {
              createdBy: otherMemberId,
              memberIds: arrayRemove(userId),
              members: updatedMembers,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          // Just remove from the group
          await this.removeMember(group.id, userId);
        }
      })
    );
  },
};
