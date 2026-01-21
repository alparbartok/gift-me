import {
  useFonts as useNunitoFonts,
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import {
  useFonts as useDMSansFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  useFonts as useQuicksandFonts,
  Quicksand_400Regular,
  Quicksand_500Medium,
  Quicksand_600SemiBold,
  Quicksand_700Bold,
} from "@expo-google-fonts/quicksand";

export function useCustomFonts() {
  const [nunitoLoaded, nunitoError] = useNunitoFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  const [dmSansLoaded, dmSansError] = useDMSansFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  const [quicksandLoaded, quicksandError] = useQuicksandFonts({
    Quicksand_400Regular,
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
  });

  const fontsLoaded = nunitoLoaded && dmSansLoaded && quicksandLoaded;
  const fontError = nunitoError || dmSansError || quicksandError;

  return { fontsLoaded, fontError };
}

// Font family mapping for use in styles
export const fontFamilies = {
  // Display - Nunito (for headings)
  display: {
    regular: "Nunito_400Regular",
    medium: "Nunito_500Medium",
    semibold: "Nunito_600SemiBold",
    bold: "Nunito_700Bold",
    extrabold: "Nunito_800ExtraBold",
  },
  // Body - DM Sans (for body text)
  body: {
    regular: "DMSans_400Regular",
    medium: "DMSans_500Medium",
    semibold: "DMSans_600SemiBold",
    bold: "DMSans_700Bold",
  },
  // Accent - Quicksand (for tags, playful elements)
  accent: {
    regular: "Quicksand_400Regular",
    medium: "Quicksand_500Medium",
    semibold: "Quicksand_600SemiBold",
    bold: "Quicksand_700Bold",
  },
} as const;
