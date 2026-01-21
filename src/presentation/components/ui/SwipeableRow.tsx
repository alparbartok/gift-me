import React, { useRef, useEffect, createContext, useContext, useState, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, Animated, useColorScheme } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Edit2, Trash2, CheckCircle, RotateCcw, ArchiveRestore } from "lucide-react-native";
import { colors } from "@/config/theme";
import { useHaptics } from "@/src/presentation/hooks/useHaptics";

// Context to manage which swipeable row is currently open
interface SwipeableContextType {
  activeRowId: string | null;
  setActiveRowId: (id: string | null) => void;
}

const SwipeableContext = createContext<SwipeableContextType>({
  activeRowId: null,
  setActiveRowId: () => {},
});

// Provider component for managing swipeable rows
export function SwipeableProvider({ children }: { children: React.ReactNode }) {
  const [activeRowId, setActiveRowId] = useState<string | null>(null);

  return (
    <SwipeableContext.Provider value={{ activeRowId, setActiveRowId }}>
      {children}
    </SwipeableContext.Provider>
  );
}

export function useSwipeableContext() {
  return useContext(SwipeableContext);
}

const ACTION_WIDTH = 72;

interface SwipeableRowProps {
  children: React.ReactNode;
  itemId?: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onReceived?: () => void;
  onUnreceive?: () => void;
  onRestore?: () => void;
  enabled?: boolean;
}

function LeftActions({
  progress,
  onEdit,
  onReceived,
  onUnreceive,
  onRestore,
  isDark,
}: {
  progress: Animated.AnimatedInterpolation<number>;
  onEdit?: () => void;
  onReceived?: () => void;
  onUnreceive?: () => void;
  onRestore?: () => void;
  isDark: boolean;
}) {
  const { impact, notification } = useHaptics();

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
    extrapolate: "clamp",
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.5, 1],
    extrapolate: "clamp",
  });

  const handleEdit = () => {
    impact("light");
    onEdit?.();
  };

  const handleReceived = () => {
    notification("success");
    onReceived?.();
  };

  const handleUnreceive = () => {
    impact("light");
    onUnreceive?.();
  };

  const handleRestore = () => {
    impact("light");
    onRestore?.();
  };

  return (
    <Animated.View
      style={[
        styles.leftActionsContainer,
        { opacity },
      ]}
    >
      {onReceived && (
        <View style={styles.actionContainer}>
          <Pressable onPress={handleReceived} style={styles.actionButton}>
            <Animated.View
              style={[
                styles.actionIconWrapper,
                styles.receivedIconWrapper,
                { transform: [{ scale }] },
              ]}
            >
              <CheckCircle size={20} color="white" />
            </Animated.View>
            <Text style={[styles.actionText, styles.receivedText]}>Received</Text>
          </Pressable>
        </View>
      )}
      {onUnreceive && (
        <View style={styles.actionContainer}>
          <Pressable onPress={handleUnreceive} style={styles.actionButton}>
            <Animated.View
              style={[
                styles.actionIconWrapper,
                styles.unreceiveIconWrapper,
                { transform: [{ scale }] },
              ]}
            >
              <RotateCcw size={20} color="white" />
            </Animated.View>
            <Text style={[styles.actionText, styles.unreceiveText]}>Reopen</Text>
          </Pressable>
        </View>
      )}
      {onRestore && (
        <View style={styles.actionContainer}>
          <Pressable onPress={handleRestore} style={styles.actionButton}>
            <Animated.View
              style={[
                styles.actionIconWrapper,
                styles.restoreIconWrapper,
                { transform: [{ scale }] },
              ]}
            >
              <ArchiveRestore size={20} color="white" />
            </Animated.View>
            <Text style={[styles.actionText, styles.restoreText]}>Restore</Text>
          </Pressable>
        </View>
      )}
      {onEdit && (
        <View style={styles.actionContainer}>
          <Pressable onPress={handleEdit} style={styles.actionButton}>
            <Animated.View
              style={[
                styles.actionIconWrapper,
                styles.editIconWrapper,
                { transform: [{ scale }] },
              ]}
            >
              <Edit2 size={20} color="white" />
            </Animated.View>
            <Text style={styles.actionText}>Edit</Text>
          </Pressable>
        </View>
      )}
    </Animated.View>
  );
}

