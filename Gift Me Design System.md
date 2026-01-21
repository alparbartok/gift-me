# Gift me! — Project Design Guidelines

> This document provides design system instructions for Claude Code to implement consistent UI across the Gift me! mobile app.

## Brand Identity

**App Name:** Gift me!
**Tagline:** "Wishes made simple"
**Personality:** Elegant, warm, celebratory, premium but accessible

## Color Palette

### Light Mode

```typescript
export const colors = {
  // Primary - Plum (elegant, warm)
  plum: {
    50: '#F7F4F7',   // backgrounds, subtle fills
    100: '#EDE6ED',  // hover states, cards
    200: '#DBC9DB',  // borders, dividers
    300: '#C4A6C4',  // secondary buttons
    400: '#AB84AB',  // icons, accents
    500: '#9B7E9B',  // PRIMARY - buttons, links, key actions
    600: '#7A5C7A',  // hover on primary
    700: '#5E455E',  // pressed states
    800: '#432F43',  // text on light plum bg
    900: '#2D1F2D',  // high contrast text
  },

  // Accent - Gold (premium, celebratory)
  gold: {
    50: '#FBF7EF',
    100: '#F5EBDA',
    200: '#EBD7B5',
    300: '#E0C28F',
    400: '#D4A853',  // ACCENT - celebrations, success highlights
    500: '#C4943D',  // hover
    600: '#A67B2E',  // pressed
    700: '#7D5C22',  // text on gold bg
  },

  // Neutrals - Warm gray with plum undertone
  neutral: {
    100: '#F0ECF0',  // subtle borders
    200: '#E2DCE2',  // dividers
    300: '#CCC4CC',  // disabled states
    400: '#A99BA9',  // placeholder text
    500: '#8A7A8A',  // secondary text
    600: '#6B5C6B',  // body text
    700: '#4D424D',  // headings
    800: '#362E36',  // primary text
    900: '#231E23',  // high emphasis
  },

  warmWhite: '#FDFBFD',  // page background
  cream: '#FAF7FA',       // card backgrounds

  // Semantic
  success: '#7DB88A',  // soft green
  warning: '#E5A84B',
  error: '#D96B6B',    // soft red
  info: '#6B9BC3',

  // Celebration colors
  giftGold: '#D4A853',
  confetti: {
    pink: '#E8B5C8',
    blue: '#A8C5E2',
    yellow: '#F5E0A3',
    mint: '#A8E2D0',
  },
} as const;
```

### Dark Mode

```typescript
export const darkColors = {
  // Primary - Plum (maintained for brand recognition)
  plum: {
    50: '#2D1F2D',
    100: '#3D2D3D',
    200: '#4D3D4D',
    300: '#6B4D6B',
    400: '#8F6D8F',
    500: '#9B7E9B',  // PRIMARY - unchanged
    600: '#AB84AB',  // hover - lighter in dark
    700: '#C4A6C4',  // pressed
  },

  // Accent - Gold (brighter in dark)
  gold: {
    50: '#2E2820',
    100: '#3D3428',
    200: '#4F4430',
    400: '#D4A853',
    500: '#E5BC6B',  // ACCENT - brighter for dark
  },

  // Backgrounds - Warm charcoal with plum undertone
  bg: {
    primary: '#1E1A1E',    // main background
    secondary: '#262226',  // cards, elevated surfaces
    tertiary: '#2E2A2E',   // modals, dropdowns
    elevated: '#363236',   // floating elements
  },

  // Neutrals
  dark: {
    100: '#363236',  // subtle borders
    200: '#454145',  // dividers
    300: '#5C585C',  // disabled states
    400: '#7A767A',  // placeholder text
    500: '#9C949C',  // secondary text
    600: '#BEB6BE',  // body text
    700: '#DED6DE',  // headings
    800: '#F0EAF0',  // primary text
    900: '#FDFBFD',  // high emphasis
  },

  // Semantic (adjusted for dark)
  success: '#8FC99B',
  warning: '#F0BA5C',
  error: '#E88A8A',
  info: '#8AB5D9',

  // Special
  giftGold: '#E5BC6B',
} as const;
```

## Typography

### Font Families
- **Display/Headings:** Nunito (rounded, friendly, refined)
- **Body/UI:** DM Sans (clean, modern, readable)
- **Accent/Tags:** Quicksand (playful moments)

```typescript
export const typography = {
  fonts: {
    display: 'Nunito',
    body: 'DM Sans',
    accent: 'Quicksand',
  },

  sizes: {
    xs: { fontSize: 12, lineHeight: 16 },    // captions, timestamps
    sm: { fontSize: 14, lineHeight: 20 },    // labels, secondary
    base: { fontSize: 16, lineHeight: 24 },  // body text
    lg: { fontSize: 18, lineHeight: 28 },    // large body
    xl: { fontSize: 20, lineHeight: 28 },    // card titles
    '2xl': { fontSize: 24, lineHeight: 32 }, // section headers
    '3xl': { fontSize: 30, lineHeight: 36 }, // page titles
    '4xl': { fontSize: 36, lineHeight: 40 }, // hero titles
    '5xl': { fontSize: 48, lineHeight: 52 }, // splash screens
  },

  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
} as const;
```

