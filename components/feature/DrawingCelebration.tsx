import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Kit';
import { colors } from '@/constants/theme';

// Fixed, repeatable scatter positions keep render-time randomness out of the UI.
const particles = Array.from({ length: 28 }, (_, index) => ({
  x: 0.07 + ((index * 11) % 28) / 27 * 0.86,
  y: 0.06 + ((index * 9) % 28) / 27 * 0.88,
  size: 16 + (index % 4) * 6,
  turn: (index % 2 ? 1 : -1) * (90 + index * 13),
  color: [colors.gold, colors.primary, colors.red][index % 3],
}));

interface DrawingCelebrationProps { completed: boolean }
export const DrawingCelebration = memo(function DrawingCelebration({ completed }: DrawingCelebrationProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState({ width: 375, height: 667 });

  useEffect(() => {
    progress.setValue(0);
    opacity.setValue(0);
    if (!completed) return;
    const animation = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.delay(640),
        Animated.timing(opacity, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ]),
    ]);
    animation.start();
    return () => {
      animation.stop();
      opacity.setValue(0);
    };
  }, [completed, progress, opacity]);

  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={styles.overlay}
      onLayout={event => setSize({ width: Math.max(1, event.nativeEvent.layout.width), height: Math.max(1, event.nativeEvent.layout.height) })}>
      {particles.map((particle, index) => (
        <Animated.View key={index} style={[styles.particle, {
          left: size.width * particle.x - particle.size / 2,
          top: size.height * particle.y - particle.size / 2,
          opacity,
          transform: [
            { translateX: progress.interpolate({ inputRange: [0, 0.48, 1], outputRange: [(0.5 - particle.x) * size.width * 0.7, 0, (particle.x - 0.5) * 22] }) },
            { translateY: progress.interpolate({ inputRange: [0, 0.48, 1], outputRange: [(0.48 - particle.y) * size.height * 0.7, 0, 56 + index % 5 * 10] }) },
            { scale: progress.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0.3, 1, 0.75] }) },
            { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${particle.turn}deg`] }) },
          ],
        }]}>
          <Icon name="star" size={particle.size} color={particle.color}/>
        </Animated.View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', zIndex: 20 },
  particle: { position: 'absolute' },
});
