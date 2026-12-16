export type ThemeName = 'paper' | 'night';

export type CodeLanguage = 'typescript' | 'javascript' | 'php' | 'python' | 'bash' | 'json';

export type TextBlockKind = 'text' | 'heading';

export interface TextBlock {
  id: string;
  kind: TextBlockKind;
  text: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ChecklistBlock {
  id: string;
  kind: 'checklist';
  items: ChecklistItem[];
}

export interface CodeBlock {
  id: string;
  kind: 'code';
  language: CodeLanguage;
  code: string;
}

export interface ImageBlock {
  id: string;
  kind: 'image';
  /** Data URL on web, file URI on native. */
  uri: string;
  aspectRatio: number;
  name?: string;
}

export type Block = TextBlock | ChecklistBlock | CodeBlock | ImageBlock;

export type BlockKind = Block['kind'];

export interface Note {
  id: string;
  title: string;
  blocks: Block[];
  tags: string[];
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  theme: ThemeName;
}

export interface PersistedState {
  version: number;
  notes: Note[];
  settings: Settings;
}
