import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
  Alert,
  Image,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Gift, Package, Settings, Check, Users } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import Animated, { FadeInUp } from "react-native-reanimated";

import { useAuthStore } from "@/stores/authStore";
import { colors } from "@/config/theme";
import { AnimatedCard, SwipeableRow, SwipeableProvider } from "@/src/presentation/components/ui";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";
import { GuestBanner } from "@/src/presentation/components/GuestBanner";
import { UnifiedWishlistRepository } from "@/src/data/repositories/UnifiedWishlistRepository";
import { ReservationRepository } from "@/src/data/repositories/ReservationRepository";
import { WishlistSettingsSheet } from "@/src/presentation/components/WishlistSettingsSheet";
import { EventCountdownBadge } from "@/src/presentation/components/EventCountdownBadge";
import { ReceivedRevealModal } from "@/src/presentation/components/ReceivedRevealModal";
import { ThankYouComposerModal } from "@/src/presentation/components/ThankYouComposerModal";
import type { WishlistItem, Wishlist } from "@/src/domain/entities";

// Format price for display
function formatPrice(priceHint: WishlistItem["priceHint"]) {
  if (!priceHint?.exactPrice) return null;

  const symbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    RON: "",
  };

  const symbol = symbols[priceHint.currency] || "";
  const suffix = priceHint.currency === "RON" ? " lei" : "";

  return `${symbol}${priceHint.exactPrice}${suffix}`;
}

