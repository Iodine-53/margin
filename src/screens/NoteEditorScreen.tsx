import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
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
import type { PasteDetection } from '@/lib/code-detect';
import { clockTime, pluralise, relativeTime } from '@/lib/format';
import { createId } from '@/lib/id';
import { pickImageFromLibrary } from '@/lib/images';
import {
  createBlock,
  ensureTextAfter,
  insertBlock,
  removeBlock,
  replaceBlockRange,
  shiftBlock,
  trailingEmptyText,
  withBlock,
} from '@/lib/notes';
import { useAppState } from '@/store/app-store';
import { fonts } from '@/theme/typography';
import type { Block, BlockKind, CodeBlock, ImageBlock, Note, TextBlock } from '@/types';

interface FocusRequest {
  id: string;
  token: number;
}

export function NoteEditorScreen({
  noteId,
  onBack,
  startsInBody,
}: {
  noteId: string;
  onBack: () => void;
  startsInBody?: boolean;
}) {
  const palette = usePalette();
  const toast = useToast();
  const { getNote, updateNote, deleteNote, togglePin, saveState, lastSavedAt } = useAppState();
  const note = getNote(noteId);

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState<string | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const titleRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const focusCounter = useRef(0);
  const startedInBody = useRef(false);

  const requestFocus = useCallback((id: string) => {
    focusCounter.current += 1;
    setFocus({ id, token: focusCounter.current });
  }, []);

  /**
   * Tapping blank space, a margin or the header leaves editing: clear any
   * block selection, blur the active field and put the keyboard away — never
   * pull focus into a text line the user did not tap.
   */
  const blurActive = useCallback(() => {
    setSelectedBlockId(null);
    setFocus(null);
    Keyboard.dismiss();
    if (Platform.OS === 'web') {
      const doc = (globalThis as unknown as { document?: { activeElement?: { blur?: () => void } | null } })
        .document;
      doc?.activeElement?.blur?.();
    }
  }, []);

  /**
   * Every note opens with one plain editable text line at the end to write
   * into. This runs once per opened note, never while typing, so typing in
   * that last line does not spawn another line underneath the caret.
   */
  const ensuredFor = useRef<string | null>(null);
  useEffect(() => {
    if (!note || ensuredFor.current === noteId) return;
    ensuredFor.current = noteId;
    if (trailingEmptyText(note) === null) {
      updateNote(note.id, (current) =>
        trailingEmptyText(current) === null ? insertBlock(current, createBlock('text')) : current,
      );
    }
  }, [note, noteId, updateNote]);

  /** A new note drops the caret straight into its normal text line. */
  useEffect(() => {
    if (!startsInBody || startedInBody.current || !note) return;
    startedInBody.current = true;
    const body = note.blocks.find((block) => block.kind === 'text' || block.kind === 'heading');
    const timer = setTimeout(() => {
      if (body) requestFocus(body.id);
      else titleRef.current?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [note, requestFocus, startsInBody]);

  const patch = useCallback(
    (updater: (current: Note) => Note) => {
      if (!note) return;
      updateNote(note.id, updater);
    },
    [note, updateNote],
  );

  const handleAddBlock = async (kind: BlockKind) => {
    if (!note) return;

    /**
     * New blocks land where the free line at the end of the note was, and a
     * fresh normal text line is always left underneath them.
     */
    const appendBlock = (current: Note, block: Block): Note => {
      const tail = trailingEmptyText(current);
      if (tail) return replaceBlockRange(current, tail.id, tail.id, [block, { ...tail }]);
      return ensureTextAfter(insertBlock(current, block), block.id).note;
    };

    if (kind === 'image') {
      try {
        const picked = await pickImageFromLibrary();
        if (!picked) return;
        const block: ImageBlock = {
          ...(createBlock('image') as ImageBlock),
          uri: picked.uri,
          aspectRatio: picked.aspectRatio,
          name: picked.name,
        };
        updateNote(note.id, (current) => appendBlock(current, block));
        setSelectedBlockId(block.id);
        toast.show('Image added');
        requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
      } catch (error) {
        toast.show(error instanceof Error ? error.message : 'Could not add that image');
      }
      return;
    }

    const block = createBlock(kind);
    updateNote(note.id, (current) => appendBlock(current, block));
    // Only code blocks get the move/delete toolbar; writing lines stay clean.
    setSelectedBlockId(kind === 'code' ? block.id : null);
    requestFocus(block.id);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  /** A pasted code snippet becomes a code block, with prose around it intact. */
  const handlePastedCode = (block: TextBlock, detection: PasteDetection) => {
    if (!note) return;
    const codeBlock: CodeBlock = {
      id: createId('b'),
      kind: 'code',
      language: detection.language,
      code: detection.code,
    };
    const before = detection.before.replace(/\s+$/, '');
    const after = detection.after.replace(/^\s+/, '');
    const sequence: Block[] = [];

    if (before.trim()) sequence.push({ ...block, text: before });
    sequence.push(codeBlock);

    let focusId: string;
    if (after.trim()) {
      const afterBlock: TextBlock = { id: createId('b'), kind: 'text', text: after };
      sequence.push(afterBlock);
      focusId = afterBlock.id;
    } else {
      const tail = createBlock('text');
      sequence.push(tail);
      focusId = tail.id;
    }

    const firstId = sequence[0].id;
    const lastId = sequence[sequence.length - 1].id;

    updateNote(note.id, (current) => replaceBlockRange(current, block.id, block.id, sequence));
    setSelectedBlockId(null);
    requestFocus(focusId);

    toast.show(`Detected ${languageLabelOf(detection)} code`, {
      action: {
        label: 'Undo',
        onPress: () => {
          updateNote(note.id, (current) =>
            replaceBlockRange(current, firstId, lastId, [{ ...block, text: detection.fullText }]),
          );
          setSelectedBlockId(null);
          requestFocus(block.id);
        },
      },
    });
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
    const clearSelection = () => setSelectedBlockId(null);

    if (block.kind === 'text' || block.kind === 'heading') {
      return (
        <TextBlockView
          block={block}
          autoFocus={focus?.id === block.id}
          focusToken={focus?.token ?? 0}
          onFocus={clearSelection}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
          onPasteCode={(detection) => handlePastedCode(block, detection)}
        />
      );
    }

    if (block.kind === 'checklist') {
      return (
        <ChecklistBlockView
          block={block}
          autoFocus={focus?.id === block.id}
          onFocus={clearSelection}
          onChange={(next) => patch((current) => withBlock(current, block.id, () => next))}
        />
      );
    }

    if (block.kind === 'code') {
      return (
        <CodeBlockView
          block={block}
          autoFocus={focus?.id === block.id}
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
        <Pressable
          onPress={blurActive}
          style={[styles.header, { borderBottomColor: palette.hairline }]}
        >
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
        </Pressable>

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
            {/* Taps that land on empty margins fall through to here and blur. */}
            <Pressable
              accessible={false}
              importantForAccessibility="no"
              onPress={blurActive}
              style={StyleSheet.absoluteFill}
            />
            <Pressable onPress={blurActive}>
              <Text style={[styles.meta, { color: palette.textMuted }]}>
                Edited {relativeTime(note.updatedAt)} · {pluralise(note.blocks.length, 'block')}
              </Text>
            </Pressable>

            <AutoTextInput
              ref={titleRef}
              value={note.title}
              onChangeText={(title) => patch((current) => ({ ...current, title }))}
              onFocus={() => setSelectedBlockId(null)}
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

            <Pressable onPress={blurActive} hitSlop={8}>
              <View style={[styles.divider, { backgroundColor: palette.hairline }]} />
            </Pressable>

            {note.blocks.map((block, index) => {
              // Writing lines (text, heading, checklist) never show a toolbar.
              const selected =
                selectedBlockId === block.id && (block.kind === 'code' || block.kind === 'image');
              return (
                <View key={block.id} style={styles.blockWrap}>
                  {selected ? (
                    <View style={[styles.selectionRule, { backgroundColor: palette.accent }]} />
                  ) : null}
                  <View style={styles.blockBody}>{renderBlock(block)}</View>
                  {selected ? (
                    <BlockToolbar
                      canMoveUp={index > 0}
                      canMoveDown={index < note.blocks.length - 1}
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

            {/* Blank space under the note: tapping here just stops editing. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss editing"
              onPress={blurActive}
              style={styles.canvasTail}
            />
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

function languageLabelOf(detection: PasteDetection): string {
  switch (detection.language) {
    case 'typescript':
      return 'TypeScript';
    case 'javascript':
      return 'JavaScript';
    case 'php':
      return 'PHP';
    case 'python':
      return 'Python';
    case 'bash':
      return 'Bash';
    case 'json':
      return 'JSON';
    default:
      return 'code';
  }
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
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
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
  canvasTail: {
    flexGrow: 1,
    minHeight: 120,
    paddingLeft: 9,
    paddingTop: 4,
    paddingBottom: 28,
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
