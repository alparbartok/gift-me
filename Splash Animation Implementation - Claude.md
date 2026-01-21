# Gift me! — Splash Screen Animation Implementation

## Animation: Sparkle Burst

A magical "unwrapping" animation where the gift box appears, the lid tilts open, golden sparkles radiate outward, and the app title reveals.

---

## Animation Sequence

```
Timeline (total ~2 seconds):

0ms     → Box fades in + scales up (0.5 → 1.0)
200ms   → Step 1 complete
500ms   → Lid tilts open (rotates Z -8°, X -25°, lifts up)
800ms   → Golden glow appears behind box
1000ms  → Sparkles burst outward in radial pattern
1300ms  → Text fades in with slight bounce
2000ms  → Animation complete, ready for transition
```

---

## Visual Specifications

### Colors (from design system)
```typescript
const colors = {
  // Backgrounds
  bgGradientStart: '#F7F4F7',
  bgGradientMid: '#FDFBFD',
  bgGradientEnd: '#F7F4F7',
  
  // Gift box
  boxWhite: '#FFFFFF',
  boxShadow: '#F7F4F7',
  
  // Ribbon & bow (gold)
  goldLight: '#E0C28F',
  goldPrimary: '#D4A853',
  goldDark: '#C4943D',
  
  // Glow effect
  glowColor: 'rgba(212, 168, 83, 0.3)', // gold at 30% opacity
  
  // Text
  titleColor: '#4D424D',    // neutral-700
  subtitleColor: '#8A7A8A', // neutral-500
  
  // Sparkles (gold)
  sparkleColor: '#D4A853',
};
```

### Dimensions (relative to screen)
```typescript
const dimensions = {
  // Gift box
  boxWidth: 120,
  boxHeight: 80,
  boxRadius: 12,
  
  // Lid
  lidWidth: 130,
  lidHeight: 30,
  lidRadius: 10,
  lidOffsetX: -5,  // centered over box
  lidOffsetY: -25, // above box
  
  // Ribbon
  ribbonWidth: 24,
  ribbonRadius: 4,
  horizontalRibbonHeight: 14,
  
  // Bow
  bowLoopWidth: 28,
  bowLoopHeight: 20,
  bowKnotWidth: 18,
  bowKnotHeight: 14,
  
  // Sparkles
  sparkleCount: 8,
  sparkleDistance: 70-85, // radius from center
  sparkleSize: 10-16,
};
```

### Sparkle Positions (radial burst)
```typescript
const sparkles = [
  { angle: 0,   distance: 80, size: 16, delay: 0 },
  { angle: 45,  distance: 70, size: 12, delay: 50 },
  { angle: 90,  distance: 85, size: 14, delay: 100 },
  { angle: 135, distance: 75, size: 10, delay: 150 },
  { angle: 180, distance: 80, size: 15, delay: 80 },
  { angle: 225, distance: 70, size: 11, delay: 120 },
  { angle: 270, distance: 85, size: 13, delay: 60 },
  { angle: 315, distance: 75, size: 12, delay: 100 },
];

// Calculate x,y from angle:
// x = Math.cos(angle * Math.PI / 180) * distance
// y = Math.sin(angle * Math.PI / 180) * distance
```

---

## React Native Implementation (Reanimated 3)

