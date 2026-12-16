import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NoteActionsSheet } from '@/components/NoteActionsSheet';
import { NoteCard } from '@/components/NoteCard';
import { IconButton, SectionLabel } from '@/components/primitives';
import { useToast } from '@/components/Toast';
import { usePalette } from '@/hooks/use-palette';
import { allTags, matchesQuery } from '@/lib/notes';
import { useAppState } from '@/store/app-store';
import { fonts } from '@/theme/typography';

export function NotesListScreen({
  onOpen,
  onNew,
}: {
  onOpen: (noteId: string) => void;
  onNew: () => void;
}) {
  const palette = usePalette();
  const toast = useToast();
  const { notes, togglePin, deleteNote, toggleTheme, theme } = useAppState();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [searchFocused, setSearchFocused] = useState(false);
  const [menuNoteId, setMenuNoteId] = useState<string | null>(null);

  const tags = useMemo(() => allTags(notes), [notes]);

  const filtered = useMemo(() => {
    return notes
      .filter((note) => matchesQuery(note, query))
      .filter((note) => {
        if (filter === 'all') return true;
        if (filter === 'pinned') return note.pinned;
        return note.tags.includes(filter.slice(4));
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, query, filter]);

  const pinned = filtered.filter((note) => note.pinned);
  const recent = filtered.filter((note) => !note.pinned);
  const pinnedCount = notes.filter((note) => note.pinned).length;
  const searching = query.trim().length > 0 || filter !== 'all';
  const menuNote = notes.find((note) => note.id === menuNoteId) ?? null;

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Text style={[styles.wordmark, { color: palette.accentText }]}>MARGIN</Text>
            <IconButton
              name={theme === 'night' ? 'sunny-outline' : 'moon-outline'}
              label={theme === 'night' ? 'Switch to light theme' : 'Switch to dark theme'}
              onPress={toggleTheme}
              color={palette.textSecondary}
            />
          </View>

          <Text style={[styles.heading, { color: palette.text }]}>Your notes</Text>
          <Text style={[styles.subheading, { color: palette.textMuted }]}>
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            {pinnedCount > 0 ? ` · ${pinnedCount} pinned` : ''} · saved on this device
          </Text>

          <View
            style={[
              styles.search,
              {
                backgroundColor: palette.surface,
                borderColor: searchFocused ? palette.accent : palette.hairline,
              },
            ]}
          >
            <Ionicons name="search" size={16} color={searchFocused ? palette.accent : palette.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              accessibilityLabel="Search notes"
              placeholder="Search notes, tags, code"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={17} color={palette.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.filterRow}>
            <FilterPill label="All notes" active={filter === 'all'} onPress={() => setFilter('all')} />
            <FilterPill
              label="Pinned"
              icon="bookmark"
              active={filter === 'pinned'}
              onPress={() => setFilter('pinned')}
            />
            {tags.map((tag) => (
              <FilterPill
                key={tag}
                label={tag}
                active={filter === `tag:${tag}`}
                onPress={() => setFilter(`tag:${tag}`)}
              />
            ))}
          </View>
        </View>

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {filtered.length === 0 ? (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: palette.surfaceAlt }]}>
                <Ionicons
                  name={searching ? 'search-outline' : 'document-text-outline'}
                  size={22}
                  color={palette.textMuted}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                {searching ? 'No notes match' : 'Nothing here yet'}
              </Text>
              <Text style={[styles.emptyBody, { color: palette.textMuted }]}>
                {searching
                  ? `Nothing found for ${query.trim() ? `“${query.trim()}”` : 'this filter'}. Try another word or tag.`
                  : 'Your first note is one tap away — text, code and images all live in the same page.'}
              </Text>
              {searching ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Reset search"
                  onPress={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                  style={[styles.emptyButton, { backgroundColor: palette.surfaceAlt }]}
                >
                  <Text style={[styles.emptyButtonText, { color: palette.text }]}>Reset search</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {pinned.length > 0 ? (
            <View style={styles.section}>
              <SectionLabel style={styles.sectionLabel}>
                {searching ? `Pinned · ${pinned.length}` : 'Pinned'}
              </SectionLabel>
              <View style={styles.cards}>
                {pinned.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onOpen={() => onOpen(note.id)}
                    onActions={() => setMenuNoteId(note.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {recent.length > 0 ? (
            <View style={styles.section}>
              <SectionLabel style={styles.sectionLabel}>
                {searching ? `Results · ${recent.length}` : pinned.length > 0 ? 'Everything else' : 'Recent'}
              </SectionLabel>
              <View style={styles.cards}>
                {recent.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onOpen={() => onOpen(note.id)}
                    onActions={() => setMenuNoteId(note.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.fabWrap} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New note"
            onPress={onNew}
            style={({ pressed }) => [
              styles.fab,
              {
                backgroundColor: palette.accent,
                shadowColor: palette.shadow,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Ionicons name="add" size={20} color={palette.onAccent} />
            <Text style={[styles.fabText, { color: palette.onAccent }]}>New note</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <NoteActionsSheet
        note={menuNote}
        visible={Boolean(menuNote)}
        onClose={() => setMenuNoteId(null)}
        onTogglePin={() => {
          if (!menuNote) return;
          togglePin(menuNote.id);
          toast.show(menuNote.pinned ? 'Unpinned' : 'Pinned to the top');
        }}
        onDelete={() => {
          if (!menuNote) return;
          deleteNote(menuNote.id);
          toast.show('Note deleted');
        }}
      />
    </View>
  );
}

function FilterPill({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Filter ${label}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.filterPill,
        {
          backgroundColor: active ? palette.accent : palette.surfaceAlt,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={11}
          color={active ? palette.onAccent : palette.textMuted}
          style={{ marginRight: 4 }}
        />
      ) : null}
      <Text
        style={[
          styles.filterText,
          { color: active ? palette.onAccent : palette.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
  },
  wordmark: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 2.6,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 36,
    marginTop: 2,
  },
  subheading: {
    fontFamily: fonts.sans,
    fontSize: 12.5,
    marginTop: 4,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    marginTop: 16,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14,
    paddingVertical: 0,
    height: 42,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingTop: 12,
    paddingBottom: 4,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  filterText: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 108,
    paddingTop: 2,
  },
  section: {
    marginBottom: 6,
  },
  sectionLabel: {
    marginTop: 12,
    marginBottom: 9,
  },
  cards: {
    gap: 11,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 19,
    marginBottom: 6,
  },
  emptyBody: {
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 16,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
  },
  fabWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 10,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 52,
    borderRadius: 26,
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fabText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: 0.1,
  },
});
