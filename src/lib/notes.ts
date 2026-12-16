import { createId } from './id';

import type {
  Block,
  BlockKind,
  ChecklistBlock,
  ChecklistItem,
  CodeBlock,
  ImageBlock,
  Note,
  TextBlock,
  TextBlockKind,
} from '@/types';

export function createChecklistItem(text = '', done = false): ChecklistItem {
  return { id: createId('i'), text, done };
}

export function createBlock(kind: BlockKind): Block {
  switch (kind) {
    case 'heading':
      return { id: createId('b'), kind: 'heading', text: '' };
    case 'checklist':
      return { id: createId('b'), kind: 'checklist', items: [createChecklistItem()] };
    case 'code':
      return { id: createId('b'), kind: 'code', language: 'typescript', code: '' };
    case 'image':
      return { id: createId('b'), kind: 'image', uri: '', aspectRatio: 4 / 3 };
    case 'text':
    default:
      return { id: createId('b'), kind: 'text', text: '' };
  }
}

export function createNote(now: number = Date.now()): Note {
  return {
    id: createId('note'),
    title: '',
    blocks: [{ id: createId('b'), kind: 'text', text: '' }],
    tags: [],
    pinned: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function isTextBlock(block: Block): block is TextBlock {
  return block.kind === 'text' || block.kind === 'heading';
}

export function isEmptyBlock(block: Block): boolean {
  switch (block.kind) {
    case 'text':
    case 'heading':
      return block.text.trim().length === 0;
    case 'checklist':
      return block.items.every((item) => item.text.trim().length === 0);
    case 'code':
      return block.code.trim().length === 0;
    case 'image':
      return block.uri.length === 0;
    default:
      return false;
  }
}

/** One or two lines of readable text for the notes list. */
export function noteSummary(note: Note): string {
  for (const block of note.blocks) {
    if (block.kind === 'text' || block.kind === 'heading') {
      if (block.text.trim()) return block.text.trim().replace(/\s+/g, ' ');
    }
    if (block.kind === 'checklist') {
      const items = block.items.filter((item) => item.text.trim());
      if (items.length > 0) {
        return items.map((item) => `${item.done ? '✓' : '•'} ${item.text.trim()}`).join('  ');
      }
    }
    if (block.kind === 'code' && block.code.trim()) {
      const firstCodeLine = block.code.trim().split('\n')[0];
      if (firstCodeLine.trim()) return firstCodeLine.trim();
    }
  }
  const hasImage = note.blocks.some((block) => block.kind === 'image' && block.uri);
  return hasImage ? 'Image note' : 'Empty note';
}

export interface NoteFlags {
  hasCode: boolean;
  hasImage: boolean;
  hasChecklist: boolean;
  blockCount: number;
  tasksDone: number;
  tasksTotal: number;
}

export function noteFlags(note: Note): NoteFlags {
  let hasCode = false;
  let hasImage = false;
  let hasChecklist = false;
  let tasksDone = 0;
  let tasksTotal = 0;

  note.blocks.forEach((block) => {
    if (block.kind === 'code' && block.code.trim()) hasCode = true;
    if (block.kind === 'image' && block.uri) hasImage = true;
    if (block.kind === 'checklist') {
      hasChecklist = true;
      block.items.forEach((item) => {
        if (!item.text.trim()) return;
        tasksTotal += 1;
        if (item.done) tasksDone += 1;
      });
    }
  });

  return { hasCode, hasImage, hasChecklist, blockCount: note.blocks.length, tasksDone, tasksTotal };
}

export function noteHaystack(note: Note): string {
  const parts: string[] = [note.title, note.tags.join(' ')];
  note.blocks.forEach((block) => {
    if (block.kind === 'text' || block.kind === 'heading') parts.push(block.text);
    if (block.kind === 'checklist') parts.push(block.items.map((item) => item.text).join(' '));
    if (block.kind === 'code') parts.push(`${block.language} ${block.code}`);
  });
  return parts.join(' \n ').toLowerCase();
}

export function matchesQuery(note: Note, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  const haystack = noteHaystack(note);
  return trimmed.split(/\s+/).every((word) => haystack.includes(word));
}

export function allTags(notes: Note[]): string[] {
  const set = new Set<string>();
  notes.forEach((note) => note.tags.forEach((tag) => set.add(tag)));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function withBlock(note: Note, blockId: string, updater: (block: Block) => Block): Note {
  return {
    ...note,
    blocks: note.blocks.map((block) => (block.id === blockId ? updater(block) : block)),
  };
}

export function insertBlock(note: Note, block: Block, index?: number): Note {
  const blocks = [...note.blocks];
  const at = index === undefined ? blocks.length : Math.max(0, Math.min(index, blocks.length));
  blocks.splice(at, 0, block);
  return { ...note, blocks };
}

export function removeBlock(note: Note, blockId: string): Note {
  const blocks = note.blocks.filter((block) => block.id !== blockId);
  return { ...note, blocks: blocks.length > 0 ? blocks : [createBlock('text')] };
}

export function shiftBlock(note: Note, blockId: string, direction: -1 | 1): Note {
  const index = note.blocks.findIndex((block) => block.id === blockId);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= note.blocks.length) return note;
  const blocks = [...note.blocks];
  const [moved] = blocks.splice(index, 1);
  blocks.splice(target, 0, moved);
  return { ...note, blocks };
}

/** Replace the blocks between two ids (inclusive) with a new sequence. */
export function replaceBlockRange(note: Note, startId: string, endId: string, next: Block[]): Note {
  const start = note.blocks.findIndex((block) => block.id === startId);
  const end = note.blocks.findIndex((block) => block.id === endId);
  if (start === -1 || end === -1 || end < start) return note;
  const blocks = [...note.blocks.slice(0, start), ...next, ...note.blocks.slice(end + 1)];
  return { ...note, blocks: blocks.length > 0 ? blocks : [createBlock('text')] };
}

/**
 * Guarantee a normal text line directly after a block, so a code or image
 * block never leaves the writer with nowhere to continue typing.
 */
export function ensureTextAfter(note: Note, blockId: string): { note: Note; textId: string } {
  const index = note.blocks.findIndex((block) => block.id === blockId);
  if (index === -1) return { note, textId: blockId };
  const next = note.blocks[index + 1];
  if (next && next.kind === 'text') return { note, textId: next.id };

  const textBlock = createBlock('text');
  return { note: insertBlock(note, textBlock, index + 1), textId: textBlock.id };
}

/** The empty text block at the very end of a note, if it has one. */
export function trailingEmptyText(note: Note): TextBlock | null {
  const last = note.blocks[note.blocks.length - 1];
  if (last && last.kind === 'text' && last.text.trim().length === 0) return last;
  return null;
}

/** Switching a text-ish block's kind keeps whatever the user already typed. */
export function convertTextBlock(block: TextBlock | ChecklistBlock, kind: TextBlockKind | 'checklist'): Block {
  if (kind === 'checklist') {
    const source =
      block.kind === 'checklist'
        ? block.items.map((item) => item.text)
        : block.text.split('\n');
    const items = source
      .filter((line, index) => line.trim().length > 0 || index === 0)
      .map((line) => createChecklistItem(line.trim(), block.kind === 'checklist' ? false : false));
    return {
      id: block.id,
      kind: 'checklist',
      items: items.length > 0 ? items : [createChecklistItem()],
    };
  }
  if (block.kind === 'checklist') {
    return {
      id: block.id,
      kind,
      text: block.items.map((item) => item.text).join('\n'),
    };
  }
  return { ...block, kind };
}

export function updateChecklist(block: ChecklistBlock, items: ChecklistItem[]): ChecklistBlock {
  return { ...block, items };
}

export function codeLanguageOf(block: CodeBlock): string {
  return block.language;
}

export function imageBlockOf(block: ImageBlock): ImageBlock {
  return block;
}