function RightAction({
  progress,
  onPress,
  isDark,
}: {
  progress: Animated.AnimatedInterpolation<number>;
  onPress: () => void;
  isDark: boolean;
}) {
  const { notification } = useHaptics();

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
    extrapolate: "clamp",
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.5, 1],
    extrapolate: "clamp",
  });

  const handlePress = () => {
    notification("warning");
    onPress();
  };

  return (
    <Animated.View
      style={[
        styles.actionContainer,
        styles.rightActionContainer,
        { opacity },
      ]}
    >
      <Pressable onPress={handlePress} style={styles.actionButton}>
        <Animated.View
          style={[
            styles.actionIconWrapper,
            styles.deleteIconWrapper,
            { transform: [{ scale }] },
          ]}
        >
          <Trash2 size={20} color="white" />
        </Animated.View>
        <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
      </Pressable>
    </Animated.View>
  );
}

export function SwipeableRow({
  children,
  itemId,
  onEdit,
  onDelete,
  onReceived,
  onUnreceive,
  onRestore,
  enabled = true,
}: SwipeableRowProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const { impact } = useHaptics();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const { activeRowId, setActiveRowId } = useSwipeableContext();

  // Close this row if another row becomes active
  useEffect(() => {
    if (itemId && activeRowId !== null && activeRowId !== itemId) {
      swipeableRef.current?.close();
    }
  }, [activeRowId, itemId]);

  const handleEdit = () => {
    swipeableRef.current?.close();
    onEdit?.();
  };

  const handleDelete = () => {
    swipeableRef.current?.close();
    onDelete?.();
  };

  const handleReceived = () => {
    swipeableRef.current?.close();
    onReceived?.();
  };

  const handleUnreceive = () => {
    swipeableRef.current?.close();
    onUnreceive?.();
  };

  const handleRestore = () => {
    swipeableRef.current?.close();
    onRestore?.();
  };

  const renderLeftActions = (
    progress: Animated.AnimatedInterpolation<number>,
    _dragX: Animated.AnimatedInterpolation<number>
  ) => {
    if (!onEdit && !onReceived && !onUnreceive && !onRestore) return null;
    return (
      <LeftActions
        progress={progress}
        onEdit={onEdit ? handleEdit : undefined}
        onReceived={onReceived ? handleReceived : undefined}
        onUnreceive={onUnreceive ? handleUnreceive : undefined}
        onRestore={onRestore ? handleRestore : undefined}
        isDark={isDark}
      />
    );
  };

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    _dragX: Animated.AnimatedInterpolation<number>
  ) => {
    if (!onDelete) return null;
    return <RightAction progress={progress} onPress={handleDelete} isDark={isDark} />;
  };

  const handleSwipeableOpen = (direction: "left" | "right") => {
    impact("medium");
    if (itemId) {
      setActiveRowId(itemId);
    }
  };

  const handleSwipeableClose = () => {
    if (itemId && activeRowId === itemId) {
      setActiveRowId(null);
    }
  };

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <Swipeable
      ref={swipeableRef}
      friction={2}
      leftThreshold={40}
      rightThreshold={40}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      onSwipeableOpen={handleSwipeableOpen}
      onSwipeableClose={handleSwipeableClose}
    >
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  leftActionsContainer: {
    flexDirection: "row",
    marginBottom: 12, // Match card marginBottom
  },
  actionContainer: {
    width: ACTION_WIDTH,
    justifyContent: "center",
    alignItems: "center",
  },
  leftActionContainer: {
    marginRight: 8,
  },
  rightActionContainer: {
    marginLeft: 8,
  },
  actionButton: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingVertical: 8,
  },
  actionIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  editIconWrapper: {
    backgroundColor: colors.plum[500],
  },
  receivedIconWrapper: {
    backgroundColor: colors.success,
  },
  unreceiveIconWrapper: {
    backgroundColor: colors.plum[500],
  },
  restoreIconWrapper: {
    backgroundColor: colors.plum[500],
  },
  deleteIconWrapper: {
    backgroundColor: colors.error,
  },
  actionText: {
    color: colors.plum[600],
    fontSize: 12,
    fontFamily: "DMSans_500Medium",
  },
  receivedText: {
    color: colors.success,
  },
  unreceiveText: {
    color: colors.plum[500],
  },
  restoreText: {
    color: colors.plum[500],
  },
  deleteText: {
    color: colors.error,
  },
});

export default SwipeableRow;
