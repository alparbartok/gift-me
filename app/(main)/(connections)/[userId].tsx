import { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Package,
  Gift,
  Check,
  ShoppingBag,
  DollarSign,
  Users,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";

import { colors } from "@/config/theme";
import { useUser } from "@/src/presentation/hooks/useUser";
import { useUserWishlist } from "@/src/presentation/hooks/useWishlist";
import {
  useReservationsSubscription,
  useCreateReservation,
  useCancelReservation,
  useMarkAsPurchased,
} from "@/src/presentation/hooks/useReservations";
import {
  useContributionsForItem,
  useMoneyGiftProgress,
} from "@/src/presentation/hooks/useMoneyGifts";
import { useAuthStore } from "@/stores/authStore";
import { ContributionModal } from "@/src/presentation/components/ContributionModal";
import type { WishlistItem, Reservation, MoneyGift } from "@/src/domain/entities";

// Money Gift Item Card with contribution capability
function MoneyGiftItemCard({
  item,
  wishlistOwnerId,
  currentUserId,
  onContribute,
}: {
  item: WishlistItem;
  wishlistOwnerId: string;
  currentUserId: string;
  onContribute: (item: WishlistItem, myContribution: MoneyGift | null) => void;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const currency = item.priceHint?.currency || "EUR";
  const currencySymbol = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency;

  // Get progress for this money gift
  const progress = useMoneyGiftProgress(wishlistOwnerId, item.id, item.targetAmount);

  // Get all contributions to find my contribution
  const { data: contributions = [] } = useContributionsForItem(wishlistOwnerId, item.id);
  const myContribution = contributions.find((c) => c.contributorId === currentUserId);

  const handlePress = () => {
    onContribute(item, myContribution || null);
  };

  return (
    <Pressable
      onPress={handlePress}
      className="mb-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4 active:bg-neutral-50 dark:active:bg-neutral-700"
    >
      <View className="flex-row items-start">
        {/* Item Image or Placeholder */}
        <View className="mr-3 h-16 w-16 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
          {item.imageUrls && item.imageUrls.length > 0 ? (
            <Image
              source={{ uri: item.imageUrls[0] }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Package
              size={28}
              color={isDark ? colors.neutral[500] : colors.neutral[400]}
            />
          )}
        </View>

        {/* Item Details */}
        <View className="flex-1">
          <Text className="mb-1 text-lg font-semibold text-neutral-800 dark:text-neutral-100">
            {item.title}
          </Text>
          {item.shortNote && (
            <Text
              className="text-sm text-neutral-500 dark:text-neutral-400"
              numberOfLines={1}
            >
              {item.shortNote}
            </Text>
          )}

          {/* Progress Bar */}
          <View className="mt-2">
            <View className="mb-1 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-600">
              <View
                className={`h-full rounded-full ${progress.isComplete ? "bg-green-500" : "bg-plum-500"}`}
                style={{ width: `${progress.percentage}%` }}
              />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                {currencySymbol}
                {progress.totalContributed.toFixed(0)} of {currencySymbol}
                {progress.targetAmount.toFixed(0)}
              </Text>
              <View className="flex-row items-center">
                <Users size={10} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                <Text className="ml-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {progress.contributorCount}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Contribution Status / Action */}
        <View className="ml-2">
          {progress.isComplete ? (
            <View className="flex-row items-center rounded-full bg-green-100 dark:bg-green-900/30 px-3 py-1">
              <Check size={12} color={isDark ? "#4ade80" : "#16a34a"} />
              <Text className="ml-1 text-xs font-medium text-green-600 dark:text-green-400">
                Funded
              </Text>
            </View>
          ) : myContribution ? (
            <Pressable
              onPress={handlePress}
              className="items-end"
            >
              <View className="flex-row items-center rounded-full bg-green-100 dark:bg-green-900/30 px-3 py-1">
                <DollarSign size={12} color={isDark ? "#4ade80" : "#16a34a"} />
                <Text className="ml-1 text-xs font-medium text-green-600 dark:text-green-400">
                  {currencySymbol}
                  {myContribution.amount.toFixed(0)}
                </Text>
              </View>
              <Text className="mt-1 text-[10px] text-neutral-400 dark:text-neutral-500">
                Tap to edit
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handlePress}
              className="rounded-full bg-plum-100 dark:bg-plum-900/30 px-3 py-1 active:bg-plum-200 dark:active:bg-plum-800/50"
            >
              <Text className="text-xs font-medium text-plum-600 dark:text-plum-400">
                Contribute
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// Regular Wishlist item card with reservation capability
function FriendWishlistItemCard({
  item,
  reservation,
  currentUserId,
  onReserve,
  onRelease,
  onMarkPurchased,
  isReserving,
}: {
  item: WishlistItem;
  reservation: Reservation | null;
  currentUserId: string;
  onReserve: () => void;
  onRelease: () => void;
  onMarkPurchased: () => void;
  isReserving: boolean;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const isReserved = !!reservation && reservation.status !== "cancelled";
  const isReservedByMe = reservation?.reservedBy === currentUserId;
  const isPurchased = reservation?.status === "purchased";

  const handlePress = () => {
    if (isReservedByMe && !isPurchased) {
      Alert.alert(
        "Reservation Options",
        "What would you like to do with this reservation?",
        [
          {
            text: "Mark as Purchased",
            onPress: onMarkPurchased,
          },
          {
            text: "Release Reservation",
            style: "destructive",
            onPress: () => {
              Alert.alert(
                "Release Reservation",
                "Are you sure you want to release this item? Someone else might reserve it.",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Release", style: "destructive", onPress: onRelease },
                ]
              );
            },
          },
          { text: "Cancel", style: "cancel" },
        ]
      );
    }
  };

  // Format price display
  const formatPrice = () => {
    if (!item.priceHint) return null;
    const { exactPrice, min, max, currency } = item.priceHint;
    const symbol = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency;

    if (exactPrice) return `${symbol}${exactPrice}`;
    if (min && max) return `${symbol}${min} - ${symbol}${max}`;
    if (min) return `From ${symbol}${min}`;
    if (max) return `Up to ${symbol}${max}`;
    return null;
  };

  return (
    <Pressable
      onPress={isReservedByMe ? handlePress : undefined}
      className="mb-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 p-4 active:bg-neutral-50 dark:active:bg-neutral-700"
    >
      <View className="flex-row items-start">
        {/* Item Image or Placeholder */}
        <View className="mr-3 h-16 w-16 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
          {item.imageUrls && item.imageUrls.length > 0 ? (
            <Image
              source={{ uri: item.imageUrls[0] }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Package
              size={28}
              color={isDark ? colors.neutral[500] : colors.neutral[400]}
            />
          )}
        </View>

        {/* Item Details */}
        <View className="flex-1">
          <Text className="mb-1 text-lg font-semibold text-neutral-800 dark:text-neutral-100">
            {item.title}
          </Text>
          {item.shortNote && (
            <Text
              className="text-sm text-neutral-500 dark:text-neutral-400"
              numberOfLines={2}
            >
              {item.shortNote}
            </Text>
          )}
          {formatPrice() && (
            <Text className="mt-1 text-sm font-medium text-plum-500 dark:text-plum-400">
              {formatPrice()}
            </Text>
          )}
        </View>

        {/* Reservation Status / Action */}
        <View className="ml-2">
          {isReserving ? (
            <View className="rounded-full bg-neutral-100 dark:bg-neutral-700 px-3 py-1">
              <ActivityIndicator size="small" color={colors.plum[500]} />
            </View>
          ) : isPurchased ? (
            <View className="flex-row items-center rounded-full bg-green-100 dark:bg-green-900/30 px-3 py-1">
              <Check size={12} color={isDark ? colors.neutral[100] : "#16a34a"} />
              <Text className="ml-1 text-xs font-medium text-green-600 dark:text-green-400">
                Purchased
              </Text>
            </View>
          ) : isReservedByMe ? (
            <Pressable
              onPress={handlePress}
              className="flex-row items-center rounded-full bg-green-100 dark:bg-green-900/30 px-3 py-1"
            >
              <ShoppingBag size={12} color={isDark ? "#4ade80" : "#16a34a"} />
              <Text className="ml-1 text-xs font-medium text-green-600 dark:text-green-400">
                You're getting this
              </Text>
            </Pressable>
          ) : isReserved ? (
            <View className="rounded-full bg-neutral-100 dark:bg-neutral-700 px-3 py-1">
              <Text className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Reserved
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={onReserve}
              className="rounded-full bg-plum-100 dark:bg-plum-900/30 px-3 py-1 active:bg-plum-200 dark:active:bg-plum-800/50"
            >
              <Text className="text-xs font-medium text-plum-600 dark:text-plum-400">
                Reserve
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export default function FriendWishlistScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { firebaseUser } = useAuthStore();

  // Track which item is being reserved (for loading state)
  const [reservingItemId, setReservingItemId] = useState<string | null>(null);

  // Contribution modal state
  const [contributionModalVisible, setContributionModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<WishlistItem | null>(null);
  const [selectedContribution, setSelectedContribution] = useState<MoneyGift | null>(null);

  // Get progress for selected money gift item (for modal)
  const selectedItemProgress = useMoneyGiftProgress(
    userId,
    selectedItem?.id,
    selectedItem?.targetAmount ?? null
  );

  // Fetch friend's profile
  const { data: friend, isLoading: isLoadingFriend } = useUser(userId);

  // Fetch friend's wishlist items
  const { data: wishlistItems = [], isLoading: isLoadingItems } =
    useUserWishlist(userId);

  // Subscribe to reservations (real-time)
  const { reservations, isLoading: isLoadingReservations } =
    useReservationsSubscription(userId);

  // Mutation hooks
  const createReservation = useCreateReservation();
  const cancelReservation = useCancelReservation();
  const markAsPurchased = useMarkAsPurchased();

  // Build reservation lookup map for O(1) access
  const reservationByItemId = useMemo(() => {
    const map: Record<string, Reservation> = {};
    reservations.forEach((r) => {
      if (r.status !== "cancelled") {
        map[r.itemId] = r;
      }
    });
    return map;
  }, [reservations]);

  // Handlers
  const handleReserve = useCallback(
    async (itemId: string) => {
      if (!userId) return;

      setReservingItemId(itemId);
      try {
        await createReservation.mutateAsync({
          wishlistOwnerId: userId,
          itemId,
        });
      } catch (error) {
        Alert.alert("Error", "Failed to reserve item. Please try again.");
      } finally {
        setReservingItemId(null);
      }
    },
    [userId, createReservation]
  );

  const handleRelease = useCallback(
    async (itemId: string) => {
      if (!userId) return;

      try {
        await cancelReservation.mutateAsync({
          wishlistOwnerId: userId,
          itemId,
        });
      } catch (error) {
        Alert.alert("Error", "Failed to release reservation. Please try again.");
      }
    },
    [userId, cancelReservation]
  );

  const handleMarkPurchased = useCallback(
    async (itemId: string) => {
      if (!userId) return;

      try {
        await markAsPurchased.mutateAsync({
          wishlistOwnerId: userId,
          itemId,
        });
      } catch (error) {
        Alert.alert("Error", "Failed to mark as purchased. Please try again.");
      }
    },
    [userId, markAsPurchased]
  );

  const handleContribute = useCallback(
    (item: WishlistItem, myContribution: MoneyGift | null) => {
      setSelectedItem(item);
      setSelectedContribution(myContribution);
      setContributionModalVisible(true);
    },
    []
  );

  const handleCloseContributionModal = useCallback(() => {
    setContributionModalVisible(false);
    setSelectedItem(null);
    setSelectedContribution(null);
  }, []);

  // Loading state
  const isLoading = isLoadingFriend || isLoadingItems || isLoadingReservations;

  if (isLoading) {
    return (
      <SafeAreaView
        className="flex-1 bg-warmWhite dark:bg-neutral-900 items-center justify-center"
        edges={["top"]}
      >
        <ActivityIndicator size="large" color={colors.plum[500]} />
        <Text className="mt-4 text-neutral-500 dark:text-neutral-400">
          Loading wishlist...
        </Text>
      </SafeAreaView>
    );
  }

  if (!friend) {
    return (
      <SafeAreaView
        className="flex-1 bg-warmWhite dark:bg-neutral-900 items-center justify-center"
        edges={["top"]}
      >
        <Text className="text-neutral-500 dark:text-neutral-400">
          User not found
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-4 rounded-full bg-plum-500 px-6 py-2"
        >
          <Text className="text-white font-medium">Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-warmWhite dark:bg-neutral-900"
      edges={["top"]}
    >
      {/* Header */}
      <View className="flex-row items-center bg-cream dark:bg-neutral-800 px-4 py-4">
        <Pressable
          onPress={() => router.back()}
          className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
        >
          <ArrowLeft
            size={24}
            color={isDark ? colors.neutral[300] : colors.neutral[700]}
          />
        </Pressable>

        {/* Friend Avatar */}
        {friend.photoURL ? (
          <Image
            source={{ uri: friend.photoURL }}
            className="mr-3 h-10 w-10 rounded-full"
          />
        ) : (
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
            <Text className="text-lg font-bold text-plum-500">
              {friend.displayName?.charAt(0)?.toUpperCase() || "?"}
            </Text>
          </View>
        )}

        <View className="flex-1">
          <Text className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
            {friend.displayName}'s Wishlist
          </Text>
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            {wishlistItems.length}{" "}
            {wishlistItems.length === 1 ? "item" : "items"}
          </Text>
        </View>
      </View>

      {/* Content */}
      {wishlistItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-gray-100 dark:bg-neutral-800">
            <Gift
              size={48}
              color={isDark ? colors.neutral[500] : colors.neutral[400]}
            />
          </View>
          <Text className="mb-2 text-center text-xl font-bold text-neutral-800 dark:text-neutral-100">
            No items yet
          </Text>
          <Text className="text-center text-base text-neutral-500 dark:text-neutral-400">
            {friend.displayName} hasn't added any items to their wishlist yet.
          </Text>
        </View>
      ) : (
        <FlatList
          data={wishlistItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            item.isMoneyGift && item.targetAmount ? (
              <MoneyGiftItemCard
                item={item}
                wishlistOwnerId={userId || ""}
                currentUserId={firebaseUser?.uid || ""}
                onContribute={handleContribute}
              />
            ) : (
              <FriendWishlistItemCard
                item={item}
                reservation={reservationByItemId[item.id] || null}
                currentUserId={firebaseUser?.uid || ""}
                onReserve={() => handleReserve(item.id)}
                onRelease={() => handleRelease(item.id)}
                onMarkPurchased={() => handleMarkPurchased(item.id)}
                isReserving={reservingItemId === item.id}
              />
            )
          }
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Contribution Modal */}
      {selectedItem && (
        <ContributionModal
          visible={contributionModalVisible}
          onClose={handleCloseContributionModal}
          itemTitle={selectedItem.title}
          wishlistOwnerId={userId || ""}
          itemId={selectedItem.id}
          targetAmount={selectedItem.targetAmount || 0}
          currency={selectedItem.priceHint?.currency || "EUR"}
          existingContribution={selectedContribution}
          currentProgress={{
            totalContributed: selectedItemProgress.totalContributed,
            percentage: selectedItemProgress.percentage,
            remaining: selectedItemProgress.remaining,
          }}
          defaultAmount={selectedItem.priceHint?.exactPrice}
        />
      )}
    </SafeAreaView>
  );
}
