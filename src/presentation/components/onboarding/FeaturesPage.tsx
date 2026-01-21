import { View, Text } from "react-native";
import { List, Users, Eye, Bell } from "lucide-react-native";
import Animated, { FadeInRight, FadeInUp, FadeInDown } from "react-native-reanimated";

import { colors } from "@/config/theme";
import { AnimatedButton } from "@/src/presentation/components/ui";

interface FeatureItemProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  index: number;
}

function FeatureItem({ icon, title, description, index }: FeatureItemProps) {
  return (
    <Animated.View
      entering={FadeInRight.delay(100 + index * 100).springify()}
      className="mb-5 flex-row items-start"
    >
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-plum-100">
        {icon}
      </View>
      <View className="flex-1">
        <Text className="mb-1 font-display-semibold text-lg text-neutral-800">
          {title}
        </Text>
        <Text className="font-body text-base leading-relaxed text-neutral-600">
          {description}
        </Text>
      </View>
    </Animated.View>
  );
}

interface FeaturesPageProps {
  width: number;
  onNext: () => void;
  onPrevious: () => void;
}

const features = [
  {
    icon: <List size={24} color={colors.plum[500]} strokeWidth={2} />,
    title: "Create Your Wishlist",
    description:
      "Add items you want with images, links, and price hints. Keep everything organized in one place.",
  },
  {
    icon: <Users size={24} color={colors.plum[500]} strokeWidth={2} />,
    title: "Share with Anyone",
    description:
      "Share your wishlist via QR code, link, or directly with friends. Create groups for family and friends.",
  },
  {
    icon: <Eye size={24} color={colors.plum[500]} strokeWidth={2} />,
    title: "No Spoilers",
    description:
      "When someone reserves a gift, only they and other viewers see it - you won't know what you're getting!",
  },
  {
    icon: <Bell size={24} color={colors.plum[500]} strokeWidth={2} />,
    title: "Birthday Reminders",
    description:
      "Never forget a birthday again. Get notified when your friends' special days are coming up.",
  },
];

export function FeaturesPage({ width, onNext, onPrevious }: FeaturesPageProps) {
  return (
    <View style={{ width, flex: 1, paddingHorizontal: 24 }}>
      <View className="flex-1 pt-8">
        <Animated.Text
          entering={FadeInUp.delay(100).springify()}
          className="mb-2 font-display text-3xl text-neutral-800"
        >
          Why Gift Me?
        </Animated.Text>
        <Animated.Text
          entering={FadeInUp.delay(150).springify()}
          className="mb-6 font-body text-lg text-neutral-500"
        >
          Everything you need for perfect gift-giving
        </Animated.Text>

        <View className="flex-1 justify-center">
          {features.map((feature, index) => (
            <FeatureItem key={index} {...feature} index={index} />
          ))}
        </View>
      </View>

      <Animated.View entering={FadeInDown.delay(600).springify()}>
        <AnimatedButton
          title="Continue"
          onPress={onNext}
          size="lg"
          hapticStyle="medium"
        />

        <AnimatedButton
          title="Go Back"
          variant="ghost"
          onPress={onPrevious}
          size="md"
          style={{ marginTop: 12 }}
        />
      </Animated.View>
    </View>
  );
}

export default FeaturesPage;
