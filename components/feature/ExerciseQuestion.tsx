import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Screen, Card, ArabicText, Button, Stars, ProgressBar, Icon } from '@/components/ui/Kit';
import { colors, fonts, space, radii } from '@/constants/theme';
import { useExercise } from '@/hooks/useExercise';
import { audioName, playAudio } from '@/services/audio';
import { arabicNumber } from '@/services/letters';

interface ExerciseQuestionProps { id: number }
export function ExerciseQuestion({ id }: ExerciseQuestionProps) {
  const state = useExercise(id);
  const { letter, question, score, answer, done } = state;
  const word = letter.words[question];
  const image = state.image;
  return (
    <Screen title={`نكتشف حرف ${letter.name}`} subtitle="في البداية؟ في المنتصف؟ في النهاية؟">
      <Button title={`اسمع اسم حرف ${letter.name}`} secondary icon="volume-high" onPress={() => void playAudio(audioName('name', letter.id))}/>
      <Card color={colors.mint}>
        <View style={styles.progressRow}><ArabicText style={styles.small}>{done ? 'اكتمل التمرين' : `السؤال ${arabicNumber(question + 1)} من ٣`}</ArabicText><Stars count={score}/></View>
        <ProgressBar value={done ? 1 : (question + 1) / 3}/>
      </Card>
      {done ? (
        <Card color={colors.yellow}>
          <View style={styles.center}><Icon name="star-circle-outline" size={70} color={colors.gold}/></View>
          <ArabicText style={styles.result}>أحسنت المحاولة!</ArabicText>
          <ArabicText style={styles.centerText}>جمعت {arabicNumber(score)} من ٣ نجوم. نحفظ أفضل نتيجة لك.</ArabicText>
          <Stars count={score} size={34}/>
          <Button title="نحاول مرة أخرى" onPress={state.restart}/>
        </Card>
      ) : (
        <>
          <Card>
            <View style={styles.illustration}><Image source={image} accessibilityLabel={word.text} style={styles.image} contentFit="contain" transition={200}/></View>
            <ArabicText style={styles.word}>{word.text}</ArabicText>
          </Card>
          <ArabicText style={styles.prompt}>أين يظهر حرف {letter.letter} في الكلمة؟</ArabicText>
          <View style={styles.answers}>
            <View style={styles.flex}><Button title="البداية" secondary={answer !== 0} disabled={answer !== null} onPress={() => state.choose(0)}/></View>
            <View style={styles.flex}><Button title="المنتصف" secondary={answer !== 1} disabled={answer !== null} onPress={() => state.choose(1)}/></View>
            <View style={styles.flex}><Button title="النهاية" secondary={answer !== 2} disabled={answer !== null} onPress={() => state.choose(2)}/></View>
          </View>
          {answer !== null ? <>
            <Card color={answer === word.position ? colors.mint : colors.yellow}><ArabicText>{answer === word.position ? 'أحسنت! اكتشفت مكان الحرف.' : `محاولة جميلة! الحرف في ${['البداية', 'المنتصف', 'النهاية'][word.position]}. نتعلّم معًا.`}</ArabicText></Card>
            <Button title={question === 2 ? 'شاهد نجومك' : 'الكلمة التالية'} onPress={state.next}/>
          </> : null}
        </>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  small: { fontSize: 13, color: colors.primary },
  illustration: { width: 210, height: 210, maxWidth: '100%', alignSelf: 'center', backgroundColor: colors.cream, borderRadius: radii.small, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%' },
  word: { fontSize: 40, lineHeight: 68, textAlign: 'center', fontFamily: fonts.bold },
  prompt: { fontFamily: fonts.bold, textAlign: 'center', fontSize: 18 },
  answers: { flexDirection: 'row-reverse', gap: space.xs }, flex: { flex: 1 },
  center: { alignItems: 'center' }, result: { fontFamily: fonts.bold, fontSize: 25, textAlign: 'center' },
  centerText: { fontSize: 14, textAlign: 'center' },
});
