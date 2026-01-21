import {
  collection,
  doc,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import { thankYouNoteConverter } from "../datasources/firebase/converters";
import type { ThankYouNote, CreateThankYouNoteInput } from "@/src/domain/entities";
import { COLLECTIONS } from "@/config/constants";

// Thank you notes are stored as subcollection under the RECEIVER (toUserId)
// Path: users/{toUserId}/thankYouNotes/{noteId}

// Helper to get thank you notes collection for a user (receiver)
const getThankYouNotesRef = (receiverUserId: string) =>
  collection(
    firestore,
    COLLECTIONS.USERS,
    receiverUserId,
    COLLECTIONS.THANK_YOU_NOTES
  ).withConverter(thankYouNoteConverter);

export const ThankYouNoteRepository = {
  // Create a new thank you note
  // Note is stored in the receiver's subcollection
  async createThankYouNote(input: CreateThankYouNoteInput): Promise<ThankYouNote> {
    const notesRef = getThankYouNotesRef(input.toUserId);
    const now = new Date();

    const newNote: Omit<ThankYouNote, "id"> = {
      itemId: input.itemId,
      itemTitle: input.itemTitle,
      fromUserId: input.fromUserId,
      fromUserName: input.fromUserName,
      fromUserPhotoURL: input.fromUserPhotoURL ?? null,
      toUserId: input.toUserId,
      message: input.message ?? null,
      reaction: input.reaction ?? null,
      imageUrl: input.imageUrl ?? null,
      createdAt: now,
    };

    const docRef = await addDoc(notesRef, newNote as ThankYouNote);

    return {
      ...newNote,
      id: docRef.id,
    };
  },

  // Get all thank you notes received by a user
  async getReceivedNotes(userId: string): Promise<ThankYouNote[]> {
    const notesRef = getThankYouNotesRef(userId);
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Get thank you notes sent by a user (queries across all users)
  // Note: This requires a collection group query since notes are stored under receivers
  async getSentNotes(userId: string): Promise<ThankYouNote[]> {
    // Collection group query for all thankYouNotes where fromUserId matches
    const notesCollectionGroup = collection(firestore, COLLECTIONS.THANK_YOU_NOTES);
    const q = query(
      notesCollectionGroup,
      where("fromUserId", "==", userId),
      orderBy("createdAt", "desc")
    ).withConverter(thankYouNoteConverter);

    // Note: This will fail if collection group index doesn't exist
    // For MVP, we'll use a simpler approach - just get received notes
    try {
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => doc.data());
    } catch (error) {
      console.warn("Collection group query failed - index may not exist:", error);
      return [];
    }
  },

  // Get thank you notes for a specific item (from receiver's perspective)
  async getNotesForItem(receiverUserId: string, itemId: string): Promise<ThankYouNote[]> {
    const notesRef = getThankYouNotesRef(receiverUserId);
    const q = query(notesRef, where("itemId", "==", itemId), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  },

  // Subscribe to received thank you notes (real-time)
  subscribeToReceivedNotes(
    userId: string,
    callback: (notes: ThankYouNote[]) => void
  ): Unsubscribe {
    const notesRef = getThankYouNotesRef(userId);
    const q = query(notesRef, orderBy("createdAt", "desc"));

    return onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map((doc) => doc.data());
      callback(notes);
    });
  },

  // Check if thank you note was already sent for an item to a specific user
  async hasThankYouBeenSent(
    fromUserId: string,
    toUserId: string,
    itemId: string
  ): Promise<boolean> {
    const notesRef = getThankYouNotesRef(toUserId);
    const q = query(
      notesRef,
      where("fromUserId", "==", fromUserId),
      where("itemId", "==", itemId)
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  },
};

export default ThankYouNoteRepository;
