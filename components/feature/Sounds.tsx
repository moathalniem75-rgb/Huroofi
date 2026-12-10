import { StyleSheet, View } from 'react-native';
import { Screen, Card, ArabicText, SectionHeading, Icon } from '@/components/ui/Kit';
import { LetterGrid } from './LetterGrid';
import { colors, fonts, space } from '@/constants/theme';
import { useLetterSounds } from '@/hooks/useLetterSounds';

interface SoundsProps {}

export function Sounds({}: SoundsProps) {
  const { letters, selected, selectLetter, statusText, playbackState, muted, ready } = useLetterSounds();
  const failed = playbackState === 'error' && !muted;

  return (
    <Screen title="أصوات الحروف" subtitle="تسجيلات مضمّنة · اسمع وردّد">
      <Card color={colors.mint}>
        <ArabicText style={styles.title}>اسمع الحرف وردّده</ArabicText>
        <ArabicText style={styles.description}>
          المس بطاقة الحرف واستمع ثم ردّد. الأصوات محفوظة داخل التطبيق وتعمل دون إنترنت.
        </ArabicText>
      </Card>
      {muted ? (
        <Card color={colors.yellow}>
          <ArabicText>الصوت مكتوم من إعدادات ولي الأمر.</ArabicText>
        </Card>
      ) : null}
      <SectionHeading title="حروفنا من أ إلى ي" />
      <LetterGrid
        items={letters}
        sounds
        selected={selected}
        disabled={!ready}
        onSelect={selectLetter}
      />
      {selected ? (
        <Card color={failed ? colors.pink : colors.surface}>
          <View accessibilityLiveRegion="polite" style={styles.status}>
            <Icon name={failed ? 'alert-circle-outline' : muted ? 'volume-off' : 'volume-high'} color={failed ? colors.error : colors.primary} />
            <ArabicText style={[styles.statusText, failed ? styles.error : null]}>{statusText}</ArabicText>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 34 },
  description: { fontSize: 16, lineHeight: 28, color: colors.primary },
  status: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  statusText: { flex: 1 },
  error: { color: colors.error },
});