// Wishlist item card with animations
function WishlistItemCard({
  item,
  index,
  onPress,
}: {
  item: WishlistItem;
  index: number;
  onPress: () => void;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const priceText = formatPrice(item.priceHint);
  const isReceived = item.status === "received";

  return (
    <Animated.View entering={FadeInUp.delay(index * 50).springify()}>
      <AnimatedCard
        onPress={onPress}
        style={{ marginBottom: 12, opacity: isReceived ? 0.6 : 1 }}
        enableHaptics
      >
        <View className="flex-row items-start">
          {/* Image or Placeholder */}
          <View className="relative">
            {item.imageUrls.length > 0 ? (
              <Image
                source={{ uri: item.imageUrls[0] }}
                className="mr-3 h-16 w-16 rounded-lg"
                resizeMode="cover"
              />
            ) : (
              <View className="mr-3 h-16 w-16 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-700">
                <Package
                  size={28}
                  color={isDark ? colors.neutral[400] : colors.neutral[400]}
                />
              </View>
            )}
            {isReceived && (
              <View className="absolute -right-1 -top-1 h-6 w-6 items-center justify-center rounded-full bg-green-500">
                <Check size={14} color="white" strokeWidth={3} />
              </View>
            )}
          </View>

          <View className="flex-1">
            <Text
              className={`mb-1 font-display-semibold text-lg ${
                isReceived
                  ? "text-neutral-500 line-through dark:text-neutral-400"
                  : "text-neutral-800 dark:text-neutral-100"
              }`}
            >
              {item.title}
            </Text>
            {item.shortNote && (
              <Text
                className="font-body text-sm text-neutral-500 dark:text-neutral-400"
                numberOfLines={2}
              >
                {item.shortNote}
              </Text>
            )}
            <View className="mt-1 flex-row items-center flex-wrap gap-1">
              {priceText && (
                <Text className="font-body-medium text-sm text-plum-500">
                  {priceText}
                </Text>
              )}
              {item.isMoneyGift && !isReceived && (
                <View className="flex-row items-center rounded-full bg-plum-100 px-2 py-0.5 dark:bg-plum-900/30">
                  <Users size={10} color={colors.plum[600]} />
                  <Text className="ml-1 font-body text-xs text-plum-600 dark:text-plum-400">
                    Group
                  </Text>
                </View>
              )}
              {isReceived && (
                <View className="rounded-full bg-green-100 px-2 py-0.5 dark:bg-green-900/30">
                  <Text className="font-body text-xs text-green-700 dark:text-green-400">
                    Received
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </AnimatedCard>
    </Animated.View>
  );
}

// Empty state component
function EmptyWishlist() {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
        <Gift size={48} color={colors.plum[500]} strokeWidth={1.5} />
      </View>
      <Text className="mb-2 text-center text-xl font-bold text-neutral-800 dark:text-neutral-100">
        Your wishlist is empty
      </Text>
      <Text className="mb-8 text-center text-base leading-relaxed text-neutral-500 dark:text-neutral-400">
        Add items you'd love to receive as gifts. Friends and family can see
        your list and reserve items.
      </Text>
      <Pressable
        onPress={() => router.push("/(main)/(home)/add-item")}
        className="flex-row items-center justify-center rounded-xl bg-plum-500 px-6 py-3 active:bg-plum-600"
      >
        <Plus size={20} color="white" />
        <Text className="ml-2 text-base font-semibold text-white">
          Add Your First Item
        </Text>
      </Pressable>
    </View>
  );
}

export default function HomeScreen() {
  const { isGuest, firebaseUser } = useAuthStore();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { impact, notification } = useHaptics();

  const [allItems, setAllItems] = useState<WishlistItem[]>([]);
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  // Tab filter state
  type TabType = "active" | "received" | "archived";
  const [activeTab, setActiveTab] = useState<TabType>("active");

  // Received/Thank You Modal state
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [receivedItem, setReceivedItem] = useState<WishlistItem | null>(null);
  const [giverInfo, setGiverInfo] = useState<{
    userId: string;
    displayName: string;
    photoURL: string | null;
  } | null>(null);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const [items, currentWishlist] = await Promise.all([
        UnifiedWishlistRepository.getItems(), // Get all items for tab filtering
        UnifiedWishlistRepository.getCurrentWishlist(),
      ]);
      setAllItems(items);
      setWishlist(currentWishlist);
    } catch (error) {
      console.error("Error fetching wishlist items:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Refresh items when screen gains focus (e.g., returning from add-item)
  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [fetchItems])
  );

  // Subscribe to real-time updates (get all items including archived)
  useEffect(() => {
    const unsubscribe = UnifiedWishlistRepository.subscribeToItems(
      (items) => setAllItems(items),
      undefined // Get all statuses
    );
    return () => unsubscribe?.();
  }, []);

  // Filter items based on active tab
  const wishlistItems = allItems.filter((item) => item.status === activeTab);

  // Count items for each tab
  const activeCount = allItems.filter((item) => item.status === "active").length;
  const receivedCount = allItems.filter((item) => item.status === "received").length;
  const archivedCount = allItems.filter((item) => item.status === "archived").length;

  const handleRefresh = () => {
    fetchItems();
  };

  const handleAddItem = () => {
    impact("light");
    router.push("/(main)/(home)/add-item");
  };

  const handleOpenSettings = () => {
    impact("light");
    setSettingsVisible(true);
  };

  const handleViewItem = (itemId: string) => {
    router.push(`/(main)/(home)/${itemId}`);
  };

  const handleEditItem = (itemId: string) => {
    router.push(`/(main)/(home)/edit/${itemId}`);
  };

  const handleDeleteItem = (itemId: string) => {
    Alert.alert(
      "Delete Item",
      "Are you sure you want to delete this item? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await UnifiedWishlistRepository.deleteItem(itemId);
              notification("success");
            } catch (error) {
              console.error("Error deleting item:", error);
              notification("error");
              Alert.alert("Error", "Failed to delete item");
            }
          },
        },
      ]
    );
  };

  const handleReceivedItem = (itemId: string) => {
    // Find the item first
    const item = wishlistItems.find((i) => i.id === itemId);
    if (!item) return;

    // Show confirmation dialog
    Alert.alert(
      "Mark as Received",
      `Did you receive "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, I received it!",
          onPress: async () => {
            try {
              // Mark item as received
              await UnifiedWishlistRepository.markAsReceived(itemId);
              notification("success");

              // Always set the received item for the modal
              setReceivedItem(item);

              // Try to look up who reserved/purchased this item
              if (firebaseUser) {
                const reservation = await ReservationRepository.getReservationForItem(
                  firebaseUser.uid,
                  itemId
                );

                if (reservation) {
                  setGiverInfo({
                    userId: reservation.reservedBy,
                    displayName: reservation.reservedByName,
                    photoURL: reservation.reservedByPhotoURL,
                  });
                }
              }

              // Always show the reveal modal (even for anonymous givers)
              setShowRevealModal(true);
            } catch (error) {
              console.error("Error marking item as received:", error);
              notification("error");
              Alert.alert("Error", "Failed to mark item as received");
            }
          },
        },
      ]
    );
  };

  const handleUnreceiveItem = (itemId: string) => {
    const item = wishlistItems.find((i) => i.id === itemId);
    if (!item) return;

    Alert.alert(
      "Reopen Item",
      `Move "${item.title}" back to your active wishlist?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Reopen",
          onPress: async () => {
            try {
              await UnifiedWishlistRepository.updateItem(itemId, { status: "active" });
              notification("success");
            } catch (error) {
              console.error("Error reopening item:", error);
              notification("error");
              Alert.alert("Error", "Failed to reopen item");
            }
          },
        },
      ]
    );
  };

  const handleRestoreItem = (itemId: string) => {
    const item = wishlistItems.find((i) => i.id === itemId);
    if (!item) return;

    Alert.alert(
      "Restore Item",
      `Move "${item.title}" back to your active wishlist?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Restore",
          onPress: async () => {
            try {
              await UnifiedWishlistRepository.updateItem(itemId, { status: "active" });
              notification("success");
            } catch (error) {
              console.error("Error restoring item:", error);
              notification("error");
              Alert.alert("Error", "Failed to restore item");
            }
          },
        },
      ]
    );
  };

  const handleSendThankYou = () => {
    setShowRevealModal(false);
    setShowThankYouModal(true);
  };

  const handleMaybeLater = () => {
    setShowRevealModal(false);
    setReceivedItem(null);
    setGiverInfo(null);
  };

  const handleThankYouClose = () => {
    setShowThankYouModal(false);
    setReceivedItem(null);
    setGiverInfo(null);
  };

  return (
    <SafeAreaView
      className="flex-1 bg-warmWhite dark:bg-neutral-900"
      edges={["top"]}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between bg-cream px-4 py-4 dark:bg-neutral-800">
        <View className="flex-1 mr-3">
          <View className="flex-row items-center gap-2">
            <Text className="font-display text-2xl text-neutral-800 dark:text-neutral-100">
              My Wishlist
            </Text>
            {wishlist?.event && (
              <EventCountdownBadge event={wishlist.event} size="small" />
            )}
          </View>
          <Text className="font-body text-sm text-neutral-500 dark:text-neutral-400">
            {wishlist?.event
              ? wishlist.event.name
              : `${wishlistItems.length} ${wishlistItems.length === 1 ? "item" : "items"}`}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          {!isGuest && (
            <Pressable
              onPress={handleOpenSettings}
              className="h-11 w-11 items-center justify-center rounded-full bg-neutral-100 active:bg-neutral-200 dark:bg-neutral-700 dark:active:bg-neutral-600"
            >
              <Settings size={22} color={isDark ? colors.neutral[300] : colors.neutral[600]} />
            </Pressable>
          )}
          <Pressable
            onPress={handleAddItem}
            className="h-11 w-11 items-center justify-center rounded-full bg-plum-500 active:bg-plum-600"
          >
            <Plus size={24} color="white" />
          </Pressable>
        </View>
      </View>

      {/* Guest Banner */}
      {isGuest && <GuestBanner />}

      {/* Tab Bar */}
      <View className="flex-row border-b border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800">
        {([
          { key: "active" as const, label: "Active", count: activeCount },
          { key: "received" as const, label: "Received", count: receivedCount },
          { key: "archived" as const, label: "Archived", count: archivedCount },
        ]).map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => {
              setActiveTab(tab.key);
              impact("light");
            }}
            className={`flex-1 items-center py-3 ${
              activeTab === tab.key
                ? "border-b-2 border-plum-500"
                : ""
            }`}
          >
            <Text
              className={`font-body-medium text-sm ${
                activeTab === tab.key
                  ? "text-plum-500"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              {tab.label}
              {tab.count > 0 && ` (${tab.count})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      {wishlistItems.length === 0 ? (
        activeTab === "active" && allItems.length === 0 ? (
          <EmptyWishlist />
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700">
              {activeTab === "active" ? (
                <Check size={32} color={colors.success} />
              ) : activeTab === "received" ? (
                <Gift size={32} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
              ) : (
                <Package size={32} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
              )}
            </View>
            <Text className="mb-2 text-center font-display-semibold text-lg text-neutral-800 dark:text-neutral-100">
              {activeTab === "active"
                ? "All items received!"
                : activeTab === "received"
                ? "No received items yet"
                : "No archived items"}
            </Text>
            <Text className="text-center font-body text-sm text-neutral-500 dark:text-neutral-400">
              {activeTab === "active"
                ? "Check the Received tab to see your gifts"
                : activeTab === "received"
                ? "Items you mark as received will appear here"
                : "Archived items will appear here"}
            </Text>
          </View>
        )
      ) : (
        <SwipeableProvider>
          <FlatList
            data={wishlistItems}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => {
              const isActive = item.status === "active";
              const isReceived = item.status === "received";
              const isArchived = item.status === "archived";

              return (
                <SwipeableRow
                  itemId={item.id}
                  onEdit={isActive ? () => handleEditItem(item.id) : undefined}
                  onDelete={() => handleDeleteItem(item.id)}
                  onReceived={isActive ? () => handleReceivedItem(item.id) : undefined}
                  onUnreceive={isReceived ? () => handleUnreceiveItem(item.id) : undefined}
                  onRestore={isArchived ? () => handleRestoreItem(item.id) : undefined}
                >
                  <WishlistItemCard
                    item={item}
                    index={index}
                    onPress={() => handleViewItem(item.id)}
                  />
                </SwipeableRow>
              );
            }}
            contentContainerStyle={{ padding: 16 }}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={handleRefresh}
                tintColor={isDark ? colors.plum[400] : colors.plum[500]}
              />
            }
          />
        </SwipeableProvider>
      )}

      {/* Settings Sheet */}
      <WishlistSettingsSheet
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        wishlist={wishlist}
        onUpdate={setWishlist}
      />

      {/* Received Reveal Modal */}
      <ReceivedRevealModal
        visible={showRevealModal}
        onClose={handleMaybeLater}
        itemTitle={receivedItem?.title || ""}
        giver={giverInfo}
        onSendThankYou={handleSendThankYou}
        onMaybeLater={handleMaybeLater}
      />

      {/* Thank You Composer Modal */}
      {receivedItem && giverInfo && (
        <ThankYouComposerModal
          visible={showThankYouModal}
          onClose={handleThankYouClose}
          itemId={receivedItem.id}
          itemTitle={receivedItem.title}
          giver={giverInfo}
          onSuccess={handleThankYouClose}
        />
      )}
    </SafeAreaView>
  );
}
