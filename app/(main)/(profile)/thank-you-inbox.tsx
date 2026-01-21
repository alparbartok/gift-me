import { View, Text, ScrollView, RefreshControl, Pressable, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import { ArrowLeft, Heart, User as UserIcon } from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";

import { useAuthStore } from "@/stores/authStore";
import { useReceivedThankYouNotesRealtime } from "@/src/presentation/hooks/useThankYouNotes";
import { colors } from "@/config/theme";
import { REACTION_EMOJIS } from "@/src/domain/entities/ThankYouNote";
import type { ThankYouNote } from "@/src/domain/entities";

interface ThankYouCardProps {
  note: ThankYouNote;
}

function ThankYouCard({ note }: ThankYouCardProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const timeAgo = formatDistanceToNow(note.createdAt, { addSuffix: true });

  return (
    <View className="mb-3 rounded-2xl bg-cream p-4 dark:bg-neutral-800">
      {/* Header with sender info */}
      <View className="mb-3 flex-row items-center">
        {note.fromUserPhotoURL ? (
          <Image
            source={{ uri: note.fromUserPhotoURL }}
            className="h-12 w-12 rounded-full"
          />
        ) : (
          <View className="h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
            <UserIcon size={24} color={colors.plum[500]} />
          </View>
        )}
        <View className="ml-3 flex-1">
          <Text className="font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
            {note.fromUserName}
          </Text>
          <Text className="font-body text-xs text-neutral-500 dark:text-neutral-400">
            {timeAgo}
          </Text>
        </View>
        {note.reaction && (
          <Text className="text-2xl">{REACTION_EMOJIS[note.reaction]}</Text>
        )}
      </View>

      {/* Item reference */}
      <View className="mb-3 rounded-lg bg-neutral-100 px-3 py-2 dark:bg-neutral-700">
        <Text className="font-body text-xs text-neutral-500 dark:text-neutral-400">
          for
        </Text>
        <Text
          className="font-body-medium text-sm text-neutral-700 dark:text-neutral-300"
          numberOfLines={1}
        >
          {note.itemTitle}
        </Text>
      </View>

      {/* Message */}
      {note.message && (
        <Text className="font-body text-base text-neutral-700 dark:text-neutral-300">
          "{note.message}"
        </Text>
      )}

      {/* Image */}
      {note.imageUrl && (
        <Image
          source={{ uri: note.imageUrl }}
          className="mt-3 h-48 w-full rounded-xl"
          resizeMode="cover"
        />
      )}
    </View>
  );
}

function EmptyState() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-plum-50 dark:bg-plum-900/20">
        <Heart size={40} color={colors.plum[400]} />
      </View>
      <Text className="mb-2 text-center font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
        No Thank Yous Yet
      </Text>
      <Text className="text-center font-body text-base text-neutral-500 dark:text-neutral-400">
        When friends thank you for gifts, their messages will appear here.
      </Text>
    </View>
  );
}

export default function ThankYouInboxScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();

  const {
    data: notes,
    isLoading,
    refetch,
  } = useReceivedThankYouNotesRealtime(firebaseUser?.uid || "");

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(main)/(profile)");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center border-b border-neutral-100 px-4 py-4 dark:border-neutral-800">
        <Pressable
          onPress={handleGoBack}
          className="mr-4 h-10 w-10 items-center justify-center rounded-full bg-cream dark:bg-neutral-800"
        >
          <ArrowLeft size={20} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
        </Pressable>
        <Text className="flex-1 font-display-semibold text-xl text-neutral-800 dark:text-neutral-100">
          Thank You Notes
        </Text>
      </View>

      {/* Content */}
      {notes && notes.length > 0 ? (
        <ScrollView
          className="flex-1 px-4 pt-4"
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              tintColor={colors.plum[500]}
            />
          }
        >
          {notes.map((note) => (
            <ThankYouCard key={note.id} note={note} />
          ))}
          <View className="h-8" />
        </ScrollView>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <Text className="font-body text-base text-neutral-500 dark:text-neutral-400">
            Loading...
          </Text>
        </View>
      ) : (
        <EmptyState />
      )}
    </SafeAreaView>
  );
}