## Spacing

4px base grid, generous breathing room:

```typescript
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
} as const;
```

## Border Radius

Rounded and friendly — matches brand personality:

```typescript
export const radius = {
  none: 0,
  sm: 6,      // small buttons, tags
  md: 10,     // inputs, small cards
  lg: 14,     // cards, modals
  xl: 18,     // large cards, sheets
  '2xl': 24,  // hero cards, onboarding
  '3xl': 32,  // special containers
  full: 9999, // pills, avatars, FABs
} as const;
```

## Shadows

Warm-tinted with plum undertone for cohesive feel:

```typescript
// Light mode
export const shadows = {
  xs: '0 1px 2px rgba(54, 46, 54, 0.04)',
  sm: '0 2px 4px rgba(54, 46, 54, 0.06), 0 1px 2px rgba(54, 46, 54, 0.04)',
  md: '0 4px 8px rgba(54, 46, 54, 0.08), 0 2px 4px rgba(54, 46, 54, 0.04)',
  lg: '0 8px 16px rgba(54, 46, 54, 0.10), 0 4px 8px rgba(54, 46, 54, 0.06)',
  xl: '0 16px 32px rgba(54, 46, 54, 0.12), 0 8px 16px rgba(54, 46, 54, 0.06)',
  glowPlum: '0 4px 20px rgba(155, 126, 155, 0.25)',
  glowGold: '0 4px 20px rgba(212, 168, 83, 0.20)',
};

// Dark mode
export const darkShadows = {
  xs: '0 1px 2px rgba(0, 0, 0, 0.20)',
  sm: '0 2px 4px rgba(0, 0, 0, 0.25), 0 1px 2px rgba(0, 0, 0, 0.15)',
  md: '0 4px 8px rgba(0, 0, 0, 0.30), 0 2px 4px rgba(0, 0, 0, 0.20)',
  lg: '0 8px 16px rgba(0, 0, 0, 0.35), 0 4px 8px rgba(0, 0, 0, 0.20)',
  xl: '0 16px 32px rgba(0, 0, 0, 0.40), 0 8px 16px rgba(0, 0, 0, 0.25)',
  glowPlum: '0 4px 24px rgba(155, 126, 155, 0.35)',
  glowGold: '0 4px 24px rgba(229, 188, 107, 0.30)',
};
```

## Animation

### Timing & Easing

```typescript
export const animation = {
  duration: {
    instant: 100,    // micro-feedback
    fast: 150,       // button states, toggles
    normal: 250,     // most transitions
    slow: 350,       // modals, page transitions
    slower: 500,     // celebration moments
    celebratory: 800,// confetti, major success
  },

  easing: {
    easeOut: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',    // entrances
    easeIn: 'cubic-bezier(0.55, 0.06, 0.68, 0.19)',     // exits
    easeInOut: 'cubic-bezier(0.45, 0.05, 0.55, 0.95)', // state changes
    bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',        // playful
    spring: 'cubic-bezier(0.43, 0.13, 0.23, 1.16)',    // natural
    gentle: 'cubic-bezier(0.4, 0, 0.2, 1)',            // subtle
  },

  // React Native Reanimated spring configs
  springs: {
    playful: { damping: 12, stiffness: 180, mass: 0.8 },
    gentle: { damping: 20, stiffness: 120, mass: 1 },
    celebration: { damping: 8, stiffness: 200, mass: 0.6 },
  },
} as const;
```

### Key Animation Moments

1. **Adding to Wishlist:** Scale up (1.02) + bounce + mini confetti burst
2. **Sharing List:** Pulse glow + gift icon "flies" to destination
3. **Gift Claimed:** Ribbon "ties" animation + checkmark draws in + gold tint
4. **Buttons:** Scale 0.97 on press, shadow lift on hover
5. **Cards:** Lift on hover (translateY -2px)
6. **Page Transitions:** Slide + shared element transitions
7. **Loading:** Skeleton shimmer with warm gradient

## Component Specifications

### Buttons

```typescript
// Primary Button
{
  backgroundColor: colors.plum[500],
  color: '#FFFFFF',
  borderRadius: radius.full, // pill shape
  paddingVertical: spacing[4],
  paddingHorizontal: spacing[6],
  shadow: shadows.sm,
  // Hover: plum-600, shadow-glow-plum
  // Pressed: plum-700, scale 0.97
  // Disabled: neutral-300 bg
}

// Secondary Button
{
  backgroundColor: colors.plum[100],
  color: colors.plum[700],
  borderWidth: 1.5,
  borderColor: colors.plum[200],
  borderRadius: radius.full,
}

// Icon Button
{
  size: 44, // touch target
  iconSize: 24,
  borderRadius: radius.full,
}
```

