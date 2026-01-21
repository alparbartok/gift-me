import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  Linking,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import {
  Package,
  ExternalLink,
  Calendar,
  Edit2,
  Archive,
  ArchiveRestore,
  Trash2,
  Users,
  DollarSign,
  Gift,
} from "lucide-react-native";

import { colors } from "@/config/theme";
import { UnifiedWishlistRepository } from "@/src/data/repositories/UnifiedWishlistRepository";
import { ReservationRepository } from "@/src/data/repositories/ReservationRepository";
import { useMoneyGiftAggregate } from "@/src/presentation/hooks/useMoneyGifts";
import { useAuthStore } from "@/stores/authStore";
import { ReceivedRevealModal } from "@/src/presentation/components/ReceivedRevealModal";
import { ThankYouComposerModal } from "@/src/presentation/components/ThankYouComposerModal";
import type { WishlistItem, ItemStatus, Reservation } from "@/src/domain/entities";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

// Truncate title for header
function truncateTitle(title: string, maxLength: number = 24): string {
  if (title.length <= maxLength) return title;
  return title.substring(0, maxLength - 1).trim() + "…";
}

function StatusBadge({ status }: { status: ItemStatus }) {
  const config: Record<ItemStatus, { bg: string; text: string; label: string }> = {
    active: {
      bg: "bg-success/20",
      text: "text-success",
      label: "Active",
    },
    archived: {
      bg: "bg-neutral-200 dark:bg-neutral-700",
      text: "text-neutral-500 dark:text-neutral-400",
      label: "Archived",
    },
    purchased: {
      bg: "bg-gold-100 dark:bg-gold-900/30",
      text: "text-gold-600 dark:text-gold-400",
      label: "Purchased",
    },
    received: {
      bg: "bg-success/20",
      text: "text-success",
      label: "Received",
    },
  };

  const statusConfig = config[status] || config.active;
  const { bg, text, label } = statusConfig;

  return (
    <View className={`px-3 py-1 rounded-full ${bg}`}>
      <Text className={`font-body-medium text-xs ${text}`}>{label}</Text>
    </View>
  );
}

