// Theme configuration - Gift Me! Design System (Plum & Gold Edition)

export const colors = {
  // Primary - Plum (elegant, warm)
  plum: {
    50: "#F7F4F7",
    100: "#EDE6ED",
    200: "#DBC9DB",
    300: "#C4A6C4",
    400: "#AB84AB",
    500: "#9B7E9B",
    600: "#7A5C7A",
    700: "#5E455E",
    800: "#432F43",
    900: "#2D1F2D",
  },

  // Accent - Gold (premium, celebratory)
  gold: {
    50: "#FBF7EF",
    100: "#F5EBDA",
    200: "#EBD7B5",
    300: "#E0C28F",
    400: "#D4A853",
    500: "#C4943D",
    600: "#A67B2E",
    700: "#7D5C22",
  },

  // Neutrals - Warm gray with plum undertone
  neutral: {
    100: "#F0ECF0",
    200: "#E2DCE2",
    300: "#CCC4CC",
    400: "#A99BA9",
    500: "#8A7A8A",
    600: "#6B5C6B",
    700: "#4D424D",
    800: "#362E36",
    900: "#231E23",
  },

  // Special backgrounds
  warmWhite: "#FDFBFD",
  cream: "#FAF7FA",

  // Semantic
  success: "#7DB88A",
  warning: "#E5A84B",
  error: "#D96B6B",
  info: "#6B9BC3",

  // Celebration colors
  giftGold: "#D4A853",
  confetti: {
    pink: "#E8B5C8",
    blue: "#A8C5E2",
    yellow: "#F5E0A3",
    mint: "#A8E2D0",
  },

  // Legacy aliases for gradual migration
  primary: {
    50: "#F7F4F7",
    100: "#EDE6ED",
    200: "#DBC9DB",
    300: "#C4A6C4",
    400: "#AB84AB",
    500: "#9B7E9B",
    600: "#7A5C7A",
    700: "#5E455E",
    800: "#432F43",
    900: "#2D1F2D",
  },
  gray: {
    50: "#F0ECF0",
    100: "#F0ECF0",
    200: "#E2DCE2",
    300: "#CCC4CC",
    400: "#A99BA9",
    500: "#8A7A8A",
    600: "#6B5C6B",
    700: "#4D424D",
    800: "#362E36",
    900: "#231E23",
  },
} as const;

export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  // Legacy aliases
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
} as const;

export const borderRadius = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  "2xl": 24,
  "3xl": 32,
  full: 9999,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
  "5xl": 48,
} as const;

export const fontWeight = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
} as const;

export const typography = {
  fonts: {
    display: "Nunito",
    body: "DMSans",
    accent: "Quicksand",
  },
} as const;

// Animation configurations for react-native-reanimated
export const animation = {
  duration: {
    instant: 100,
    fast: 150,
    normal: 250,
    slow: 350,
    slower: 500,
    celebratory: 800,
  },
  springs: {
    playful: { damping: 12, stiffness: 180, mass: 0.8 },
    gentle: { damping: 20, stiffness: 120, mass: 1 },
    celebration: { damping: 8, stiffness: 200, mass: 0.6 },
  },
} as const;

// Light theme
export const lightTheme = {
  background: colors.warmWhite,
  surface: colors.cream,
  text: colors.neutral[800],
  textSecondary: colors.neutral[500],
  border: colors.neutral[200],
  primary: colors.plum[500],
  accent: colors.gold[400],
} as const;

// Dark theme
export const darkTheme = {
  background: "#1E1A1E",
  surface: "#262226",
  text: "#F0EAF0",
  textSecondary: "#9C949C",
  border: "#363236",
  primary: colors.plum[500],
  accent: colors.gold[500],
} as const;

export type Theme = typeof lightTheme;
