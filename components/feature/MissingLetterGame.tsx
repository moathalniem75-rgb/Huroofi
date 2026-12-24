import { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Animated, {
  cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { ArabicText, Button, Card, Icon, ProgressBar, Screen, Stars } from '@/components/ui/Kit';
import { colors, fonts, radii, space } from '@/constants/theme';
import { arabicNumber } from '@/services/letters';
import { initialLetterForm, type MissingLetterRound } from '@/services/missingLetterGame';
import { useMissingLetterGame } from '@/hooks/useMissingLetterGame';

interface MissingLetterPictureProps { round: MissingLetterRound }
export const MissingLetterPicture = memo(function MissingLetterPicture({ round }: MissingLetterPictureProps) {
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  return (
    <View style={styles.picture} accessible accessibilityRole="image" accessibilityLabel={round.word}>
      {round.picture && !failed ? (
        <Image source={round.picture} contentFit="contain" transition={200} style={styles.image} onError={onError}/>
      ) : (
        <Text style={styles.emoji}>{round.emoji}</Text>
      )}
    </View>
  );
});

interface MissingLetterChoiceProps {
  letter: string;
  status: 'idle' | 'correct' | 'wrong';
  attempt: number;
  disabled: boolean;
  onChoose: (letter: string) => void;
}
export const MissingLetterChoice = memo(function MissingLetterChoice({
  letter, status, attempt, disabled, onChoose,
}: MissingLetterChoiceProps) {
  const offset = useSharedValue(0);
  const scale = useSharedValue(1);
  useEffect(() => {
    offset.value = 0;
    scale.value = 1;
    if (status === 'wrong') {
      offset.value = withSequence(
        withTiming(-5, { duration: 40 }), withTiming(5, { duration: 40 }),
        withTiming(-4, { duration: 40 }), withTiming(4, { duration: 40 }),
        withTiming(-2, { duration: 40 }), withTiming(0, { duration: 40 }),
      );
    } else if (status === 'correct') {
      scale.value = withSequence(withTiming(1.04, { duration: 160 }), withTiming(1, { duration: 100 }));
    }
    return () => { cancelAnimation(offset); cancelAnimation(scale); };
  }, [attempt, offset, scale, status]);
  const animation = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }, { scale: scale.value }] }));
  const choose = useCallback(() => onChoose(letter), [letter, onChoose]);
  return (
    <Animated.View style={animation}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`حرف ${letter} في أول الكلمة`}
        accessibilityState={{ disabled, selected: status === 'correct' }}
        disabled={disabled}
        onPress={choose}
        style={({ pressed }) => [
          styles.choice,
          status === 'correct' ? styles.correctChoice : null,
          status === 'wrong' ? styles.wrongChoice : null,
          pressed ? styles.pressed : null,
        ]}
      >
        <ArabicText style={[styles.choiceLetter, status === 'correct' ? styles.light : null, status === 'wrong' ? styles.errorText : null]}>
          {initialLetterForm(letter)}
        </ArabicText>
      </Pressable>
    </Animated.View>
  );
});