```typescript
// SplashAnimation.tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  withSequence,
  Easing,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Animation config
const SPRING_CONFIG = {
  damping: 12,
  stiffness: 180,
  mass: 0.8,
};

const TIMING_CONFIG = {
  duration: 600,
  easing: Easing.bezier(0.34, 1.56, 0.64, 1),
};

// Sparkle data
const SPARKLES = [
  { angle: 0, distance: 80, size: 16, delay: 0 },
  { angle: 45, distance: 70, size: 12, delay: 50 },
  { angle: 90, distance: 85, size: 14, delay: 100 },
  { angle: 135, distance: 75, size: 10, delay: 150 },
  { angle: 180, distance: 80, size: 15, delay: 80 },
  { angle: 225, distance: 70, size: 11, delay: 120 },
  { angle: 270, distance: 85, size: 13, delay: 60 },
  { angle: 315, distance: 75, size: 12, delay: 100 },
];

interface SplashAnimationProps {
  onAnimationComplete?: () => void;
}

export const SplashAnimation: React.FC<SplashAnimationProps> = ({ 
  onAnimationComplete 
}) => {
  // Shared values for animation stages
  const boxProgress = useSharedValue(0);
  const lidProgress = useSharedValue(0);
  const glowProgress = useSharedValue(0);
  const sparkleProgress = useSharedValue(0);
  const textProgress = useSharedValue(0);

  useEffect(() => {
    // Animation sequence
    boxProgress.value = withSpring(1, SPRING_CONFIG);
    
    lidProgress.value = withDelay(500, withSpring(1, {
      damping: 14,
      stiffness: 150,
      mass: 1,
    }));
    
    glowProgress.value = withDelay(800, withTiming(1, {
      duration: 500,
      easing: Easing.out(Easing.ease),
    }));
    
    sparkleProgress.value = withDelay(1000, withSpring(1, {
      damping: 10,
      stiffness: 200,
      mass: 0.6,
    }));
    
    textProgress.value = withDelay(1300, withSpring(1, SPRING_CONFIG, () => {
      if (onAnimationComplete) {
        runOnJS(onAnimationComplete)();
      }
    }));
  }, []);

  // Animated styles
  const boxAnimatedStyle = useAnimatedStyle(() => ({
    opacity: boxProgress.value,
    transform: [
      { scale: interpolate(boxProgress.value, [0, 1], [0.5, 1]) },
    ],
  }));

  const lidAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(lidProgress.value, [0, 1], [0, -20]) },
      { translateX: interpolate(lidProgress.value, [0, 1], [0, 5]) },
      { rotateZ: `${interpolate(lidProgress.value, [0, 1], [0, -8])}deg` },
      { rotateX: `${interpolate(lidProgress.value, [0, 1], [0, -25])}deg` },
    ],
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowProgress.value,
    transform: [
      { scale: interpolate(glowProgress.value, [0, 1], [0.5, 1.5]) },
    ],
  }));

  const textContainerStyle = useAnimatedStyle(() => ({
    opacity: textProgress.value,
    transform: [
      { translateY: interpolate(textProgress.value, [0, 1], [20, 0]) },
      { scale: interpolate(textProgress.value, [0, 1], [0.9, 1]) },
    ],
  }));

  return (
    <View style={styles.container}>
      {/* Background gradient - use LinearGradient or solid color */}
      <View style={styles.background} />
      
      {/* Central glow effect */}
      <Animated.View style={[styles.glow, glowAnimatedStyle]} />
      
      {/* Sparkles */}
      {SPARKLES.map((sparkle, index) => (
        <Sparkle
          key={index}
          angle={sparkle.angle}
          distance={sparkle.distance}
          size={sparkle.size}
          delay={sparkle.delay}
          progress={sparkleProgress}
        />
      ))}
      
      {/* Gift box container */}
      <Animated.View style={[styles.giftContainer, boxAnimatedStyle]}>
        {/* Box base */}
        <View style={styles.boxBase}>
          {/* Vertical ribbon */}
          <View style={styles.verticalRibbon} />
        </View>
        
        {/* Box lid with bow */}
        <Animated.View style={[styles.lidContainer, lidAnimatedStyle]}>
          <View style={styles.lid}>
            {/* Horizontal ribbon */}
            <View style={styles.horizontalRibbon} />
          </View>
          
          {/* Bow */}
          <View style={styles.bowContainer}>
            <View style={[styles.bowLoop, styles.bowLoopLeft]} />
            <View style={[styles.bowLoop, styles.bowLoopRight]} />
            <View style={styles.bowKnot} />
          </View>
        </Animated.View>
      </Animated.View>
      
      {/* Text */}
      <Animated.View style={[styles.textContainer, textContainerStyle]}>
        <Text style={styles.title}>Gift me!</Text>
        <Text style={styles.subtitle}>Wishes made simple</Text>
      </Animated.View>
    </View>
  );
};

// Sparkle component
interface SparkleProps {
  angle: number;
  distance: number;
  size: number;
  delay: number;
  progress: Animated.SharedValue<number>;
}

const Sparkle: React.FC<SparkleProps> = ({ 
  angle, distance, size, delay, progress 
}) => {
  const x = Math.cos((angle * Math.PI) / 180) * distance;
  const y = Math.sin((angle * Math.PI) / 180) * distance;

  const animatedStyle = useAnimatedStyle(() => {
    const delayedProgress = Math.max(0, progress.value - delay / 1000);
    
    return {
      opacity: interpolate(delayedProgress, [0, 0.5, 1], [0, 0.9, 0.8]),
      transform: [
        { 
          translateX: interpolate(delayedProgress, [0, 1], [0, x]) 
        },
        { 
          translateY: interpolate(delayedProgress, [0, 1], [0, y]) 
        },
        { 
          scale: interpolate(delayedProgress, [0, 0.5, 1], [0, 1.2, 1]) 
        },
        { 
          rotate: `${interpolate(delayedProgress, [0, 1], [0, angle])}deg` 
        },
      ],
    };
  });

  return (
    <Animated.View 
      style={[
        styles.sparkle, 
        { width: size, height: size },
        animatedStyle
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 0L14 10L24 12L14 14L12 24L10 14L0 12L10 10L12 0Z"
          fill="#D4A853"
        />
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FDFBFD',
    // For gradient, use expo-linear-gradient or react-native-linear-gradient:
    // colors={['#F7F4F7', '#FDFBFD', '#F7F4F7']}
  },
  glow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(212, 168, 83, 0.25)',
  },
  sparkle: {
    position: 'absolute',
  },
  giftContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxBase: {
    width: 120,
    height: 80,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#432F43',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
  },
  verticalRibbon: {
    position: 'absolute',
    left: '50%',
    marginLeft: -12,
    top: -25,
    width: 24,
    height: 130,
    backgroundColor: '#D4A853',
    borderRadius: 4,
  },
  lidContainer: {
    position: 'absolute',
    top: -25,
    alignItems: 'center',
  },
  lid: {
    width: 130,
    height: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    shadowColor: '#432F43',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  horizontalRibbon: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    height: 14,
    backgroundColor: '#D4A853',
    borderRadius: 3,
  },
  bowContainer: {
    position: 'absolute',
    top: -25,
    width: 50,
    height: 30,
    alignItems: 'center',
  },
  bowLoop: {
    position: 'absolute',
    width: 28,
    height: 20,
    backgroundColor: '#D4A853',
    borderRadius: 14,
    top: 6,
  },
  bowLoopLeft: {
    left: -3,
    transform: [{ rotate: '-20deg' }],
  },
  bowLoopRight: {
    right: -3,
    transform: [{ rotate: '20deg' }],
  },
  bowKnot: {
    position: 'absolute',
    width: 18,
    height: 14,
    backgroundColor: '#C4943D',
    borderRadius: 9,
    top: 10,
  },
  textContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Nunito-Bold', // Make sure font is loaded
    fontSize: 36,
    fontWeight: '700',
    color: '#4D424D',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'DMSans-Regular', // Make sure font is loaded
    fontSize: 16,
    color: '#8A7A8A',
  },
});

export default SplashAnimation;
```