function formatPrice(priceHint: WishlistItem["priceHint"]) {
  if (!priceHint) return null;

  const symbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    RON: "lei ",
  };

  const symbol = symbols[priceHint.currency] || priceHint.currency + " ";

  if (priceHint.exactPrice) {
    return `${symbol}${priceHint.exactPrice.toFixed(2)}`;
  }
  if (priceHint.min && priceHint.max) {
    return `${symbol}${priceHint.min} - ${symbol}${priceHint.max}`;
  }
  if (priceHint.min) {
    return `From ${symbol}${priceHint.min}`;
  }
  if (priceHint.max) {
    return `Up to ${symbol}${priceHint.max}`;
  }
  return null;
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// Money Gift Progress Card (for owner view - aggregate only)
function MoneyGiftProgressCard({
  wishlistOwnerId,
  itemId,
  targetAmount,
  currency,
}: {
  wishlistOwnerId: string;
  itemId: string;
  targetAmount: number;
  currency: string;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const { data: aggregate, isLoading } = useMoneyGiftAggregate(wishlistOwnerId, itemId);

  const currencySymbol = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency;
  const totalContributed = aggregate?.totalAmount ?? 0;
  const contributorCount = aggregate?.contributorCount ?? 0;
  const percentage = targetAmount > 0 ? Math.min(100, Math.round((totalContributed / targetAmount) * 100)) : 0;
  const isComplete = targetAmount > 0 && totalContributed >= targetAmount;

  if (isLoading) {
    return (
      <View className="mt-4 rounded-xl border border-plum-200 dark:border-plum-800 bg-plum-50 dark:bg-plum-900/20 p-4">
        <ActivityIndicator size="small" color={colors.plum[500]} />
      </View>
    );
  }

  return (
    <View className="mt-4 rounded-xl border border-plum-200 dark:border-plum-800 bg-plum-50 dark:bg-plum-900/20 p-4">
      {/* Header */}
      <View className="flex-row items-center mb-3">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-800">
          <DollarSign size={16} color={colors.plum[500]} />
        </View>
        <Text className="ml-2 font-display-semibold text-base text-plum-700 dark:text-plum-300">
          Group Gift Progress
        </Text>
      </View>

      {/* Progress Bar */}
      <View className="mb-2 h-3 overflow-hidden rounded-full bg-plum-200 dark:bg-plum-800">
        <View
          className={`h-full rounded-full ${isComplete ? "bg-green-500" : "bg-plum-500"}`}
          style={{ width: `${percentage}%` }}
        />
      </View>

      {/* Stats */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-display-bold text-xl text-plum-600 dark:text-plum-400">
            {currencySymbol}{totalContributed.toFixed(0)}
          </Text>
          <Text className="font-body text-sm text-plum-500 dark:text-plum-400">
            of {currencySymbol}{targetAmount.toFixed(0)} goal
          </Text>
        </View>

        <View className="items-end">
          <View className="flex-row items-center">
            <Users size={14} color={isDark ? colors.plum[400] : colors.plum[500]} />
            <Text className="ml-1 font-display-semibold text-lg text-plum-600 dark:text-plum-400">
              {contributorCount}
            </Text>
          </View>
          <Text className="font-body text-sm text-plum-500 dark:text-plum-400">
            {contributorCount === 1 ? "contributor" : "contributors"}
          </Text>
        </View>
      </View>

      {/* Percentage badge */}
      <View className="mt-3 self-start">
        <View className={`rounded-full px-3 py-1 ${isComplete ? "bg-green-100 dark:bg-green-900/30" : "bg-plum-100 dark:bg-plum-800"}`}>
          <Text className={`font-body-medium text-xs ${isComplete ? "text-green-600 dark:text-green-400" : "text-plum-600 dark:text-plum-400"}`}>
            {isComplete ? "Fully Funded!" : `${percentage}% funded`}
          </Text>
        </View>
      </View>

      {/* Privacy note */}
      <Text className="mt-3 font-body text-xs text-plum-400 dark:text-plum-500 italic">
        Individual contributors are hidden to keep the surprise
      </Text>
    </View>
  );
}

interface GiverInfo {
  userId: string;
  displayName: string;
  photoURL: string | null;
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<WishlistItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMarkingReceived, setIsMarkingReceived] = useState(false);
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [giver, setGiver] = useState<GiverInfo | null>(null);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();
  const { firebaseUser } = useAuthStore();

  useEffect(() => {
    if (!id) return;

    const unsubscribe = UnifiedWishlistRepository.subscribeToItem(
      id,
      (updatedItem) => {
        setItem(updatedItem);
        setIsLoading(false);
      }
    );

    return () => unsubscribe?.();
  }, [id]);

  const handleEdit = () => {
    impact("light");
    router.push(`/(main)/(home)/edit/${id}`);
  };

  const handleLinkPress = async (url: string) => {
    impact("light");
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Error", "Cannot open this URL");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open link");
    }
  };

  const handleArchive = async () => {
    if (!item) return;

    const isArchived = item.status === "archived";
    const action = isArchived ? "restore" : "archive";

    Alert.alert(
      isArchived ? "Restore Item" : "Archive Item",
      isArchived
        ? "This item will be moved back to your active wishlist."
        : "This item will be moved to your archive.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isArchived ? "Restore" : "Archive",
          onPress: async () => {
            try {
              if (isArchived) {
                await UnifiedWishlistRepository.restoreItem(item.id);
              } else {
                await UnifiedWishlistRepository.archiveItem(item.id);
              }
              notification("success");
            } catch (error) {
              notification("error");
              Alert.alert("Error", `Failed to ${action} item`);
            }
          },
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Item",
      "Are you sure you want to permanently delete this item? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            try {
              await UnifiedWishlistRepository.deleteItem(id!);
              notification("success");
              router.back();
            } catch (error) {
              notification("error");
              Alert.alert("Error", "Failed to delete item");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleReceived = () => {
    if (!item || !firebaseUser) return;

    // Show confirmation dialog
    Alert.alert(
      "Mark as Received",
      `Did you receive "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, I received it!",
          onPress: async () => {
            impact("medium");
            setIsMarkingReceived(true);

            try {
              // Look up who reserved/contributed to this item
              const reservation = await ReservationRepository.getReservationForItem(
                firebaseUser.uid,
                item.id
              );

              if (reservation) {
                // We found who reserved this item
                setGiver({
                  userId: reservation.reservedBy,
                  displayName: reservation.reservedByName,
                  photoURL: reservation.reservedByPhotoURL,
                });
              }

              // Mark item as purchased
              await UnifiedWishlistRepository.markAsPurchased(item.id);
              notification("success");

              // Show the reveal modal
              setShowRevealModal(true);
            } catch (error) {
              console.error("Error marking as received:", error);
              notification("error");
              Alert.alert("Error", "Failed to mark item as received");
            } finally {
              setIsMarkingReceived(false);
            }
          },
        },
      ]
    );
  };

  const handleSendThankYou = () => {
    setShowRevealModal(false);
    if (giver) {
      setShowThankYouModal(true);
    }
  };

  const handleMaybeLater = () => {
    setShowRevealModal(false);
  };

  const handleThankYouSuccess = () => {
    setShowThankYouModal(false);
    setGiver(null);
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900">
        <ActivityIndicator size="large" color={colors.plum[500]} />
      </View>
    );
  }

  if (!item) {
    return (
      <View className="flex-1 items-center justify-center bg-warmWhite dark:bg-neutral-900 px-8">
        <Package size={64} color={colors.neutral[400]} />
        <Text className="mt-4 text-center font-display-semibold text-xl text-neutral-700 dark:text-neutral-300">
          Item not found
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

  const priceText = formatPrice(item.priceHint);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: truncateTitle(item.title),
          headerBackTitle: "Back",
          headerTintColor: colors.plum[500],
          headerTitleStyle: {
            fontFamily: "Nunito_600SemiBold",
            fontSize: 17,
            color: isDark ? colors.neutral[100] : colors.neutral[800],
          },
          headerStyle: {
            backgroundColor: isDark ? colors.neutral[800] : colors.cream,
          },
          headerRight: () => (
            <Pressable
              onPress={handleEdit}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 4,
              }}
            >
              <Edit2 size={18} color={colors.plum[500]} />
              <Text style={{
                marginLeft: 4,
                fontSize: 16,
                color: colors.plum[500],
                fontFamily: "DMSans_500Medium",
              }}>
                Edit
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView
        className="flex-1 bg-warmWhite dark:bg-neutral-900"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* Image */}
        {item.imageUrls.length > 0 ? (
          <Image
            source={{ uri: item.imageUrls[0] }}
            className="h-64 w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-40 items-center justify-center bg-neutral-100 dark:bg-neutral-800">
            <Package size={56} color={isDark ? colors.neutral[600] : colors.neutral[300]} />
          </View>
        )}

        <View className="px-4 pt-4">
          {/* Title & Status */}
          <View className="flex-row items-start justify-between">
            <Text className="flex-1 font-display-bold text-2xl text-neutral-800 dark:text-neutral-100">
              {item.title}
            </Text>
            <View className="ml-3">
              <StatusBadge status={item.status} />
            </View>
          </View>

          {/* Short Note */}
          {item.shortNote && (
            <Text className="mt-2 font-body text-base text-neutral-600 dark:text-neutral-400 italic">
              "{item.shortNote}"
            </Text>
          )}

          {/* Description */}
          {item.description && (
            <View className="mt-4">
              <View className="h-px bg-neutral-200 dark:bg-neutral-700 mb-4" />
              <Text className="font-body text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {item.description}
              </Text>
            </View>
          )}

          {/* Price */}
          {priceText && (
            <View className="mt-4 flex-row items-center">
              <Text className="font-display-semibold text-xl text-plum-600 dark:text-plum-400">
                {priceText}
              </Text>
              {item.priceHint?.currency && (
                <Text className="ml-2 font-body text-sm text-neutral-500">
                  {item.priceHint.currency}
                </Text>
              )}
            </View>
          )}

          {/* Money Gift Progress (owner view - aggregate only) */}
          {item.isMoneyGift && item.targetAmount && firebaseUser?.uid && (
            <MoneyGiftProgressCard
              wishlistOwnerId={firebaseUser.uid}
              itemId={item.id}
              targetAmount={item.targetAmount}
              currency={item.priceHint?.currency || "EUR"}
            />
          )}

          {/* External Links */}
          {item.externalLinks.length > 0 && (
            <View className="mt-4">
              <Text className="font-body-medium text-sm text-neutral-500 dark:text-neutral-400 mb-2">
                Links
              </Text>
              {item.externalLinks.map((link, index) => (
                <Pressable
                  key={index}
                  onPress={() => handleLinkPress(link)}
                  className="flex-row items-center py-2"
                >
                  <ExternalLink
                    size={18}
                    color={isDark ? colors.plum[400] : colors.plum[500]}
                  />
                  <Text
                    className="ml-2 flex-1 font-body text-sm text-plum-500 dark:text-plum-400"
                    numberOfLines={1}
                  >
                    {link}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Created Date */}
          <View className="mt-6 flex-row items-center">
            <Calendar size={16} color={colors.neutral[400]} />
            <Text className="ml-2 font-body text-sm text-neutral-400">
              Added {formatDate(item.createdAt)}
            </Text>
          </View>

          {/* I Received This Button */}
          {item.status === "active" && (
            <Pressable
              onPress={handleReceived}
              disabled={isMarkingReceived}
              className="mt-6 flex-row items-center justify-center rounded-xl bg-gold-500 py-4 active:bg-gold-600"
            >
              {isMarkingReceived ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <Gift size={22} color="white" />
                  <Text className="ml-2 font-display-semibold text-base text-white">
                    I Received This!
                  </Text>
                </>
              )}
            </Pressable>
          )}

          {/* Actions */}
          <View className="mt-4 flex-row gap-3">
            <Pressable
              onPress={handleArchive}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-neutral-300 dark:border-neutral-600 bg-cream dark:bg-neutral-800 py-3"
            >
              {item.status === "archived" ? (
                <>
                  <ArchiveRestore size={20} color={isDark ? colors.neutral[300] : colors.neutral[600]} />
                  <Text className="ml-2 font-body-medium text-neutral-700 dark:text-neutral-300">
                    Restore
                  </Text>
                </>
              ) : (
                <>
                  <Archive size={20} color={isDark ? colors.neutral[300] : colors.neutral[600]} />
                  <Text className="ml-2 font-body-medium text-neutral-700 dark:text-neutral-300">
                    Archive
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={handleDelete}
              disabled={isDeleting}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-error/10 py-3"
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Trash2 size={20} color={colors.error} />
                  <Text className="ml-2 font-body-medium text-error">Delete</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Received Reveal Modal */}
      <ReceivedRevealModal
        visible={showRevealModal}
        onClose={() => setShowRevealModal(false)}
        itemTitle={item?.title || ""}
        giver={giver}
        onSendThankYou={handleSendThankYou}
        onMaybeLater={handleMaybeLater}
      />

      {/* Thank You Composer Modal */}
      {giver && item && (
        <ThankYouComposerModal
          visible={showThankYouModal}
          onClose={() => setShowThankYouModal(false)}
          itemId={item.id}
          itemTitle={item.title}
          giver={giver}
          onSuccess={handleThankYouSuccess}
        />
      )}
    </>
  );
}
