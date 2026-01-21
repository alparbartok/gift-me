import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ThankYouNoteRepository } from "@/src/data/repositories/ThankYouNoteRepository";
import { QUERY_KEYS } from "@/config/constants";
import type { ThankYouNote, CreateThankYouNoteInput } from "@/src/domain/entities";

// Query for received thank you notes
export function useReceivedThankYouNotes(userId: string | undefined) {
  return useQuery({
    queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "received", userId],
    queryFn: () => ThankYouNoteRepository.getReceivedNotes(userId!),
    enabled: !!userId,
  });
}

// Real-time subscription to received thank you notes
export function useReceivedThankYouNotesRealtime(userId: string | undefined) {
  const [notes, setNotes] = useState<ThankYouNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userId) {
      setNotes([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = ThankYouNoteRepository.subscribeToReceivedNotes(
      userId,
      (receivedNotes) => {
        setNotes(receivedNotes);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return { data: notes, isLoading, error };
}

// Query for sent thank you notes (less reliable due to collection group queries)
export function useSentThankYouNotes(userId: string | undefined) {
  return useQuery({
    queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "sent", userId],
    queryFn: () => ThankYouNoteRepository.getSentNotes(userId!),
    enabled: !!userId,
  });
}

// Check if thank you has already been sent
export function useHasThankYouBeenSent(
  fromUserId: string | undefined,
  toUserId: string | undefined,
  itemId: string | undefined
) {
  return useQuery({
    queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "check", fromUserId, toUserId, itemId],
    queryFn: () => ThankYouNoteRepository.hasThankYouBeenSent(fromUserId!, toUserId!, itemId!),
    enabled: !!fromUserId && !!toUserId && !!itemId,
  });
}

// Mutation to create a thank you note
export function useCreateThankYouNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateThankYouNoteInput) =>
      ThankYouNoteRepository.createThankYouNote(input),
    onSuccess: (note) => {
      // Invalidate received notes for the recipient
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "received", note.toUserId],
      });
      // Invalidate sent notes for the sender
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "sent", note.fromUserId],
      });
      // Invalidate the check query
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.THANK_YOU_NOTES, "check", note.fromUserId, note.toUserId, note.itemId],
      });
    },
  });
}

// Count of unread thank you notes (for badge display)
export function useThankYouNotesCount(userId: string | undefined) {
  const { data: notes } = useReceivedThankYouNotes(userId);
  return notes?.length ?? 0;
}