interface MissingLetterGameProps {}
export function MissingLetterGame({}: MissingLetterGameProps) {
  const router = useRouter();
  const state = useMissingLetterGame();
  const goToMenu = useCallback(() => router.replace('/(tabs)'), [router]);
  const { round, feedback, selected, done, score, total } = state;
  return (
    <Screen
      title="اختر الحرف الناقص في أول الكلمة"
      subtitle={`أحسنت ${arabicNumber(score)} من ${arabicNumber(total)}`}
    >
      <View style={styles.overview}>
        <ArabicText style={styles.roundCount}>{done ? 'أكملت اللعبة!' : `الكلمة ${arabicNumber(state.index + 1)} من ${arabicNumber(total)}`}</ArabicText>
        <ProgressBar value={score / total}/>
      </View>
      {done ? (
        <Card color={colors.mint}>
          <View style={styles.center}><Icon name="star-circle-outline" size={72} color={colors.gold}/></View>
          <ArabicText style={styles.resultTitle}>أحسنت!</ArabicText>
          <ArabicText style={styles.resultScore}>{arabicNumber(score)} من {arabicNumber(total)}</ArabicText>
          <Stars count={3} size={36}/>
          <ArabicText style={styles.encouragement}>كل محاولة خطوة جميلة! اكتشفت الحروف، وأكملت الكلمات.</ArabicText>
          <Button title="العب مرة أخرى" onPress={state.restart}/>
          <Button title="رجوع للقائمة" secondary onPress={goToMenu}/>
        </Card>
      ) : (
        <>
          <Card color={colors.mint}>
            <ArabicText style={styles.instruction}>انظر إلى الصورة، واختر الحرف الناقص.</ArabicText>
            <View style={styles.roundLayout}>
              <View style={styles.imageColumn}>
                <MissingLetterPicture key={round.id} round={round}/>
                <ArabicText style={[styles.word, feedback === 'correct' ? styles.completedWord : null]}>
                  {feedback === 'correct' ? round.word : round.incompleteWord}
                </ArabicText>
              </View>
              <FlatList
                key={round.id}
                data={round.choices}
                keyExtractor={letter => letter}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
                style={styles.choices}
                contentContainerStyle={styles.choiceList}
                renderItem={({ item }) => (
                  <MissingLetterChoice
                    letter={item}
                    status={selected === item ? feedback : 'idle'}
                    attempt={state.attempt}
                    disabled={state.disabled}
                    onChoose={state.choose}
                  />
                )}
              />
            </View>
          </Card>
          <View style={styles.feedback} accessibilityLiveRegion="polite">
            {feedback === 'correct' ? (
              <>
                <ArabicText style={styles.successText}>أحسنت!</ArabicText>
                <Stars count={3} size={28}/>
              </>
            ) : feedback === 'wrong' ? (
              <View style={styles.retryRow}>
                <Icon name="refresh" size={24} color={colors.error}/>
                <ArabicText style={styles.retryText}>حاول مرة أخرى، يمكنك ذلك!</ArabicText>
              </View>
            ) : (
              <ArabicText style={styles.hint}>أي حرف يبدأ هذه الكلمة؟</ArabicText>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  overview: { gap: space.sm },
  roundCount: { fontSize: 16, color: colors.primary, fontFamily: fonts.bold },
  instruction: { fontSize: 16, lineHeight: 28, textAlign: 'center', marginBottom: space.sm },
  roundLayout: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  imageColumn: { flex: 1, alignItems: 'center', gap: space.sm },
  picture: { width: '100%', maxWidth: 260, aspectRatio: 1, borderRadius: radii.small, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  emoji: { fontSize: 76, lineHeight: 100, textAlign: 'center', includeFontPadding: false },
  word: { fontSize: 32, lineHeight: 60, fontFamily: fonts.bold, textAlign: 'center', writingDirection: 'rtl' },
  completedWord: { color: colors.primary },
  choices: { width: 72, flexGrow: 0, flexShrink: 0 },
  choiceList: { gap: space.xs },
  choice: { minHeight: 72, width: 72, borderRadius: radii.small, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  choiceLetter: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 60, textAlign: 'center', color: colors.primary },
  correctChoice: { backgroundColor: colors.primary, borderColor: colors.primary },
  wrongChoice: { backgroundColor: colors.pink, borderColor: colors.error },
  light: { color: colors.white },
  errorText: { color: colors.error },
  pressed: { opacity: 0.72, transform: [{ scale: 0.97 }] },
  feedback: { minHeight: 88, gap: space.xs, alignItems: 'center', justifyContent: 'center' },
  successText: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 40, color: colors.primary },
  retryRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.xs },
  retryText: { flex: 1, fontSize: 16, lineHeight: 28, color: colors.error },
  hint: { fontSize: 16, lineHeight: 28, color: colors.subtle, textAlign: 'center' },
  center: { alignItems: 'center', marginTop: space.sm },
  resultTitle: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 44, textAlign: 'center', color: colors.primary },
  resultScore: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 62, textAlign: 'center', color: colors.primary },
  encouragement: { fontSize: 18, lineHeight: 32, textAlign: 'center', marginVertical: space.sm },
});
