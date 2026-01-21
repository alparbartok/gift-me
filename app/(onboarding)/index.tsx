import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";

import { PageIndicator } from "@/src/presentation/components/ui/PageIndicator";
import { WelcomePage, FeaturesPage, GetStartedPage } from "@/src/presentation/components/onboarding";
import { useOnboardingScroll } from "@/src/presentation/hooks/useOnboardingScroll";

export default function OnboardingScreen() {
  const {
    currentPage,
    scrollHandler,
    scrollViewRef,
    screenWidth,
    navigateNext,
    navigatePrevious,
  } = useOnboardingScroll();

  return (
    <SafeAreaView className="flex-1 bg-warmWhite">
      <View className="flex-1">
        <Animated.ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          bounces={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <WelcomePage width={screenWidth} onNext={navigateNext} />
          <FeaturesPage
            width={screenWidth}
            onNext={navigateNext}
            onPrevious={navigatePrevious}
          />
          <GetStartedPage width={screenWidth} onPrevious={navigatePrevious} />
        </Animated.ScrollView>
      </View>

      {/* Fixed Page Indicator */}
      <View className="pb-8 pt-4">
        <PageIndicator count={3} currentIndex={currentPage} />
      </View>
    </SafeAreaView>
  );
}
