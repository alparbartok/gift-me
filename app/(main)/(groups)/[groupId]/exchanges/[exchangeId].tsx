import { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  FlatList,
} from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Gift,
  Calendar,
  Users,
  Clock,
  DollarSign,
  UserPlus,
  UserMinus,
  Shuffle,
  Eye,
  CheckCircle,
  ListTodo,
  Crown,
  Settings,
  Trash2,
  PartyPopper,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { format, formatDistanceToNow, isPast, differenceInDays } from "date-fns";

import { colors } from "@/config/theme";
import { WishlistPickerModal } from "@/src/presentation/components/WishlistPickerModal";
import {
  useGiftExchangeRealtime,
  useJoinGiftExchange,
  useLeaveGiftExchange,
  useOpenSignup,
  useGenerateAssignments,
  useRevealAssignments,
  useCompleteExchange,
  useDeleteGiftExchange,
  useLinkWishlistToExchange,
  useMyAssignment,
  useIsParticipant,
  useCanManageExchange,
  useParticipantCount,
  useWishlists,
} from "@/src/presentation/hooks";
import { useAuthStore } from "@/stores/authStore";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { GroupRepository } from "@/src/data/repositories";
import type { Group, GiftExchange, GiftExchangeParticipant } from "@/src/domain/entities";
import { EXCHANGE_STATUS_CONFIG, CURRENCIES } from "@/src/domain/entities";

function ParticipantCard({
  participant,
  isCurrentUser,
}: {
  participant: GiftExchangeParticipant;
  isCurrentUser: boolean;
}) {
  return (
    <View className="mr-3 items-center">
      {participant.photoURL ? (
        <Image
          source={{ uri: participant.photoURL }}
          className="h-12 w-12 rounded-full"
        />
      ) : (
        <View className="h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
          <Text className="font-display-semibold text-lg text-plum-500">
            {participant.displayName?.charAt(0)?.toUpperCase() || "?"}
          </Text>
        </View>
      )}
      <Text
        className="mt-1 font-body text-xs text-neutral-600 dark:text-neutral-400"
        numberOfLines={1}
      >
        {isCurrentUser ? "You" : participant.displayName?.split(" ")[0] || "Unknown"}
      </Text>
    </View>
  );
}

