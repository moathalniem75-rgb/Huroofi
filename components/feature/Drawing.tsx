import { useState, useMemo, useRef, useEffect, useCallback, Fragment } from 'react';
import { View, StyleSheet, FlatList, Pressable, PanResponder, Animated, Platform, ActivityIndicator, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { Screen, Card, ArabicText, Button, Icon, Stars } from '@/components/ui/Kit';
import { useDrawing } from '@/hooks/useDrawing';
import { DrawingCelebration } from './DrawingCelebration';
import { useDrawingLock } from '@/hooks/useDrawingLock';
import { useProgress } from '@/hooks/useProgress';
import { letters, arabicNumber } from '@/services/letters';
import { colors, fonts, space, radii } from '@/constants/theme';

interface DrawingProps { initialId: number }
export function Drawing({ initialId }: DrawingProps) {
  const [id, setId] = useState(initialId);
  const letter = letters[id - 1];
  const game = useDrawing(id);
  const lock = useDrawingLock();
  const { progress } = useProgress();
  const [size, setSize] = useState({ width: 300, height: 300 });
  const current = useRef({ game, lock, size });
  current.current = { game, lock, size };
  const pop = useRef(new Animated.Value(1)).current;
  const finishDrawing = useCallback(() => {
    try { current.current.game.end(); }
    finally { current.current.lock.stop(); }
  }, []);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => current.current.game.ready,
    onStartShouldSetPanResponderCapture: () => current.current.game.ready,
    onMoveShouldSetPanResponder: () => current.current.game.ready,
    onMoveShouldSetPanResponderCapture: () => current.current.game.ready,
    onShouldBlockNativeResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: event => {
      if (!current.current.game.ready) return;
      current.current.lock.start();
      const { locationX, locationY } = event.nativeEvent;
      current.current.game.begin({ x: locationX * 300 / Math.max(1, current.current.size.width),
        y: locationY * 300 / Math.max(1, current.current.size.height) });
    },
    onPanResponderMove: event => {
      const { locationX, locationY } = event.nativeEvent;
      current.current.game.move({ x: locationX * 300 / Math.max(1, current.current.size.width),
        y: locationY * 300 / Math.max(1, current.current.size.height) });
    },
    onPanResponderRelease: finishDrawing,
    onPanResponderTerminate: finishDrawing,
  }), [finishDrawing]);
  useEffect(() => {
    if (!game.done) return;
    const animation = Animated.sequence([
      Animated.timing(pop, { toValue: 1.18, duration: 140, useNativeDriver: true }),
      Animated.timing(pop, { toValue: 1, duration: 140, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [game.done, pop]);

  return (
    <View style={styles.root}>
    <Screen title="لعبة رسم الحروف" subtitle="٢٨ حرفًا · نتعلّم خطوة بخطوة" scrollEnabled={!lock.locked} navigationLocked={lock.locked}>
      <Card color={colors.mint}>
        <View style={styles.heading}>
          <View style={styles.badge}><Icon name="pencil" size={35}/><ArabicText style={styles.smallLetter}>{letter.letter}</ArabicText></View>
          <View style={styles.flex}><ArabicText style={styles.title}>نرسم حرف {letter.name}</ArabicText><ArabicText style={styles.description}>إصبعك هو القلم، هيا نبدأ!</ArabicText></View>
        </View>
        <View style={styles.picker}>
          <FlatList data={letters} horizontal inverted scrollEnabled={!lock.locked} keyExtractor={item => String(item.id)} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerContent}
            renderItem={({ item }) => <Pressable disabled={lock.locked} accessibilityRole="button" accessibilityLabel={`نرسم ${item.name}`} accessibilityState={{ selected: id === item.id, disabled: lock.locked }} onPress={() => setId(item.id)} style={({ pressed }) => [styles.chip, id === item.id ? styles.active : null, pressed ? styles.pressed : null]}>
              <ArabicText style={[styles.chipText, id === item.id ? styles.light : null]}>{item.letter} · {id === item.id ? 'نرسم الآن' : arabicNumber(item.id)}</ArabicText>
              {progress.drawing[item.id] ? <Icon name="star" color={id === item.id ? colors.yellow : colors.gold} size={12}/> : null}
            </Pressable>}/>
        </View>
      </Card>
      <ArabicText style={styles.caption}>الحرف {arabicNumber(id)} من ٢٨ · جسم الحرف ثم النقاط</ArabicText>
      <View style={styles.tabs}>
        <Pressable disabled={lock.locked} accessibilityRole="tab" accessibilityState={{ selected: game.mode === 0, disabled: lock.locked }} onPress={() => game.setMode(0)} style={({ pressed }) => [styles.tab, game.mode === 0 ? styles.active : null, pressed ? styles.pressed : null]}><ArabicText style={[styles.tabText, game.mode === 0 ? styles.light : null]}>١ · مع الدليل</ArabicText></Pressable>
        <Pressable disabled={lock.locked} accessibilityRole="tab" accessibilityState={{ selected: game.mode === 1, disabled: lock.locked }} onPress={() => game.setMode(1)} style={({ pressed }) => [styles.tab, game.mode === 1 ? styles.active : null, pressed ? styles.pressed : null]}><ArabicText style={[styles.tabText, game.mode === 1 ? styles.light : null]}>٢ · أرسم وحدي</ArabicText></Pressable>
      </View>
      <View style={styles.canvasCard}>
        <View style={styles.canvasHeader}><ArabicText style={styles.description}>حرف {letter.name}</ArabicText><ArabicText style={styles.smallLetter}>{letter.letter}</ArabicText></View>
        <View accessibilityLabel={`لوحة رسم حرف ${letter.name}، ${game.guide.referenceTrace ? 'ابدأ من النقطة الوردية واتبع السهم' : 'ابدأ من النقطة ١'}`} style={[styles.canvas, styles.webCanvas]}
          onTouchStart={() => { if (game.ready) lock.start(); }} onTouchCancel={finishDrawing}
          onLayout={event => setSize({ width: Math.max(1, event.nativeEvent.layout.width), height: Math.max(1, event.nativeEvent.layout.height) })}
          {...responder.panHandlers}>
          <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 300 300">
            {game.guide.referenceTrace ? <>
              {game.mode === 0 ? <>
                <Path d={game.guide.referenceTrace.bodyPath} fill="none" stroke={colors.black} strokeWidth={4.5} strokeDasharray="5 9" strokeLinecap="round" strokeLinejoin="round"/>
                {game.guide.referenceTrace.dotPaths.map((path, index) => <Path key={`reference-dot-${index}`} d={path} fill="none" stroke={game.covered > game.guide.strokes[0].length + index ? colors.primary : colors.black} strokeWidth={4.5} strokeDasharray="5 7" strokeLinecap="round" strokeLinejoin="round"/>)}
                {game.guide.strokes[0].map((point, index) => index < game.covered
                  ? <Circle key={`reference-reached-${index}`} cx={point.x} cy={point.y} r={3} fill={colors.primary}/>
                  : null)}
              </> : null}
              <Circle cx={game.guide.strokes[0][0].x} cy={game.guide.strokes[0][0].y} r={7} fill={colors.pink}/>
              <Path d={game.guide.referenceTrace.arrowPath} fill="none" stroke={colors.pink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"/>
            </> : null}
            {game.mode === 0 && game.guide.fontPath ? <Path d={game.guide.fontPath} fill={colors.primary} fillRule="evenodd" opacity={0.10}/> : null}
            {game.mode === 0 && game.guide.fontDerived ? <>
              {game.guide.targets.map((point, index) => {
                if (game.guide.closedLoop && index === game.guide.targets.length - 1) return null;
                const start = index === 0, reached = index < game.covered;
                return <Fragment key={`font-guide-${index}`}>
                  <Circle cx={point.x} cy={point.y} r={start ? 9 : 5.5} fill={start ? colors.gold : reached ? colors.primary : colors.surface} stroke={start ? colors.gold : colors.primary} strokeWidth={start ? 2 : 1}/>
                  <SvgText x={point.x} y={point.y + 3} fill={start || reached ? colors.white : colors.primary} fontSize={start ? 10 : 8} fontWeight="700" textAnchor="middle">{arabicNumber(index + 1)}</SvgText>
                  {start ? <Circle cx={point.x} cy={point.y} r={13} fill="none" stroke={colors.gold} strokeWidth={2}/> : null}
                </Fragment>;
              })}
            </> : null}
            {game.mode === 0 && !game.guide.fontDerived && !game.guide.referenceTrace ? <>
              {game.guide.targets.map((point, index) => <Circle key={`guide-${index}`} cx={point.x} cy={point.y} r={index < game.covered ? 4.5 : 4} fill={index < game.covered ? colors.primary : colors.trace} opacity={0.65}/>)}
              {game.guide.strokes.map((stroke, index) => <SvgText key={`num-${index}`} x={stroke[0].x} y={stroke[0].y - 13} fill={colors.primary} fontSize={17} textAnchor="middle">{arabicNumber(index + 1)}</SvgText>)}
              {game.guide.dots.map((point, index) => <Fragment key={`dot-${index}`}>
                <Circle cx={point.x} cy={point.y} r={7} fill={colors.trace}/>
                <SvgText x={point.x} y={point.y + 24} fill={colors.primary} fontSize={12} textAnchor="middle">{arabicNumber(game.guide.strokes.length + index + 1)}</SvgText>
              </Fragment>)}
            </> : null}
            {game.paths.map((stroke, index) => stroke.length === 1
              ? <Circle key={`path-${index}`} cx={stroke[0].x} cy={stroke[0].y} r={5} fill={colors.primary}/>
              : <Polyline key={`path-${index}`} points={stroke.map(point => `${point.x},${point.y}`).join(' ')} stroke={colors.primary} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none"/>)}
          </Svg>
          {!game.ready && game.fontLoading ? <View pointerEvents="none" style={styles.fontLoading}><ActivityIndicator color={colors.primary}/><ArabicText style={styles.description}>نجهّز نقاط الحرف من الخط المحلي…</ArabicText></View> : null}
        </View>
      </View>
      {!game.ready && game.fontError ? <Card color={colors.yellow}><ArabicText style={styles.description}>{game.fontError}</ArabicText><Button secondary title="إعادة تجهيز الدليل" onPress={game.retryFont}/></Card> : null}
      {game.guide.fontDerived && game.ready ? <ArabicText style={styles.description}>{game.guide.closedLoop
        ? 'ابدأ من ١ داخل الدائرة الذهبية، واتبع الأرقام ثم أغلق الحلقة بالعودة إلى ١.'
        : game.guide.dots.length > 0
          ? 'ابدأ من ١ داخل الدائرة الذهبية. اتبع الأرقام، ثم ارفع إصبعك قبل نقطة الحرف الأخيرة.'
          : 'ابدأ من ١ داخل الدائرة الذهبية، واتبع الأرقام حتى نهاية جسم الحرف. لا توجد نقطة لهذا الحرف.'}</ArabicText> : null}
      {game.guide.referenceTrace && game.ready ? <ArabicText style={styles.description}>ابدأ من النقطة الوردية، واتبع السهم حتى نهاية المسار.{game.guide.dots.length > 0 ? ' ثم ارفع إصبعك والمس النقطة المعيّنة.' : ' لا توجد نقطة لهذا الحرف.'}</ArabicText> : null}
      {game.done ? <Animated.View style={{ transform: [{ scale: pop }] }}><Stars count={3} size={40}/></Animated.View> : null}
      {game.message ? <Card color={game.done ? colors.yellow : colors.mint}><ArabicText style={styles.description}>{game.message}</ArabicText></Card> : null}
      <View style={styles.controls}>
        <View style={styles.flex}><Button title="امسح وحاول مجددًا" secondary icon="eraser" disabled={lock.locked} onPress={game.reset}/></View>
        <View style={styles.flex}><Button title={id === 28 ? 'الحرف الأول' : 'الحرف التالي'} disabled={lock.locked} onPress={() => setId(id === 28 ? 1 : id + 1)}/></View>
      </View>
      <ArabicText style={styles.notice}>{game.guide.referenceTrace ? 'ابدأ من النقطة الوردية واتبع السهم. رسومك لا تُحفظ في ملفات أو الصور.' : 'ابدأ من اليمين واتبع الأرقام. رسومك لا تُحفظ في ملفات أو الصور.'}</ArabicText>
    </Screen>
    <DrawingCelebration completed={game.done}/>
    </View>
  );
}
const webCanvas = Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none', overscrollBehavior: 'none' } as unknown as ViewStyle : {};
const styles = StyleSheet.create({
  root: { flex: 1 },
  heading: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  badge: { height: 68, width: 60, backgroundColor: colors.surface, borderRadius: radii.small, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 }, title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 35 },
  description: { fontSize: 13, color: colors.primary }, smallLetter: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 35, color: colors.primary },
  picker: { height: 58, marginTop: space.sm }, pickerContent: { alignItems: 'center', gap: space.xs },
  chip: { minHeight: 48, paddingHorizontal: space.md, borderRadius: radii.pill, backgroundColor: colors.surface, flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  chipText: { fontFamily: fonts.bold, fontSize: 11, color: colors.primary }, active: { backgroundColor: colors.primary }, light: { color: colors.white },
  caption: { fontFamily: fonts.bold, fontSize: 15 }, tabs: { flexDirection: 'row-reverse', backgroundColor: colors.mint, padding: 5, borderRadius: radii.pill, gap: 5 },
  tab: { flex: 1, minHeight: 48, borderRadius: radii.pill, justifyContent: 'center', alignItems: 'center' }, tabText: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  canvasCard: { borderWidth: 2, borderColor: colors.mint, borderRadius: radii.card, overflow: 'hidden', backgroundColor: colors.white },
  canvasHeader: { backgroundColor: colors.mint, paddingHorizontal: space.md, paddingVertical: space.xs, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  canvas: { width: '100%', aspectRatio: 1, backgroundColor: colors.white }, webCanvas,
  fontLoading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  controls: { flexDirection: 'row-reverse', gap: space.xs }, notice: { fontSize: 11, lineHeight: 23, color: colors.subtle, textAlign: 'center' }, pressed: { opacity: 0.7 },
});
