import { useState, useEffect } from "react";
import { View, Text, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { doc, getDoc, collection, getDocs, query, where } from "firebase/firestore";
import { Gift, Package, UserPlus, ArrowLeft } from "lucide-react-native";

import { firestore } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { COLLECTIONS } from "@/config/constants";
import { colors } from "@/config/theme";

interface WishlistOwner {
  displayName: string;
  photoURL: string | null;
}

export default function SharedWishlistScreen() {
  const { shareCode } = useLocalSearchParams<{ shareCode: string }>();
  const { isAuthenticated } = useAuthStore();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [owner, setOwner] = useState<WishlistOwner | null>(null);
  const [wishlistItems, setWishlistItems] = useState<any[]>([]);

  useEffect(() => {
    loadWishlist();
  }, [shareCode]);

  const loadWishlist = async () => {
    if (!shareCode) {
      setError("Invalid share code");
      setIsLoading(false);
      return;
    }

    try {
      // Look up the share code
      const shareCodeDoc = await getDoc(
        doc(firestore, COLLECTIONS.SHARE_CODES, shareCode.toUpperCase())
      );

      if (!shareCodeDoc.exists()) {
        setError("This wishlist doesn't exist or the code is invalid");
        setIsLoading(false);
        return;
      }

      const { userId } = shareCodeDoc.data();

      // Get the user's profile
      const userDoc = await getDoc(doc(firestore, COLLECTIONS.USERS, userId));

      if (!userDoc.exists()) {
        setError("User not found");
        setIsLoading(false);
        return;
      }

      const userData = userDoc.data();
      setOwner({
        displayName: userData.displayName,
        photoURL: userData.photoURL,
      });

      // Get the wishlist items
      const wishlistRef = collection(
        firestore,
        COLLECTIONS.USERS,
        userId,
        COLLECTIONS.WISHLIST_ITEMS
      );
      const wishlistQuery = query(wishlistRef, where("status", "==", "active"));
      const wishlistSnapshot = await getDocs(wishlistQuery);

      const items = wishlistSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setWishlistItems(items);
    } catch (err) {
      console.error("Error loading wishlist:", err);
      setError("Failed to load wishlist. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-warmWhite">
        <ActivityIndicator size="large" color={colors.plum[500]} />
        <Text className="mt-4 text-base text-neutral-500">Loading wishlist...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-warmWhite px-8">
        <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-red-100">
          <Gift size={48} color={colors.error} />
        </View>
        <Text className="mb-2 text-center text-xl font-bold text-neutral-800">
          Oops!
        </Text>
        <Text className="mb-8 text-center text-base text-neutral-500">{error}</Text>
        <Pressable
          onPress={() => router.back()}
          className="rounded-xl bg-plum-500 px-6 py-3 active:bg-plum-600"
        >
          <Text className="text-base font-semibold text-white">Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["bottom"]}>
      {/* Owner Info */}
      <View className="items-center bg-warmWhite px-4 pb-4 pt-2">
        <View className="mb-3 h-16 w-16 items-center justify-center rounded-full bg-plum-100">
          <Text className="text-2xl font-bold text-plum-500">
            {owner?.displayName?.charAt(0)?.toUpperCase() || "?"}
          </Text>
        </View>
        <Text className="text-xl font-bold text-neutral-800">
          {owner?.displayName}'s Wishlist
        </Text>
        <Text className="text-sm text-neutral-500">
          {wishlistItems.length} {wishlistItems.length === 1 ? "item" : "items"}
        </Text>
      </View>

      {/* Not Authenticated Banner */}
      {!isAuthenticated && (
        <View className="mx-4 mt-4 rounded-xl bg-plum-50 p-4">
          <Text className="mb-2 text-center text-base font-semibold text-neutral-800">
            Want to reserve items?
          </Text>
          <Text className="mb-3 text-center text-sm text-neutral-600">
            Create an account to reserve gifts and prevent duplicates.
          </Text>
          <Pressable
            onPress={() => router.push("/(auth)/register")}
            className="flex-row items-center justify-center rounded-lg bg-plum-500 py-2 active:bg-plum-600"
          >
            <UserPlus size={18} color="white" />
            <Text className="ml-2 font-semibold text-white">Sign Up Free</Text>
          </Pressable>
        </View>
      )}

      {/* Wishlist Items */}
      {wishlistItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Gift size={48} color={colors.neutral[400]} />
          <Text className="mt-4 text-center text-base text-neutral-500">
            This wishlist is empty.
          </Text>
        </View>
      ) : (
        <FlatList
          data={wishlistItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View className="mb-3 rounded-xl border border-neutral-200 bg-warmWhite p-4">
              <View className="flex-row items-start">
                <View className="mr-3 h-16 w-16 items-center justify-center rounded-lg bg-neutral-100">
                  <Package size={28} color={colors.neutral[400]} />
                </View>
                <View className="flex-1">
                  <Text className="mb-1 text-lg font-semibold text-neutral-800">
                    {item.title}
                  </Text>
                  {item.shortNote && (
                    <Text className="text-sm text-neutral-500" numberOfLines={2}>
                      {item.shortNote}
                    </Text>
                  )}
                  {item.priceHint?.exactPrice && (
                    <Text className="mt-1 text-sm font-medium text-plum-500">
                      ${item.priceHint.exactPrice}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
