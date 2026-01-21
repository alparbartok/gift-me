/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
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
        // Semantic colors
        success: "#7DB88A",
        warning: "#E5A84B",
        error: "#D96B6B",
        info: "#6B9BC3",
        // Legacy alias - maps primary to plum for migration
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
        // Legacy gray alias - maps to neutral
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
      },
      fontFamily: {
        display: ["Nunito_700Bold", "System"],
        "display-medium": ["Nunito_500Medium", "System"],
        "display-semibold": ["Nunito_600SemiBold", "System"],
        "display-extrabold": ["Nunito_800ExtraBold", "System"],
        body: ["DMSans_400Regular", "System"],
        "body-medium": ["DMSans_500Medium", "System"],
        "body-semibold": ["DMSans_600SemiBold", "System"],
        "body-bold": ["DMSans_700Bold", "System"],
        accent: ["Quicksand_500Medium", "System"],
        "accent-semibold": ["Quicksand_600SemiBold", "System"],
        "accent-bold": ["Quicksand_700Bold", "System"],
        sans: ["DMSans_400Regular", "System"],
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "18px",
        "2xl": "24px",
        "3xl": "32px",
      },
    },
  },
  plugins: [],
};
