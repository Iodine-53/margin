import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';
import type { BlockKind, TextBlockKind } from '@/types';

type KindOption = { id: TextBlockKind | 'checklist'; label: string };

const KIND_OPTIONS: KindOption[] = [
  { id: 'text', label: 'Text' },
  { id: 'heading', label: 'Heading' },
  { id: 'checklist', label: 'List' },
];

export function BlockToolbar({
  kind,
  canMoveUp,
  canMoveDown,
  onKindChange,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  kind: BlockKind;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onKindChange: (kind: TextBlockKind | 'checklist') => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}) {
  const palette = usePalette();
  const isTextual = kind === 'text' || kind === 'heading' || kind === 'checklist';

  return (
    <View style={styles.root}>
      {isTextual ? (
        <View style={[styles.segment, { backgroundColor: palette.surfaceAlt }]}>
          {KIND_OPTIONS.map((option) => {
            const active = option.id === kind;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityLabel={`Turn block into ${option.label}`}
                accessibilityState={{ selected: active }}
                onPress={() => onKindChange(option.id)}
                style={[styles.segmentItem, active && { backgroundColor: palette.surface }]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? palette.text : palette.textMuted },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View />
      )}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Move block up"
          accessibilityState={{ disabled: !canMoveUp }}
          onPress={onMoveUp}
          disabled={!canMoveUp}
          hitSlop={6}
          style={({ pressed }) => [styles.action, { opacity: !canMoveUp ? 0.3 : pressed ? 0.5 : 1 }]}
        >
          <Ionicons name="arrow-up" size={16} color={palette.textSecondary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Move block down"
          accessibilityState={{ disabled: !canMoveDown }}
          onPress={onMoveDown}
          disabled={!canMoveDown}
          hitSlop={6}
          style={({ pressed }) => [styles.action, { opacity: !canMoveDown ? 0.3 : pressed ? 0.5 : 1 }]}
        >
          <Ionicons name="arrow-down" size={16} color={palette.textSecondary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete block"
          onPress={onDelete}
          hitSlop={6}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.5 : 1 }]}
        >
          <Ionicons name="trash-outline" size={16} color={palette.danger} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 2,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: 9,
  },
  segmentItem: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
  },
  segmentText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11.5,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  action: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
});
