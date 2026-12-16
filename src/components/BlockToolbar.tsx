import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

/**
 * The only controls a selected non-text block needs: move it, or delete it.
 * Writing lines (text, heading, checklist) never show a toolbar.
 */
export function BlockToolbar({
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}) {
  const palette = usePalette();

  return (
    <View style={styles.root}>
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
    justifyContent: 'flex-end',
    marginTop: 6,
    marginBottom: 2,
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
