import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';
import type { BlockKind } from '@/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface BarItem {
  kind: BlockKind;
  label: string;
  accessibilityLabel: string;
  icon: IconName;
  emphasized?: boolean;
}

/**
 * Text is never one of these: a normal text line is always waiting at the end
 * of the note, so the bar only offers the blocks that need a deliberate choice.
 */
const ITEMS: BarItem[] = [
  { kind: 'heading', label: 'Heading', accessibilityLabel: 'Add heading block', icon: 'text' },
  { kind: 'checklist', label: 'List', accessibilityLabel: 'Add checklist block', icon: 'checkbox-outline' },
  { kind: 'code', label: 'Code', accessibilityLabel: 'Add code block', icon: 'code-slash', emphasized: true },
  { kind: 'image', label: 'Image', accessibilityLabel: 'Add image block', icon: 'image-outline', emphasized: true },
];

export function AddBlockBar({ onAdd }: { onAdd: (kind: BlockKind) => void }) {
  const palette = usePalette();

  return (
    <View style={[styles.bar, { backgroundColor: palette.surface, borderTopColor: palette.hairline }]}>
      {ITEMS.map((item, index) => (
        <React.Fragment key={item.kind}>
          {index === 2 ? (
            <View style={[styles.divider, { backgroundColor: palette.hairline }]} />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.accessibilityLabel}
            accessibilityHint={
              item.kind === 'code'
                ? 'Inserts a syntax-highlighted code block with a text line below it'
                : item.kind === 'image'
                  ? 'Picks a photo from your library and adds it to the note'
                  : undefined
            }
            onPress={() => onAdd(item.kind)}
            style={({ pressed }) => [
              styles.item,
              {
                backgroundColor: item.emphasized ? palette.accentSoft : palette.surfaceAlt,
                opacity: pressed ? 0.55 : 1,
              },
            ]}
          >
            <Ionicons
              name={item.icon}
              size={item.kind === 'code' ? 19 : 18}
              color={item.emphasized ? palette.accentText : palette.textSecondary}
            />
            <Text
              style={[
                styles.label,
                { color: item.emphasized ? palette.accentText : palette.textMuted },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 11,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    marginHorizontal: 2,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    letterSpacing: 0.1,
  },
});
