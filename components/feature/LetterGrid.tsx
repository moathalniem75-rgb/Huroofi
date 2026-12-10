import { memo, useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, View, type ListRenderItem } from 'react-native';
import { ArabicText, Stars, Icon } from '@/components/ui/Kit';
import { letters, type Letter } from '@/services/letters';
import { colors, fonts, pastels, radii, space } from '@/constants/theme';

interface LetterGridProps {
  items?: Letter[];
  sounds?: boolean;
  stars?: Record<string, number>;
  selected?: number;
  disabled?: boolean;
  onSelect: (letter: Letter) => void;
}

export const LetterGrid = memo(function LetterGrid({
  items = letters, sounds = false, stars = {}, selected, disabled = false, onSelect,
}: LetterGridProps) {
  const renderLetter = useCallback<ListRenderItem<Letter>>(({ item, index }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${sounds ? '، صوت الفتحة' : `، ${stars[item.id] || 0} نجوم`}`}
      accessibilityState={{ selected: selected === item.id, disabled }}
      disabled={disabled}
      onPress={() => onSelect(item)}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: sounds ? colors.surface : pastels[index % 4] },
        selected === item.id ? styles.selected : null,
        disabled ? styles.disabled : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <ArabicText style={styles.letter}>{item.letter}{sounds ? 'َ' : ''}</ArabicText>
      <ArabicText style={styles.name}>{sounds ? 'صوت الفتحة' : item.name}</ArabicText>
      {sounds
        ? <View style={styles.speaker}><Icon name="volume-high" size={20} /></View>
        : <Stars count={stars[item.id] || 0} size={16} />}
    </Pressable>
  ), [sounds, stars, selected, disabled, onSelect]);

  return (
    <FlatList
      data={items}
      numColumns={4}
      scrollEnabled={false}
      keyExtractor={item => String(item.id)}
      extraData={{ selected, disabled, stars }}
      style={styles.list}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.grid}
      renderItem={renderLetter}
    />
  );
});

const styles = StyleSheet.create({
  // Keep logical data in alphabet order; reverse only each visual row so its
  // first letter appears on the right. Do not reverse or sort the data array.
  list: { direction: 'ltr' },
  grid: { gap: space.md },
  row: { direction: 'ltr', flexDirection: 'row-reverse', gap: space.xs },
  tile: {
    flex: 1, minHeight: 134, paddingVertical: space.sm, borderRadius: radii.small,
    alignItems: 'center', justifyContent: 'center', gap: space.xs,
    borderWidth: 2, borderColor: colors.transparent,
  },
  selected: { borderColor: colors.primary },
  letter: { fontSize: 40, lineHeight: 59, fontFamily: fonts.bold, color: colors.primary, textAlign: 'center' },
  name: { fontSize: 12, lineHeight: 20, color: colors.subtle, textAlign: 'center' },
  speaker: { paddingTop: space.xs },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
});
