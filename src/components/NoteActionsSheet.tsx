import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Sheet } from '@/components/Sheet';
import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';
import type { Note } from '@/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function Row({
  icon,
  label,
  onPress,
  tone = 'default',
  accessibilityLabel,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const color = tone === 'danger' ? palette.danger : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? palette.surfaceAlt : 'transparent' }]}
    >
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function NoteActionsSheet({
  note,
  visible,
  onClose,
  onTogglePin,
  onDelete,
}: {
  note: Note | null;
  visible: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}) {
  const palette = usePalette();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!visible) setConfirming(false);
  }, [visible]);

  if (!note) return null;
  const title = note.title.trim() || 'Untitled note';

  return (
    <Sheet visible={visible} onClose={onClose} title={confirming ? 'Delete this note?' : title} subtitle={confirming ? 'This cannot be undone.' : 'Note actions'}>
      {confirming ? (
        <View style={styles.confirmRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Keep note"
            onPress={() => setConfirming(false)}
            style={({ pressed }) => [
              styles.confirmButton,
              { backgroundColor: palette.surfaceAlt, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.confirmText, { color: palette.text }]}>Keep note</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete note"
            onPress={() => {
              onDelete();
              onClose();
            }}
            style={({ pressed }) => [
              styles.confirmButton,
              { backgroundColor: palette.danger, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={[styles.confirmText, { color: '#FFF7F4' }]}>Delete note</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          <Row
            icon={note.pinned ? 'bookmark' : 'bookmark-outline'}
            label={note.pinned ? 'Unpin note' : 'Pin note'}
            accessibilityLabel={note.pinned ? 'Unpin note' : 'Pin note'}
            onPress={() => {
              onTogglePin();
              onClose();
            }}
          />
          <Row
            icon="trash-outline"
            label="Delete note"
            tone="danger"
            onPress={() => setConfirming(true)}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
  },
  rowLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 15,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  confirmButton: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
  },
});
