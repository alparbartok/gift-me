import { useCallback } from "react";
import { useWindowDimensions } from "react-native";
import {
  useSharedValue,
  useDerivedValue,
  useAnimatedScrollHandler,
  useAnimatedRef,
  useAnimatedReaction,
  runOnJS,
  ScrollHandlerProcessed,
} from "react-native-reanimated";
import Animated from "react-native-reanimated";

import { useHaptics } from "./useHaptics";

const PAGE_COUNT = 3;

export function useOnboardingScroll() {
  const { width: screenWidth } = useWindowDimensions();
  const { selection } = useHaptics();

  const scrollX = useSharedValue(0);
  const scrollViewRef = useAnimatedRef<Animated.ScrollView>();
  const lastPage = useSharedValue(0);

  // Derive current page as a continuous value (0 to 2)
  const currentPage = useDerivedValue(() => {
    return scrollX.value / screenWidth;
  });

  // Scroll handler for the ScrollView
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  // Trigger haptic feedback when page changes
  const triggerHaptic = useCallback(() => {
    selection();
  }, [selection]);

  useAnimatedReaction(
    () => Math.round(scrollX.value / screenWidth),
    (currentPageIndex, previousPageIndex) => {
      if (
        previousPageIndex !== null &&
        currentPageIndex !== previousPageIndex &&
        currentPageIndex >= 0 &&
        currentPageIndex < PAGE_COUNT
      ) {
        runOnJS(triggerHaptic)();
      }
    }
  );

  // Navigate to a specific page
  const navigateToPage = useCallback(
    (pageIndex: number) => {
      if (pageIndex >= 0 && pageIndex < PAGE_COUNT) {
        scrollViewRef.current?.scrollTo({
          x: pageIndex * screenWidth,
          animated: true,
        });
      }
    },
    [screenWidth]
  );

  // Navigate to next page
  const navigateNext = useCallback(() => {
    const currentIndex = Math.round(scrollX.value / screenWidth);
    if (currentIndex < PAGE_COUNT - 1) {
      navigateToPage(currentIndex + 1);
    }
  }, [screenWidth, navigateToPage]);

  // Navigate to previous page
  const navigatePrevious = useCallback(() => {
    const currentIndex = Math.round(scrollX.value / screenWidth);
    if (currentIndex > 0) {
      navigateToPage(currentIndex - 1);
    }
  }, [screenWidth, navigateToPage]);

  return {
    scrollX,
    currentPage,
    scrollHandler: scrollHandler as ScrollHandlerProcessed<Record<string, unknown>>,
    scrollViewRef,
    screenWidth,
    navigateToPage,
    navigateNext,
    navigatePrevious,
  };
}
