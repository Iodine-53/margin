import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddBlockBar } from '@/components/AddBlockBar';
import { AutoTextInput } from '@/components/AutoTextInput';
import { BlockToolbar } from '@/components/BlockToolbar';
import { NoteActionsSheet } from '@/components/NoteActionsSheet';
import { IconButton, TagPill } from '@/components/primitives';
import { useToast } from '@/components/Toast';
import { ChecklistBlockView } from '@/components/blocks/ChecklistBlockView';
import { CodeBlockView } from '@/components/blocks/CodeBlockView';
import { ImageBlockView } from '@/components/blocks/ImageBlockView';
import { TextBlockView } from '@/components/blocks/TextBlockView';
import { usePalette } from '@/hooks/use-palette';
import { clockTime, pluralise, relativeTime } from '@/lib/format';
import { pickImageFromLibrary } from '@/lib/images';
import {
  convertTextBlock,
  createBlock,
  insertBlock,
  removeBlock,
  shiftBlock,
  withBlock,
} from '@/lib/notes';
import { useAppState } from '@/store/app-store';
import { fonts } from '@/theme/typography';
import type { Block, BlockKind, ImageBlock, Note, TextBlockKind } from '@/types';

export function NoteEditorScreen({
  noteId,
  onBack,
  autoFocusTitle,
}: {
  noteId: string;
  onBack: () => void;
  autoFocusTitle?: boolean;
}) {
  const palette = usePalette();
  const toast = useToast();
  const { getNote, updateNote, deleteNote, togglePin, saveState, lastSavedAt } = useAppState();
  const note = getNote(noteId);

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [focusBlockId, setFocusBlockId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState<string | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const titleRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!autoFocusTitle) return;
    const timer = setTimeout(() => titleRef.current?.focus(), 120);
    return () => clearTimeout(timer);
  }, [autoFocusTitle]);

  const patch = useCallback(
    (updater: (current: Note) => Note) => {
      if (!note) return;
      updateNote(note.id, updater);
    },
    [note, updateNote],
  );

  const handleAddBlock = async (kind: BlockKind) => {
    if (!note) return;

    if (kind === 'image') {
      try {
        const picked = await pickImageFromLibrary();
        if (!picked) return;
        const block = {
          ...(createBlock('image') as ImageBlock),
          uri: picked.uri,
          aspectRatio: picked.aspectRatio,
          name: picked.name,
        };
        updateNote(note.id, (current) => insertBlock(current, block));
        setSelectedBlockId(block.id);
        toast.show('Image added');
        requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
      } catch (error) {
        toast.show(error instanceof Error ? error.message : 'Could not add that image');
      }
      return;
    }

    const block = createBlock(kind);
    updateNote(note.id, (current) => insertBlock(current, block));
    setSelectedBlockId(block.id);
    setFocusBlockId(block.id);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const commitTag = () => {
    const value = (tagDraft ?? '').trim().replace(/^#/, '');
    if (note && value && !note.tags.includes(value)) {
      patch((current) => ({ ...current, tags: [...current.tags, value] }));
    }
    setTagDraft(null);
  };

  if (!note) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]}>
        <View style={styles.missing}>
          <Text style={[styles.missingTitle, { color: palette.text }]}>This note is gone</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to notes"
            onPress={onBack}
            style={[styles.missingButton, { backgroundColor: palette.surfaceAlt }]}
          >
            <Text style={[styles.missingButtonText, { color: palette.text }]}>Back to notes</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const statusLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'error'
        ? 'Not saved'
        : lastSavedAt
          ? `Saved ${clockTime(lastSavedAt)}`
          : 'Saved';
  const statusColor =
    saveState === 'error' ? palette.danger : saveState === 'saving' ? palette.pin : palette.accent;

  const renderBlock = (block: Block) => {
    const select = () => setSelectedBlockId(block.id);

    if (block.kind === 'text' || block.kind === 'heading') {
      return (
        <TextBlockView
          block={block}
          autoFocus={focusBlockId === block.id}
          onFocus={select}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
        />
      );
    }

    if (block.kind === 'checklist') {
      return (
        <ChecklistBlockView
          block={block}
          autoFocus={focusBlockId === block.id}
          onFocus={select}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
        />
      );
    }

    if (block.kind === 'code') {
      return (
        <CodeBlockView
          block={block}
          autoFocus={focusBlockId === block.id}
          onFocus={select}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
        />
      );
    }

    if (block.kind === 'image') {
      return (
        <ImageBlockView
          block={block}
          selected={selectedBlockId === block.id}
          onSelect={select}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
        />
      );
    }

    return null;
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: palette.hairline }]}>
          <IconButton
            name="chevron-back"
            label="Back to notes"
            size={23}
            onPress={onBack}
            color={palette.text}
          />
          <View style={styles.statusWrap}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: palette.textMuted }]}>{statusLabel}</Text>
          </View>
          <View style={styles.headerActions}>
            <IconButton
              name={note.pinned ? 'bookmark' : 'bookmark-outline'}
              label={note.pinned ? 'Unpin note' : 'Pin note'}
              size={18}
              onPress={() => {
                togglePin(note.id);
                toast.show(note.pinned ? 'Unpinned' : 'Pinned to the top');
              }}
              color={note.pinned ? palette.pin : palette.textSecondary}
            />
            <IconButton
              name="ellipsis-horizontal"
              label="Note actions"
              size={18}
              onPress={() => setMenuOpen(true)}
            />
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={12}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              Edited {relativeTime(note.updatedAt)} · {pluralise(note.blocks.length, 'block')}
            </Text>

            <AutoTextInput
              ref={titleRef}
              value={note.title}
              onChangeText={(title) => patch((current) => ({ ...current, title }))}
              accessibilityLabel="Note title"
              placeholder="Untitled note"
              placeholderTextColor={palette.textMuted}
              style={[styles.title, { color: palette.text }]}
              minHeight={38}
            />

            <View style={styles.tagsRow}>
              {note.tags.map((tag) => (
                <TagPill
                  key={tag}
                  label={tag}
                  onRemove={() =>
                    patch((current) => ({ ...current, tags: current.tags.filter((entry) => entry !== tag) }))
                  }
                />
              ))}
              {tagDraft === null ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add tag"
                  onPress={() => setTagDraft('')}
                  style={({ pressed }) => [
                    styles.addTag,
                    { borderColor: palette.border, opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <Ionicons name="pricetag-outline" size={11} color={palette.textMuted} />
                  <Text style={[styles.addTagText, { color: palette.textMuted }]}>Tag</Text>
                </Pressable>
              ) : (
                <TextInput
                  value={tagDraft}
                  onChangeText={setTagDraft}
                  onSubmitEditing={commitTag}
                  onBlur={commitTag}
                  autoFocus
                  accessibilityLabel="New tag"
                  placeholder="tag"
                  placeholderTextColor={palette.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.tagInput, { color: palette.text, backgroundColor: palette.surfaceAlt }]}
                />
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: palette.hairline }]} />

            {note.blocks.map((block, index) => {
              const selected = selectedBlockId === block.id;
              return (
                <View key={block.id} style={styles.blockWrap}>
                  {selected ? (
                    <View style={[styles.selectionRule, { backgroundColor: palette.accent }]} />
                  ) : null}
                  <View style={styles.blockBody}>{renderBlock(block)}</View>
                  {selected ? (
                    <BlockToolbar
                      kind={block.kind}
                      canMoveUp={index > 0}
                      canMoveDown={index < note.blocks.length - 1}
                      onKindChange={(kind: TextBlockKind | 'checklist') => {
                        if (block.kind !== 'text' && block.kind !== 'heading' && block.kind !== 'checklist') {
                          return;
                        }
                        const converted = convertTextBlock(block, kind);
                        patch((current) => withBlock(current, block.id, () => converted));
                        setSelectedBlockId(converted.id);
                      }}
                      onMoveUp={() => patch((current) => shiftBlock(current, block.id, -1))}
                      onMoveDown={() => patch((current) => shiftBlock(current, block.id, 1))}
                      onDelete={() => {
                        patch((current) => removeBlock(current, block.id));
                        setSelectedBlockId(null);
                      }}
                    />
                  ) : null}
                </View>
              );
            })}
          </ScrollView>

          <SafeAreaView edges={['bottom']} style={{ backgroundColor: palette.surface }}>
            <AddBlockBar onAdd={handleAddBlock} />
          </SafeAreaView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <NoteActionsSheet
        note={note}
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onTogglePin={() => {
          togglePin(note.id);
          toast.show(note.pinned ? 'Unpinned' : 'Pinned to the top');
        }}
        onDelete={() => {
          deleteNote(note.id);
          toast.show('Note deleted');
          onBack();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    height: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 40,
  },
  meta: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 33,
    marginTop: 6,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  addTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 7,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addTagText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11.5,
  },
  tagInput: {
    height: 24,
    width: 92,
    borderRadius: 7,
    paddingHorizontal: 8,
    fontFamily: fonts.sansMedium,
    fontSize: 11.5,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 16,
    marginBottom: 16,
  },
  blockWrap: {
    marginBottom: 12,
    paddingLeft: 9,
  },
  blockBody: {
    flex: 1,
  },
  selectionRule: {
    position: 'absolute',
    left: 0,
    top: 4,
    bottom: 4,
    width: 2,
    borderRadius: 1,
    opacity: 0.65,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  missingTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
  },
  missingButton: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingButtonText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13.5,
  },
});
