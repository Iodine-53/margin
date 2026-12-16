import type { CodeLanguage } from '@/types';

/** A snippet lifted out of a text block, ready to become a code block. */
export interface CodeSnippet {
  code: string;
  language: CodeLanguage;
}

/** A pasted snippet plus the prose that sat on either side of it. */
export interface PasteDetection extends CodeSnippet {
  /** Text that came before the snippet inside the same block. */
  before: string;
  /** Text that came after the snippet inside the same block. */
  after: string;
  /** The whole block value as it stood right after the paste, for Undo. */
  fullText: string;
}

const FENCE_LANGUAGES: Record<string, CodeLanguage> = {
  ts: 'typescript',
  tsx: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  javascript: 'javascript',
  php: 'php',
  py: 'python',
  py3: 'python',
  python: 'python',
  sh: 'bash',
  zsh: 'bash',
  ksh: 'bash',
  bash: 'bash',
  shell: 'bash',
  console: 'bash',
  terminal: 'bash',
  json: 'json',
  jsonc: 'json',
  sql: 'typescript',
};

const FENCE_RE = /```([A-Za-z0-9+#._-]*)[ \t]*\r?\n([\s\S]*?)```/;

export function languageForFence(tag: string, code: string): CodeLanguage {
  return FENCE_LANGUAGES[tag.trim().toLowerCase()] ?? detectLanguage(code);
}

