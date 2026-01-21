import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { QrCode, Hash, Search, User } from "lucide-react-native";
import { useColorScheme } from "nativewind";

import { addConnectionByCodeSchema, type AddConnectionByCodeInput } from "@/schemas/connection.schema";
import { colors } from "@/config/theme";
import { useSendRequestByShareCode, useSearchUsers, useSendConnectionRequest } from "@/src/presentation/hooks";

type AddMethod = "code" | "qr" | "search";

export default function AddConnectionScreen() {
  const [method, setMethod] = useState<AddMethod>("code");
  const [searchQuery, setSearchQuery] = useState("");
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const sendRequestByCode = useSendRequestByShareCode();
  const sendRequest = useSendConnectionRequest();
  const { data: searchResults, isLoading: isSearching } = useSearchUsers(searchQuery);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AddConnectionByCodeInput>({
    resolver: zodResolver(addConnectionByCodeSchema),
    defaultValues: {
      shareCode: "",
    },
  });

  const onSubmitCode = async (data: AddConnectionByCodeInput) => {
    try {
      await sendRequestByCode.mutateAsync(data.shareCode);
      Alert.alert(
        "Request Sent!",
        "Your connection request has been sent successfully.",
        [{ text: "OK", onPress: () => router.back() }]
      );
      reset();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to add connection";
      Alert.alert("Error", errorMessage);
    }
  };

  const handleSendRequest = async (userId: string) => {
    try {
      await sendRequest.mutateAsync(userId);
      Alert.alert(
        "Request Sent!",
        "Your connection request has been sent successfully."
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to send request";
      Alert.alert("Error", errorMessage);
    }
  };

  const handleOpenScanner = () => {
    router.push("/(main)/(connections)/scan-qr");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-warmWhite dark:bg-neutral-900"
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      {/* Method Tabs */}
      <View className="mb-6 flex-row rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
        <Pressable
          onPress={() => setMethod("code")}
          className={`flex-1 items-center rounded-lg py-2 ${
            method === "code" ? "bg-white dark:bg-neutral-700" : ""
          }`}
        >
          <Hash
            size={20}
            color={method === "code" ? colors.plum[500] : isDark ? colors.neutral[400] : colors.neutral[500]}
          />
          <Text
            className={`mt-1 text-xs font-medium ${
              method === "code" ? "text-plum-500" : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            Code
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMethod("qr")}
          className={`flex-1 items-center rounded-lg py-2 ${
            method === "qr" ? "bg-white dark:bg-neutral-700" : ""
          }`}
        >
          <QrCode
            size={20}
            color={method === "qr" ? colors.plum[500] : isDark ? colors.neutral[400] : colors.neutral[500]}
          />
          <Text
            className={`mt-1 text-xs font-medium ${
              method === "qr" ? "text-plum-500" : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            QR Code
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMethod("search")}
          className={`flex-1 items-center rounded-lg py-2 ${
            method === "search" ? "bg-white dark:bg-neutral-700" : ""
          }`}
        >
          <Search
            size={20}
            color={method === "search" ? colors.plum[500] : isDark ? colors.neutral[400] : colors.neutral[500]}
          />
          <Text
            className={`mt-1 text-xs font-medium ${
              method === "search" ? "text-plum-500" : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            Search
          </Text>
        </Pressable>
      </View>

      {/* Code Input */}
      {method === "code" && (
        <View>
          <Text className="mb-2 text-center text-base text-neutral-600 dark:text-neutral-400">
            Enter your friend's share code
          </Text>
          <Controller
            control={control}
            name="shareCode"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                className={`mb-4 rounded-xl border bg-cream dark:bg-neutral-800 px-4 py-4 text-center text-2xl font-bold tracking-widest text-neutral-800 dark:text-neutral-100 ${
                  errors.shareCode ? "border-red-500" : "border-neutral-200 dark:border-neutral-700"
                }`}
                placeholder="XXXX-XXXX"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                autoCapitalize="characters"
                maxLength={9}
                value={value}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
                  onChange(cleaned);
                }}
                onBlur={onBlur}
              />
            )}
          />
          {errors.shareCode && (
            <Text className="mb-4 text-center text-sm text-red-500">
              {errors.shareCode.message}
            </Text>
          )}
          {sendRequestByCode.error && (
            <View className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3">
              <Text className="text-center text-sm text-red-600 dark:text-red-400">
                {sendRequestByCode.error instanceof Error
                  ? sendRequestByCode.error.message
                  : "Failed to add connection"}
              </Text>
            </View>
          )}
          <Pressable
            onPress={handleSubmit(onSubmitCode)}
            disabled={sendRequestByCode.isPending}
            className={`items-center justify-center rounded-xl py-4 ${
              sendRequestByCode.isPending ? "bg-plum-300" : "bg-plum-500 active:bg-plum-600"
            }`}
          >
            {sendRequestByCode.isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-lg font-semibold text-white">Add Friend</Text>
            )}
          </Pressable>
        </View>
      )}

      {/* QR Scanner */}
      {method === "qr" && (
        <View className="items-center py-8">
          <Pressable
            onPress={handleOpenScanner}
            className="mb-4 h-64 w-64 items-center justify-center rounded-xl border-2 border-dashed border-plum-300 dark:border-plum-700 bg-plum-50 dark:bg-plum-900/30 active:bg-plum-100 dark:active:bg-plum-900/50"
          >
            <QrCode size={64} color={colors.plum[500]} />
            <Text className="mt-4 text-lg font-semibold text-plum-500">
              Tap to Scan
            </Text>
          </Pressable>
          <Text className="text-center text-base text-neutral-600 dark:text-neutral-400">
            Scan a friend's QR code to add them instantly
          </Text>
        </View>
      )}

      {/* Search by Email */}
      {method === "search" && (
        <View>
          <TextInput
            className="mb-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-cream dark:bg-neutral-800 px-4 py-3 text-base text-neutral-800 dark:text-neutral-100"
            placeholder="Search by email..."
            placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
            autoCapitalize="none"
            keyboardType="email-address"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {searchQuery.length > 0 && searchQuery.length < 3 && (
            <Text className="mb-4 text-center text-sm text-neutral-500 dark:text-neutral-400">
              Enter at least 3 characters to search
            </Text>
          )}

          {isSearching && (
            <View className="items-center py-8">
              <ActivityIndicator color={colors.plum[500]} />
            </View>
          )}

          {searchResults && searchResults.length > 0 && (
            <View className="space-y-2">
              {searchResults.map((user) => (
                <View
                  key={user.uid}
                  className="flex-row items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4"
                >
                  <View className="flex-row items-center flex-1">
                    <View className="h-12 w-12 items-center justify-center rounded-full bg-plum-100 dark:bg-plum-900/30">
                      <User size={24} color={colors.plum[500]} />
                    </View>
                    <View className="ml-3 flex-1">
                      <Text className="text-base font-semibold text-neutral-800 dark:text-neutral-100">
                        {user.displayName}
                      </Text>
                      <Text className="text-sm text-neutral-500 dark:text-neutral-400" numberOfLines={1}>
                        {user.email}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => handleSendRequest(user.uid)}
                    disabled={sendRequest.isPending}
                    className="rounded-lg bg-plum-500 px-4 py-2 active:bg-plum-600"
                  >
                    <Text className="text-sm font-medium text-white">Add</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {searchResults && searchResults.length === 0 && searchQuery.length >= 3 && (
            <Text className="text-center text-sm text-neutral-500 dark:text-neutral-400">
              No users found with that email
            </Text>
          )}

          {!searchQuery && (
            <Text className="text-center text-sm text-neutral-500 dark:text-neutral-400">
              Enter an email address to find friends who use Gift Me!
            </Text>
          )}
        </View>
      )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
