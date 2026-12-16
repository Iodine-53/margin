import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';
import type { BlockKind } from '@/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ITEMS: { kind: BlockKind; label: string; icon: IconName; accessibilityLabel: string }[] = [
  { kind: 'text', label: 'Text', icon: 'text-outline', accessibilityLabel: 'Add text block' },
  { kind: 'heading', label: 'Heading', icon: 'text', accessibilityLabel: 'Add heading block' },
  { kind: 'checklist', label: 'List', icon: 'list-outline', accessibilityLabel: 'Add checklist block' },
  { kind: 'code', label: 'Code', icon: 'code-slash-outline', accessibilityLabel: 'Add code block' },
  { kind: 'image', label: 'Image', icon: 'image-outline', accessibilityLabel: 'Add image block' },
];

export function AddBlockBar({ onAdd }: { onAdd: (kind: BlockKind) => void }) {
  const palette = usePalette();

  return (
    <View style={[styles.bar, { backgroundColor: palette.surface, borderTopColor: palette.hairline }]}>
      {ITEMS.map((item) => (
        <Pressable
          key={item.kind}
          accessibilityRole="button"
          accessibilityLabel={item.accessibilityLabel}
          onPress={() => onAdd(item.kind)}
          style={({ pressed }) => [styles.item, { opacity: pressed ? 0.5 : 1 }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: palette.surfaceAlt }]}>
            <Ionicons name={item.icon} size={18} color={palette.accentText} />
          </View>
          <Text style={[styles.label, { color: palette.textSecondary }]}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  item: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    minWidth: 56,
  },
  iconWrap: {
    width: 38,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
