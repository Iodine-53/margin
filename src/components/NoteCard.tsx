import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { relativeTime } from '@/lib/format';
import { noteFlags, noteSummary } from '@/lib/notes';
import { fonts } from '@/theme/typography';
import type { Note } from '@/types';

export function NoteCard({
  note,
  onOpen,
  onActions,
}: {
  note: Note;
  onOpen: () => void;
  onActions: () => void;
}) {
  const palette = usePalette();
  const flags = noteFlags(note);
  const title = note.title.trim() || 'Untitled note';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.hairline,
          shadowColor: palette.shadow,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open note ${title}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.press, { opacity: pressed ? 0.72 : 1 }]}
      >
        <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.summary, { color: palette.textSecondary }]} numberOfLines={2}>
          {noteSummary(note)}
        </Text>

        <View style={styles.metaRow}>
          {note.pinned ? (
            <View style={[styles.pinBadge, { backgroundColor: palette.accentSoft }]}>
              <Ionicons name="bookmark" size={9} color={palette.pin} />
              <Text style={[styles.pinText, { color: palette.pin }]}>Pinned</Text>
            </View>
          ) : null}
          <Text style={[styles.time, { color: palette.textMuted }]}>{relativeTime(note.updatedAt)}</Text>

          <View style={styles.tags}>
            {note.tags.slice(0, 2).map((tag) => (
              <View key={tag} style={[styles.tag, { backgroundColor: palette.tagBg }]}>
                <Text style={[styles.tagText, { color: palette.tagText }]}>{tag}</Text>
              </View>
            ))}
          </View>

          <View style={styles.spacer} />

          {flags.tasksTotal > 0 ? (
            <View style={styles.taskChip}>
              <Ionicons name="checkmark-circle-outline" size={12} color={palette.textMuted} />
              <Text style={[styles.indicatorText, { color: palette.textMuted }]}>
                {flags.tasksDone}/{flags.tasksTotal}
              </Text>
            </View>
          ) : null}
          {flags.hasCode ? <Ionicons name="code-slash" size={13} color={palette.textMuted} /> : null}
          {flags.hasImage ? <Ionicons name="image-outline" size={14} color={palette.textMuted} /> : null}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Actions for ${title}`}
        onPress={onActions}
        hitSlop={4}
        style={({ pressed }) => [styles.more, { opacity: pressed ? 0.5 : 1 }]}
      >
        <Ionicons name="ellipsis-horizontal" size={17} color={palette.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  press: {
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 13,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 17.5,
    lineHeight: 23,
    paddingRight: 34,
  },
  summary: {
    fontFamily: fonts.sans,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 11,
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pinText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  time: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
  },
  tags: {
    flexDirection: 'row',
    gap: 5,
    flexShrink: 1,
    overflow: 'hidden',
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  tagText: {
    fontFamily: fonts.sansMedium,
    fontSize: 10.5,
  },
  spacer: {
    flex: 1,
    minWidth: 4,
  },
  taskChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  indicatorText: {
    fontFamily: fonts.sansMedium,
    fontSize: 10.5,
  },
  more: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
});
