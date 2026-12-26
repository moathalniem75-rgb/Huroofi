import { memo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSplashMotion } from '@/hooks/useLaunchSplash';
import { splashColors } from '@/constants/splashTheme';
import { fonts, space } from '@/constants/theme';

interface LoadingSplashProps {
  onArtworkReady: () => void;
}

interface SplashBalloonProps {
  color: string;
}

const SplashBalloon = memo(function SplashBalloon({ color }: SplashBalloonProps) {
  return <Svg width={42} height={80} viewBox="0 0 42 80" accessible={false}>
    <Path d="M21 47 C12 58 30 65 19 79" fill="none" stroke={splashColors.string} strokeWidth={1.4}/>
    <Path d="M18 46 L24 46 L23 51 L19 51 Z" fill={color}/>
    <Ellipse cx={21} cy={25} rx={18} ry={23} fill={color}/>
    <Path d="M10 22 C10 14 14 10 18 9" fill="none" stroke={splashColors.cloud} strokeWidth={3} strokeLinecap="round" opacity={0.65}/>
  </Svg>;
});

export const LoadingSplash = memo(function LoadingSplash({ onArtworkReady }: LoadingSplashProps) {
  const insets = useSafeAreaInsets();
  const { layout, floats, pulse } = useSplashMotion(insets.top + insets.bottom);

  return <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
    <View style={[styles.main, layout.landscape ? styles.landscape : null]}>
      <View style={[styles.heading, layout.landscape ? styles.landscapeHeading : null]}>
        <Text accessibilityRole="header" style={[styles.title, { fontSize: layout.titleSize }]} adjustsFontSizeToFit minimumFontScale={0.75} numberOfLines={1}>حروفي المرحة</Text>
        <View style={styles.titleDecoration} accessible={false}>
          <View style={[styles.tinyDot, { backgroundColor: splashColors.red }]}/>
          <View style={[styles.tinyDot, styles.middleDot, { backgroundColor: splashColors.yellow }]}/>
          <View style={[styles.tinyDot, { backgroundColor: splashColors.teal }]}/>
        </View>
      </View>
      <View style={styles.sceneArea}>
        <View style={{ width: layout.artSize, height: layout.artSize }}>
          <Image source={require('@/assets/splash/huroofi-playtime.png')} contentFit="contain" transition={200} style={styles.artwork} onLoad={onArtworkReady} onError={onArtworkReady} accessibilityLabel="أطفال سعداء يلعبون مع الحروف العربية تحت سماء زرقاء"/>
          <View style={[styles.letters, { top: layout.artSize * 0.28 }]} accessible={false} pointerEvents="none">
            <Animated.Text style={[styles.letter, { color: splashColors.red, fontSize: layout.letterSize, lineHeight: layout.letterSize * 1.65, transform: [{ translateY: floats[0].interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }, { rotate: '-8deg' }] }]}>أ</Animated.Text>
            <Animated.Text style={[styles.letter, { color: splashColors.yellow, fontSize: layout.letterSize, lineHeight: layout.letterSize * 1.65, transform: [{ translateY: floats[1].interpolate({ inputRange: [0, 1], outputRange: [-4, 4] }) }] }]}>ب</Animated.Text>
            <Animated.Text style={[styles.letter, { color: splashColors.teal, fontSize: layout.letterSize, lineHeight: layout.letterSize * 1.65, transform: [{ translateY: floats[2].interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }, { rotate: '8deg' }] }]}>ت</Animated.Text>
          </View>
          <Animated.View pointerEvents="none" accessible={false} style={[styles.balloonLeft, { transform: [{ translateY: floats[1].interpolate({ inputRange: [0, 1], outputRange: [4, -6] }) }, { rotate: '-10deg' }] }]}><SplashBalloon color={splashColors.balloonPink}/></Animated.View>
          <Animated.View pointerEvents="none" accessible={false} style={[styles.balloonRight, { transform: [{ translateY: floats[2].interpolate({ inputRange: [0, 1], outputRange: [-3, 5] }) }, { rotate: '12deg' }] }]}><SplashBalloon color={splashColors.balloonBlue}/></Animated.View>
        </View>
      </View>
    </View>
    <View style={styles.footer} accessibilityRole="progressbar" accessibilityLabel="جارٍ تجهيز الحروف" accessibilityValue={{ text: 'جارٍ التحميل' }}>
      <View style={styles.loadingDots} accessible={false}>
        <Animated.View style={[styles.loadingDot, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }]}/>
        <Animated.View style={[styles.loadingDot, styles.largeLoadingDot, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }) }]}/>
        <Animated.View style={[styles.loadingDot, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }]}/>
      </View>
      <Text style={styles.loadingText}>نجهّز الحروف...</Text>
    </View>
  </SafeAreaView>;
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: splashColors.sky, alignItems: 'center' },
  main: { flex: 1, width: '100%', maxWidth: 640, justifyContent: 'center', paddingHorizontal: space.md },
  landscape: { flexDirection: 'row-reverse', maxWidth: 960, alignItems: 'center' },
  heading: { alignItems: 'center', paddingTop: space.lg, paddingBottom: space.md },
  landscapeHeading: { flex: 1, paddingHorizontal: space.sm },
  title: { fontFamily: fonts.bold, color: splashColors.title, textAlign: 'center', writingDirection: 'rtl', includeFontPadding: false },
  titleDecoration: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xs },
  tinyDot: { width: 7, height: 7, borderRadius: 4 },
  middleDot: { width: 18, height: 7 },
  sceneArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  artwork: { width: '100%', height: '100%', borderRadius: 32 },
  letters: { position: 'absolute', left: '10%', right: '10%', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-evenly' },
  letter: { fontFamily: fonts.bold, textAlign: 'center', includeFontPadding: false, textShadowColor: splashColors.shadow, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 2 },
  balloonLeft: { position: 'absolute', top: '14%', left: '2%' },
  balloonRight: { position: 'absolute', top: '10%', right: '2%' },
  footer: { width: '100%', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: space.lg },
  loadingDots: { flexDirection: 'row', alignItems: 'center', gap: space.xs, height: 16 },
  loadingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: splashColors.loading },
  largeLoadingDot: { width: 10, height: 10, borderRadius: 5 },
  loadingText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: splashColors.loading, writingDirection: 'rtl', includeFontPadding: false },
});