---

## Expo Integration

### Using with expo-splash-screen

```typescript
// App.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { SplashAnimation } from './components/SplashAnimation';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);
  const [showAnimatedSplash, setShowAnimatedSplash] = useState(true);

  useEffect(() => {
    async function prepare() {
      try {
        // Load fonts
        await Font.loadAsync({
          'Nunito-Bold': require('./assets/fonts/Nunito-Bold.ttf'),
          'Nunito-SemiBold': require('./assets/fonts/Nunito-SemiBold.ttf'),
          'DMSans-Regular': require('./assets/fonts/DMSans-Regular.ttf'),
          'DMSans-Medium': require('./assets/fonts/DMSans-Medium.ttf'),
        });
        
        // Load other resources...
        
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      // Hide the native splash screen
      await SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  const handleAnimationComplete = () => {
    // Transition to main app
    setShowAnimatedSplash(false);
  };

  if (!appIsReady) {
    return null;
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
      {showAnimatedSplash ? (
        <SplashAnimation onAnimationComplete={handleAnimationComplete} />
      ) : (
        // Your main app content
        <MainApp />
      )}
    </View>
  );
}
```

---

## Lottie Alternative

If you prefer to use Lottie, export the animation from After Effects with these keyframes:

### After Effects Timeline
```
0-200ms:   Box scale 0.5→1.0, opacity 0→1 (ease out back)
500-800ms: Lid rotateZ 0→-8°, rotateX 0→-25°, translateY 0→-20px (ease out back)
800-1200ms: Glow scale 0.5→1.5, opacity 0→1 (ease out)
1000-1400ms: Sparkles burst outward (staggered, ease out back)
1300-1700ms: Text translateY 20→0, opacity 0→1, scale 0.9→1 (ease out back)
```

### Lottie Usage
```typescript
import LottieView from 'lottie-react-native';

<LottieView
  source={require('./assets/splash-animation.json')}
  autoPlay
  loop={false}
  onAnimationFinish={handleAnimationComplete}
  style={{ width: 300, height: 400 }}
/>
```

---

## Dark Mode Variant

For dark mode, update these colors:

```typescript
const darkColors = {
  bgGradientStart: '#262226',
  bgGradientMid: '#1E1A1E',
  bgGradientEnd: '#262226',
  
  boxBase: '#363236',
  boxShadow: '#000000',
  
  // Gold stays the same
  goldLight: '#E0C28F',
  goldPrimary: '#D4A853',
  goldDark: '#C4943D',
  
  glowColor: 'rgba(212, 168, 83, 0.35)', // slightly more visible
  
  titleColor: '#F0EAF0',
  subtitleColor: '#9C949C',
  
  sparkleColor: '#D4A853',
};
```

---

## Summary for Claude Code

1. **Install dependencies:**
   ```bash
   npx expo install react-native-reanimated react-native-svg expo-splash-screen expo-font
   ```

2. **Add to babel.config.js:**
   ```javascript
   plugins: ['react-native-reanimated/plugin'],
   ```

3. **Copy the SplashAnimation component** from above

4. **Load fonts** (Nunito, DM Sans) in your app

5. **Integrate with expo-splash-screen** to hide native splash and show animated one

6. **Test and adjust timing** if needed (all delays are in the useEffect)

---

*Animation spec for Gift me! — Sparkle Burst Splash Screen*