function looksJson(text: string): boolean {
  const trimmed = text.trim();
  if (!/^[[{]/.test(trimmed)) return false;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return typeof parsed === 'object' && parsed !== null;
  } catch {
    return false;
  }
}

function looksPython(text: string): boolean {
  let score = 0;
  if (/^\s*(?:async\s+)?def\s+\w+\s*\([^)]*\)\s*(?:->\s*[^:]+)?:\s*$/m.test(text)) score += 3;
  if (/^\s*class\s+\w+(?:\s*\([^)]*\))?\s*:\s*$/m.test(text)) score += 2;
  if (/^\s*from\s+[\w.]+\s+import\s+[\w*,\s()]+$/m.test(text)) score += 3;
  if (/^\s*import\s+[\w.]+(?:\s+as\s+\w+)?\s*$/m.test(text)) score += 2;
  if (/^\s*(?:elif\s.+|except(?:\s+\w+)?\s*:.*|finally\s*:)\s*$/m.test(text)) score += 2;
  if (/\bself\.\w+/.test(text)) score += 2;
  if (/^\s*(?:print|len|range)\s*\(.*\)\s*$/m.test(text)) score += 1;
  if (/\b(?:None|True|False)\b/.test(text)) score += 1;
  if (/\bf["'][^"']*\{[^}]+\}/.test(text)) score += 2;
  if (/^\s*@\w+(?:\.\w+)*\s*$/m.test(text)) score += 1;
  if (/^\s*for\s+\w+(?:,\s*\w+)*\s+in\s+.+:\s*$/m.test(text)) score += 1;
  return score >= 2;
}

function looksPhp(text: string): boolean {
  if (/<\?php/i.test(text)) return true;
  let score = 0;
  if (/\$\w+/.test(text)) score += 2;
  if (/->\w+/.test(text)) score += 2;
  if (/\barray\s*\(/.test(text)) score += 2;
  if (/\becho\s+["'$]/.test(text)) score += 2;
  if (/\bfunction\s+\w+\s*\(\s*\$\w+/.test(text)) score += 3;
  if (/\?>/.test(text)) score += 2;
  return score >= 3;
}

function looksBash(text: string): boolean {
  if (/^#!\s*\/.*\b(?:ba|z|k|da)?sh\b/m.test(text)) return true;
  let score = 0;
  if (
    /^\s*(?:sudo|npm|npx|yarn|pnpm|git|cd|ls|curl|wget|docker|kubectl|pip3?|python3?|apt|apt-get|brew|mkdir|rm|cp|mv|chmod|chown|export|echo|source|cat|grep|sed|awk|ssh|systemctl|composer|php|wp)\b/m.test(
      text,
    )
  ) {
    score += 2;
  }
  if (/^\s*\$\s+\S/m.test(text)) score += 2;
  if (/\|\s*(?:grep|awk|sed|head|tail|sort|wc|xargs|jq)\b/.test(text)) score += 2;
  if (/&&|\|\|/.test(text)) score += 1;
  if (/\s--?[a-zA-Z][\w-]*(?:=|\s|$)/.test(text)) score += 1;
  if (/\$\([^)]*\)/.test(text)) score += 1;
  if (/^\s*[A-Z_]{3,}=\S+/m.test(text)) score += 1;
  return score >= 2 && !/[;{}]\s*$/m.test(text);
}

function looksTypeScript(text: string): boolean {
  if (/\binterface\s+\w+(?:\s+extends\s+[\w,\s]+)?\s*\{/.test(text)) return true;
  if (/\btype\s+\w+(?:<[^>]*>)?\s*=/.test(text)) return true;
  if (/\benum\s+\w+\s*\{/.test(text)) return true;
  if (/\bas\s+(?:const|\w+\b)/.test(text)) return true;
  if (/\b(?:const|let|var)\s+\w+\s*:\s*[\w<>[\]|\s,]+/.test(text)) return true;
  if (/\bimplements\s+\w+/.test(text)) return true;
  if (/\bimport\s+type\b/.test(text)) return true;
  if (/\)\s*:\s*[\w<>[\]|\s,.]+\s*(?:=>|\{)/.test(text)) return true;
  if (/\b(?:public|private|protected|readonly)\s+\w+\s*[:=]/.test(text)) return true;
  // Parameter type annotations: (value: string), (item: Item, index: number)
  if (
    /[(,]\s*[\w$]+\??\s*:\s*(?:string|number|boolean|any|unknown|void|never|object|Record<|Promise<|[A-Z][A-Za-z0-9_]*)(?=\s*[,)=;{])/.test(
      text,
    )
  ) {
    return true;
  }
  return false;
}

export function detectLanguage(raw: string): CodeLanguage {
  const text = raw.trim();
  if (!text) return 'typescript';
  if (/<\?php/i.test(text)) return 'php';
  if (looksJson(text)) return 'json';
  if (looksPython(text)) return 'python';
  if (looksPhp(text)) return 'php';
  if (looksBash(text)) return 'bash';
  if (looksTypeScript(text)) return 'typescript';
  return 'javascript';
}

/** Signals that a block of pasted text is source code rather than prose. */
function codeScore(text: string): number {
  let score = 0;
  if (/<\?php/i.test(text)) score += 4;
  if (/^\s*(?:import|export)\s+[\s\S]{0,120}?\bfrom\s*['"]/m.test(text)) score += 3;
  if (/^\s*(?:export\s+)?(?:const|let|var)\s+[\w$[{]/m.test(text)) score += 3;
  if (/^\s*(?:export\s+)?(?:async\s+)?function\b/m.test(text)) score += 3;
  if (/^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+\w+/m.test(text)) score += 3;
  if (/^\s*(?:async\s+)?def\s+\w+\s*\(/m.test(text)) score += 3;
  if (/^\s*from\s+[\w.]+\s+import\s+/m.test(text)) score += 3;
  if (/\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[\s\S]{0,240}?\b(?:FROM|VALUES|SET|WHERE|JOIN)\b/i.test(text)) {
    score += 3;
  }
  if (/^#!\s*\/usr\/bin\//m.test(text)) score += 4;
  if (/\b(?:npm|npx|yarn|pnpm|git|docker|curl|sudo|pip3?)\s+[\w@./-]/.test(text)) score += 3;
  if (/=>/.test(text)) score += 2;
  if (/\bfunction\s*[\w$]*\s*\(/.test(text)) score += 2;
  if (/^\s*<\/?[A-Za-z][\w-]*(?:\s[^>]*)?>/m.test(text)) score += 2;
  if (looksJson(text)) score += 4;
  if (/\b(?:return|throw)\s+[^;\n]+;?/.test(text)) score += 1;
  if (/\b(?:console\.(?:log|error|warn)|print\(|echo\s)/.test(text)) score += 1;
  if (/^\s*(?:if|for|while|switch)\s*\(.*\)\s*\{/m.test(text)) score += 1;
  if (/^\s*(?:try|catch|finally)\b/m.test(text)) score += 1;
  if (/^[\w$.[\]'"]+\s*(?:=|\+=|-=|\*=|\/=)\s*[^=\n]+$/m.test(text)) score += 1;
  if (/\b(?:interface|enum|type)\s+\w+/m.test(text)) score += 1;
  if (/\b(?:using|namespace|package)\s+[\w.]+;?/m.test(text)) score += 1;

  // Structure that prose rarely has.
  if (/;\s*$/m.test(text)) score += 1;
  if (/[{}]\s*$/m.test(text) || /^\s*[})\]]+[;,)]?\s*$/m.test(text)) score += 1;
  if (/^\s{2,}\S/m.test(text)) score += 1;
  if (/(?:=>|===|!==|==|!=|<=|>=|\+=|-=|\*=|\/=|&&|\|\||\+\+|--)/.test(text)) score += 1;
  if (/\w\s*[=<>]\s*[\w'"(\[]/.test(text)) score += 1;
  if (/[{}()[\]]/.test(text) && /(?:\w\s*\(|\bs\w*\.\w+)/.test(text)) score += 1;
  if (/["'`][^"'`\n]+["'`]/.test(text) && /[=,:;(){}]/.test(text)) score += 1;
  return score;
}

/** Signals that a block of pasted text is ordinary prose. */
function proseScore(text: string): number {
  let score = 0;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const multiline = text.includes('\n');

  const proseWords = words.filter((word) =>
    /^(?:the|a|an|and|or|but|is|are|was|were|to|of|in|on|for|with|that|this|it|you|your|we|our|they|be|been|have|has|had|not|from|will|would|can|could|should|all|so|if|as|at|by|about|when|what|which|who|there|their|them|my|me|please|just|very|really|also|then|than|because|while|after|before|over|into|out|up|down|again|here|how|why)$/i.test(
      word.replace(/[^\w']/g, ''),
    ),
  ).length;

  if (words.length >= 4 && proseWords / words.length >= 0.25) score += 3;
  if (words.length >= 8 && proseWords / words.length >= 0.15) score += 1;
  if (/[a-z][.,;:]?\s+[A-Z][a-z]/.test(text)) score += 1;
  if (/\b(?:I|I'm|I'll|I've|we're|it's|don't|doesn't|can't|won't)\b/.test(text)) score += 1;
  if (!multiline && words.length >= 14) score += 2;
  if (!/[;{}=<>()[\]$#@]/.test(text) && words.length >= 6) score += 2;
  if (/[.!?]\s*$/.test(text) && !/[;}{]$/.test(text.trim()) && words.length >= 5) score += 1;
  return score;
}

/**
 * Decide whether a chunk of pasted text is source code, and if so, which
 * language it is written in. Tuned to stay quiet on ordinary prose.
 */
export function detectCodeSnippet(raw: string): CodeSnippet | null {
  const text = raw.replace(/^[\r\n]+/, '').replace(/[\s\r\n]+$/, '');
  if (!text.trim()) return null;
  if (!text.includes('\n') && text.trim().length < 10) return null;

  const code = codeScore(text);
  const prose = proseScore(text);

  if (code < 3) return null;
  if (prose >= code) return null;
  if (prose >= 4) return null;

  return { code: text, language: detectLanguage(text) };
}

interface Insertion {
  start: number;
  end: number;
  inserted: string;
}

/** Work out what a single edit added: the inserted slice plus where it landed. */
function diffInsertion(previous: string, next: string): Insertion | null {
  if (next === previous) return null;
  const limit = Math.min(previous.length, next.length);
  let start = 0;
  while (start < limit && previous[start] === next[start]) start += 1;
  let previousEnd = previous.length;
  let nextEnd = next.length;
  while (previousEnd > start && nextEnd > start && previous[previousEnd - 1] === next[nextEnd - 1]) {
    previousEnd -= 1;
    nextEnd -= 1;
  }
  const inserted = next.slice(start, nextEnd);
  if (!inserted) return null;
  return { start, end: nextEnd, inserted };
}

function findFence(text: string): { start: number; end: number; tag: string; code: string } | null {
  const match = FENCE_RE.exec(text);
  if (!match || match.index === undefined) return null;
  return {
    start: match.index,
    end: match.index + match[0].length,
    tag: match[1] ?? '',
    code: match[2] ?? '',
  };
}

/**
 * Inspect a text-block edit. Returns the code to pull out when the edit was a
 * paste of code, with the prose around it; null when nothing should change.
 */
export function detectPaste(previous: string, next: string): PasteDetection | null {
  const insertion = diffInsertion(previous, next);
  if (!insertion) return null;
  const inserted = insertion.inserted;
  if (inserted.trim().length < 8) return null;

  // ```lang … ``` — the fence is authoritative, even with prose around it.
  if (inserted.includes('```')) {
    const fence = findFence(next);
    if (fence && fence.start >= insertion.start && fence.end <= insertion.end) {
      const code = fence.code.replace(/^[\r\n]+/, '').replace(/[\s\r\n]+$/, '');
      if (code.trim()) {
        return {
          code,
          language: languageForFence(fence.tag, code),
          before: next.slice(0, fence.start),
          after: next.slice(fence.end),
          fullText: next,
        };
      }
    }
  }

  if (!inserted.includes('\n') && inserted.trim().length < 12) return null;

  const snippet = detectCodeSnippet(inserted);
  if (!snippet) return null;

  return {
    ...snippet,
    before: next.slice(0, insertion.start),
    after: next.slice(insertion.end),
    fullText: next,
  };
}