### Cards

```typescript
// Wish Item Card
{
  backgroundColor: colors.cream, // light
  // backgroundColor: darkColors.bg.secondary, // dark
  borderRadius: radius.lg,
  padding: spacing[4],
  shadow: shadows.sm,
  // Hover: shadow-md, translateY -2
}

// List Card
{
  backgroundColor: colors.cream,
  borderRadius: radius.xl,
  padding: spacing[5],
  borderWidth: 1,
  borderColor: colors.neutral[100],
}
```

### Inputs

```typescript
{
  backgroundColor: colors.warmWhite,
  borderWidth: 1.5,
  borderColor: colors.neutral[200],
  // Focus: plum-400 border + plum-200 glow (4px spread)
  borderRadius: radius.md,
  paddingVertical: spacing[3.5],
  paddingHorizontal: spacing[4],
}
```

### Tags

```typescript
{
  backgroundColor: colors.plum[100],
  color: colors.plum[700],
  borderRadius: radius.full,
  paddingVertical: spacing[1.5],
  paddingHorizontal: spacing[3],
  fontFamily: typography.fonts.accent,
  fontSize: typography.sizes.sm.fontSize,
}
```

### Bottom Sheet

```typescript
{
  backgroundColor: colors.cream,
  borderTopLeftRadius: radius['2xl'],
  borderTopRightRadius: radius['2xl'],
  padding: spacing[6],
  // Handle: 36x4, neutral-300, radius-full, centered
}
```

## Iconography

- **Library:** Lucide React Native (clean, consistent)
- **Stroke:** 1.5-2px
- **Base size:** 24x24 (also 20x20, 28x28)
- **Filled variants** for selected/active states

### Custom Icons Needed
- Gift box with ribbon bow (primary brand icon)
- Wishlist star with sparkle
- Claim checkmark in gift tag
- Share: gift box with motion lines

## Illustration Style

- Soft, rounded shapes (no sharp corners)
- Muted pastel palette (brand colors)
- Subtle grain/noise texture
- Simple, abstracted forms
- Gentle drop shadows
- Elegant but NOT stuffy

**Use for:** Empty states, onboarding, success moments, errors

## Accessibility Requirements

- WCAG AA contrast minimums (4.5:1 body, 3:1 large)
- 44x44px minimum touch targets
- 8px minimum spacing between targets
- Respect `prefers-reduced-motion`
- All icons have labels
- Logical heading hierarchy

## Implementation Notes

### Dark Mode
- Use semantic tokens that auto-switch
- Primary plum stays same for recognition
- Warm charcoal backgrounds with plum undertone (never pure black)
- 250ms transition on color changes
- Preload user preference before render

### Performance
- Use skeleton screens with shimmer
- Lazy load illustrations
- Preload Lottie animations for key moments
- Optimize confetti particle count (3-5 for small, 15-20 for big celebrations)

---

## Quick Copy: Tailwind-style Config

```typescript
// tailwind.config.ts or theme config
export const theme = {
  colors: {
    plum: {
      50: '#F7F4F7',
      100: '#EDE6ED',
      200: '#DBC9DB',
      300: '#C4A6C4',
      400: '#AB84AB',
      500: '#9B7E9B',
      600: '#7A5C7A',
      700: '#5E455E',
      800: '#432F43',
      900: '#2D1F2D',
    },
    gold: {
      50: '#FBF7EF',
      100: '#F5EBDA',
      200: '#EBD7B5',
      300: '#E0C28F',
      400: '#D4A853',
      500: '#C4943D',
      600: '#A67B2E',
      700: '#7D5C22',
    },
    neutral: {
      100: '#F0ECF0',
      200: '#E2DCE2',
      300: '#CCC4CC',
      400: '#A99BA9',
      500: '#8A7A8A',
      600: '#6B5C6B',
      700: '#4D424D',
      800: '#362E36',
      900: '#231E23',
    },
    warmWhite: '#FDFBFD',
    cream: '#FAF7FA',
  },
  fontFamily: {
    display: ['Nunito', 'sans-serif'],
    body: ['DM Sans', 'sans-serif'],
    accent: ['Quicksand', 'sans-serif'],
  },
  borderRadius: {
    sm: '6px',
    md: '10px',
    lg: '14px',
    xl: '18px',
    '2xl': '24px',
    '3xl': '32px',
    full: '9999px',
  },
};
```

---

*Gift me! Design System — Plum & Gold Edition — Ready for Claude Code Implementation*