function AssignmentReveal({
  assignment,
  exchange,
}: {
  assignment: GiftExchangeParticipant;
  exchange: GiftExchange;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const budget = exchange.budget;
  const currencySymbol = CURRENCIES.find((c) => c.code === budget?.currency)?.symbol || "$";

  return (
    <View className="mx-4 mb-4 rounded-2xl bg-gradient-to-br from-plum-500 to-plum-600 p-6">
      <View className="items-center">
        <View className="mb-3 h-10 w-10 items-center justify-center rounded-full bg-white/20">
          <Gift size={24} color="white" />
        </View>
        <Text className="font-display-semibold text-lg text-white/80">
          You're giving a gift to
        </Text>
        <View className="mt-4 items-center">
          {assignment.photoURL ? (
            <Image
              source={{ uri: assignment.photoURL }}
              className="h-20 w-20 rounded-full border-4 border-white/30"
            />
          ) : (
            <View className="h-20 w-20 items-center justify-center rounded-full border-4 border-white/30 bg-white/20">
              <Text className="font-display-bold text-3xl text-white">
                {assignment.displayName?.charAt(0)?.toUpperCase() || "?"}
              </Text>
            </View>
          )}
          <Text className="mt-3 font-display-bold text-2xl text-white">
            {assignment.displayName}
          </Text>
        </View>

        {budget && (
          <View className="mt-4 rounded-full bg-white/20 px-4 py-2">
            <Text className="font-body-medium text-sm text-white">
              Budget: {budget.min ? `${currencySymbol}${budget.min}` : "Any"} - {budget.max ? `${currencySymbol}${budget.max}` : "Any"}
            </Text>
          </View>
        )}

        {assignment.wishlistId && (
          <Pressable
            onPress={() => {
              // Navigate to view their wishlist
              Alert.alert("View Wishlist", "Wishlist viewing coming soon!");
            }}
            className="mt-4 flex-row items-center rounded-xl bg-white px-4 py-3"
          >
            <ListTodo size={18} color={colors.plum[500]} />
            <Text className="ml-2 font-body-semibold text-plum-500">
              View Their Wishlist
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function ExchangeDetailScreen() {
  const { groupId, exchangeId } = useLocalSearchParams<{
    groupId: string;
    exchangeId: string;
  }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { user, firebaseUser } = useAuthStore();
  const { impact, notification } = useHaptics();

  const [group, setGroup] = useState<Group | null>(null);
  const [showWishlistPicker, setShowWishlistPicker] = useState(false);
  const { data: exchange, isLoading } = useGiftExchangeRealtime(groupId, exchangeId);

  // Mutations
  const joinExchange = useJoinGiftExchange();
  const leaveExchange = useLeaveGiftExchange();
  const openSignup = useOpenSignup();
  const generateAssignments = useGenerateAssignments();
  const revealAssignments = useRevealAssignments();
  const completeExchange = useCompleteExchange();
  const deleteExchange = useDeleteGiftExchange();
  const linkWishlist = useLinkWishlistToExchange();

  // Derived state
  const myAssignment = useMyAssignment(exchange, firebaseUser?.uid);
  const isParticipant = useIsParticipant(exchange, firebaseUser?.uid);
  const participantCount = useParticipantCount(exchange);

  // Get user's wishlists for linking
  const { data: myWishlists } = useWishlists(firebaseUser?.uid);

  useEffect(() => {
    if (!groupId) return;
    const unsubscribe = GroupRepository.subscribeToGroup(groupId, setGroup);
    return () => unsubscribe?.();
  }, [groupId]);

  const isGroupAdmin = group
    ? group.members[firebaseUser?.uid || ""]?.role === "owner" ||
      group.members[firebaseUser?.uid || ""]?.role === "admin"
    : false;

  const canManage = useCanManageExchange(exchange, firebaseUser?.uid, isGroupAdmin);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  if (!exchange) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 px-8">
        <Gift size={64} color={colors.neutral[400]} />
        <Text className="mt-4 text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
          Exchange not found
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-xl bg-plum-500 px-6 py-3"
        >
          <Text className="font-body-medium text-white">Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const statusConfig = EXCHANGE_STATUS_CONFIG[exchange.status];
  const participants = Object.values(exchange.participants);
  const myParticipant = exchange.participants[firebaseUser?.uid || ""];
  const deadlinePassed = exchange.signupDeadline && isPast(exchange.signupDeadline);
  const budget = exchange.budget;
  const currencySymbol = CURRENCIES.find((c) => c.code === budget?.currency)?.symbol || "$";

  // Actions
  const handleJoin = async () => {
    if (!groupId || !exchangeId || !firebaseUser || !user) return;
    impact("medium");
    try {
      await joinExchange.mutateAsync({
        groupId,
        exchangeId,
        input: {
          userId: firebaseUser.uid,
          displayName: user.displayName || "Unknown",
          photoURL: user.photoURL,
          wishlistId: null,
        },
      });
      notification("success");
    } catch (error) {
      notification("error");
      Alert.alert("Error", "Failed to join exchange.");
    }
  };

  const handleLeave = () => {
    Alert.alert("Leave Exchange", "Are you sure you want to leave this exchange?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: async () => {
          if (!groupId || !exchangeId || !firebaseUser) return;
          impact("medium");
          try {
            await leaveExchange.mutateAsync({
              groupId,
              exchangeId,
              userId: firebaseUser.uid,
            });
            notification("success");
          } catch (error) {
            notification("error");
            Alert.alert("Error", "Failed to leave exchange.");
          }
        },
      },
    ]);
  };

  const handleOpenSignup = async () => {
    if (!groupId || !exchangeId) return;
    impact("medium");
    try {
      await openSignup.mutateAsync({ groupId, exchangeId });
      notification("success");
      Alert.alert("Success", "Signups are now open! Group members can join.");
    } catch (error) {
      notification("error");
      Alert.alert("Error", "Failed to open signups.");
    }
  };

  const handleDrawNames = () => {
    if (participantCount < 2) {
      Alert.alert("Not Enough Participants", "You need at least 2 participants to draw names.");
      return;
    }

    Alert.alert(
      "Draw Names",
      `This will randomly assign gift recipients to all ${participantCount} participants. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Draw Names",
          onPress: async () => {
            if (!groupId || !exchangeId) return;
            impact("heavy");
            try {
              await generateAssignments.mutateAsync({ groupId, exchangeId });
              notification("success");
            } catch (error) {
              notification("error");
              Alert.alert("Error", "Failed to generate assignments.");
            }
          },
        },
      ]
    );
  };

  const handleReveal = () => {
    Alert.alert(
      "Reveal Assignments",
      "This will reveal all assignments to participants. They will see who they're giving to.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reveal",
          onPress: async () => {
            if (!groupId || !exchangeId) return;
            impact("medium");
            try {
              await revealAssignments.mutateAsync({ groupId, exchangeId });
              notification("success");
            } catch (error) {
              notification("error");
              Alert.alert("Error", "Failed to reveal assignments.");
            }
          },
        },
      ]
    );
  };

  const handleComplete = () => {
    Alert.alert(
      "Complete Exchange",
      "Mark this exchange as complete? This is typically done after gifts have been exchanged.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Complete",
          onPress: async () => {
            if (!groupId || !exchangeId) return;
            impact("medium");
            try {
              await completeExchange.mutateAsync({ groupId, exchangeId });
              notification("success");
            } catch (error) {
              notification("error");
              Alert.alert("Error", "Failed to complete exchange.");
            }
          },
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Exchange",
      "Are you sure you want to delete this exchange? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!groupId || !exchangeId) return;
            impact("heavy");
            try {
              await deleteExchange.mutateAsync({ groupId, exchangeId });
              notification("success");
              router.back();
            } catch (error) {
              notification("error");
              Alert.alert("Error", "Failed to delete exchange.");
            }
          },
        },
      ]
    );
  };

  const handleLinkWishlist = () => {
    setShowWishlistPicker(true);
  };

  const handleSelectWishlist = async (wishlistId: string) => {
    if (!groupId || !exchangeId || !firebaseUser) return;

    impact("light");
    setShowWishlistPicker(false);

    try {
      await linkWishlist.mutateAsync({
        groupId,
        exchangeId,
        userId: firebaseUser.uid,
        wishlistId,
      });
      notification("success");
    } catch (error) {
      notification("error");
      Alert.alert("Error", "Failed to link wishlist.");
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: exchange.name,
          headerBackTitle: "Exchanges",
          headerRight: () =>
            canManage && exchange.status === "draft" ? (
              <Pressable
                onPress={handleDelete}
                className="rounded-lg p-2 active:bg-neutral-100 dark:active:bg-neutral-700"
              >
                <Trash2 size={20} color={colors.red[500]} />
              </Pressable>
            ) : null,
        }}
      />

      <SafeAreaView className="flex-1 bg-warmWhite dark:bg-neutral-900" edges={[]}>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Assignment Reveal - Only show when revealed and user has assignment */}
          {(exchange.status === "revealed" || exchange.status === "completed") &&
            myAssignment && <AssignmentReveal assignment={myAssignment} exchange={exchange} />}

          {/* Status Banner */}
          <View
            className="mx-4 mt-4 rounded-xl p-4"
            style={{ backgroundColor: statusConfig.bgColor }}
          >
            <View className="flex-row items-center">
              {exchange.status === "draft" && <Settings size={20} color={statusConfig.color} />}
              {exchange.status === "signup" && <UserPlus size={20} color={statusConfig.color} />}
              {exchange.status === "assigned" && <Shuffle size={20} color={statusConfig.color} />}
              {exchange.status === "revealed" && <Eye size={20} color={statusConfig.color} />}
              {exchange.status === "completed" && <CheckCircle size={20} color={statusConfig.color} />}
              <Text
                className="ml-2 font-display-semibold text-base"
                style={{ color: statusConfig.color }}
              >
                {statusConfig.label}
              </Text>
            </View>
            <Text
              className="mt-1 font-body text-sm"
              style={{ color: statusConfig.color, opacity: 0.8 }}
            >
              {exchange.status === "draft" && "Exchange created. Open signups when ready."}
              {exchange.status === "signup" && "Group members can join now!"}
              {exchange.status === "assigned" && "Names have been drawn. Waiting for reveal."}
              {exchange.status === "revealed" && "Assignments revealed! Time to get gifting!"}
              {exchange.status === "completed" && "This exchange has been completed."}
            </Text>
          </View>

          {/* Exchange Info */}
          <View className="mx-4 mt-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4">
            {exchange.description && (
              <Text className="mb-3 font-body text-sm text-neutral-600 dark:text-neutral-400">
                {exchange.description}
              </Text>
            )}

            <View className="space-y-2">
              <View className="flex-row items-center">
                <Calendar size={16} color={colors.neutral[500]} />
                <Text className="ml-2 font-body text-sm text-neutral-600 dark:text-neutral-400">
                  Event: {format(exchange.eventDate, "EEEE, MMMM d, yyyy")}
                </Text>
              </View>

              {exchange.signupDeadline && (
                <View className="flex-row items-center">
                  <Clock size={16} color={deadlinePassed ? colors.red[500] : colors.neutral[500]} />
                  <Text
                    className={`ml-2 font-body text-sm ${
                      deadlinePassed
                        ? "text-red-500"
                        : "text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    Signup deadline: {format(exchange.signupDeadline, "MMM d")}
                    {!deadlinePassed && ` (${formatDistanceToNow(exchange.signupDeadline)} left)`}
                  </Text>
                </View>
              )}

              {budget && (
                <View className="flex-row items-center">
                  <DollarSign size={16} color={colors.neutral[500]} />
                  <Text className="ml-2 font-body text-sm text-neutral-600 dark:text-neutral-400">
                    Budget: {budget.min ? `${currencySymbol}${budget.min}` : "Any"} -{" "}
                    {budget.max ? `${currencySymbol}${budget.max}` : "Any"}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Participants */}
          <View className="mt-4 px-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="font-display-semibold text-base text-neutral-800 dark:text-neutral-100">
                Participants ({participantCount})
              </Text>
            </View>

            {participants.length === 0 ? (
              <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
                No participants yet. Be the first to join!
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {participants.map((p) => (
                  <ParticipantCard
                    key={p.userId}
                    participant={p}
                    isCurrentUser={p.userId === firebaseUser?.uid}
                  />
                ))}
              </ScrollView>
            )}
          </View>

          {/* Actions based on status */}
          <View className="mt-6 px-4 pb-8">
            {/* Draft Status - Admin Actions */}
            {exchange.status === "draft" && canManage && (
              <Pressable
                onPress={handleOpenSignup}
                disabled={openSignup.isPending}
                className="mb-3 flex-row items-center justify-center rounded-xl bg-green-500 py-4 active:bg-green-600"
              >
                {openSignup.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <UserPlus size={20} color="white" />
                    <Text className="ml-2 font-body-semibold text-base text-white">
                      Open Signups
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {/* Signup Status - Join/Leave/Link Wishlist */}
            {exchange.status === "signup" && (
              <>
                {!isParticipant ? (
                  <Pressable
                    onPress={handleJoin}
                    disabled={joinExchange.isPending || deadlinePassed}
                    className={`mb-3 flex-row items-center justify-center rounded-xl py-4 ${
                      deadlinePassed
                        ? "bg-neutral-300 dark:bg-neutral-700"
                        : "bg-plum-500 active:bg-plum-600"
                    }`}
                  >
                    {joinExchange.isPending ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <>
                        <UserPlus size={20} color="white" />
                        <Text className="ml-2 font-body-semibold text-base text-white">
                          {deadlinePassed ? "Signup Closed" : "Join Exchange"}
                        </Text>
                      </>
                    )}
                  </Pressable>
                ) : (
                  <>
                    {/* Link Wishlist */}
                    <Pressable
                      onPress={handleLinkWishlist}
                      className="mb-3 flex-row items-center justify-center rounded-xl border-2 border-plum-500 py-4 active:bg-plum-50 dark:active:bg-plum-900/20"
                    >
                      <ListTodo size={20} color={colors.plum[500]} />
                      <Text className="ml-2 font-body-semibold text-base text-plum-500">
                        {myParticipant?.wishlistId ? "Change Linked Wishlist" : "Link My Wishlist"}
                      </Text>
                    </Pressable>

                    {/* Leave */}
                    <Pressable
                      onPress={handleLeave}
                      disabled={leaveExchange.isPending}
                      className="flex-row items-center justify-center rounded-xl bg-neutral-200 dark:bg-neutral-700 py-4 active:bg-neutral-300 dark:active:bg-neutral-600"
                    >
                      <UserMinus size={20} color={colors.neutral[600]} />
                      <Text className="ml-2 font-body-semibold text-base text-neutral-600 dark:text-neutral-400">
                        Leave Exchange
                      </Text>
                    </Pressable>
                  </>
                )}

                {/* Admin: Draw Names */}
                {canManage && (
                  <Pressable
                    onPress={handleDrawNames}
                    disabled={generateAssignments.isPending || participantCount < 2}
                    className={`mt-3 flex-row items-center justify-center rounded-xl py-4 ${
                      participantCount < 2
                        ? "bg-neutral-300 dark:bg-neutral-700"
                        : "bg-purple-500 active:bg-purple-600"
                    }`}
                  >
                    {generateAssignments.isPending ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <>
                        <Shuffle size={20} color="white" />
                        <Text className="ml-2 font-body-semibold text-base text-white">
                          Draw Names
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}
              </>
            )}

            {/* Assigned Status - Admin: Reveal */}
            {exchange.status === "assigned" && canManage && (
              <Pressable
                onPress={handleReveal}
                disabled={revealAssignments.isPending}
                className="flex-row items-center justify-center rounded-xl bg-blue-500 py-4 active:bg-blue-600"
              >
                {revealAssignments.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Eye size={20} color="white" />
                    <Text className="ml-2 font-body-semibold text-base text-white">
                      Reveal Assignments
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {/* Revealed Status - Admin: Mark Complete */}
            {exchange.status === "revealed" && canManage && (
              <Pressable
                onPress={handleComplete}
                disabled={completeExchange.isPending}
                className="flex-row items-center justify-center rounded-xl bg-green-500 py-4 active:bg-green-600"
              >
                {completeExchange.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <CheckCircle size={20} color="white" />
                    <Text className="ml-2 font-body-semibold text-base text-white">
                      Mark as Complete
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {/* Completed Status */}
            {exchange.status === "completed" && (
              <View className="items-center rounded-xl bg-green-50 dark:bg-green-900/20 py-6">
                <PartyPopper size={32} color={colors.green[500]} />
                <Text className="mt-2 font-display-semibold text-lg text-green-700 dark:text-green-400">
                  Exchange Complete!
                </Text>
                <Text className="mt-1 font-body text-sm text-green-600 dark:text-green-500">
                  Hope everyone enjoyed their gifts!
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Wishlist Picker Modal */}
      <WishlistPickerModal
        visible={showWishlistPicker}
        onClose={() => setShowWishlistPicker(false)}
        onSelect={handleSelectWishlist}
        wishlists={myWishlists || []}
        selectedWishlistId={myParticipant?.wishlistId}
        isLoading={!myWishlists}
      />
    </>
  );
}
