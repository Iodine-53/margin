import type { CodeLanguage } from '@/types';

export interface LanguageMeta {
  id: CodeLanguage;
  label: string;
  short: string;
}

export const LANGUAGES: LanguageMeta[] = [
  { id: 'typescript', label: 'TypeScript', short: 'TS' },
  { id: 'javascript', label: 'JavaScript', short: 'JS' },
  { id: 'php', label: 'PHP', short: 'PHP' },
  { id: 'python', label: 'Python', short: 'PY' },
  { id: 'bash', label: 'Bash', short: 'SH' },
  { id: 'json', label: 'JSON', short: 'JSON' },
];

export function languageMeta(id: CodeLanguage): LanguageMeta {
  return LANGUAGES.find((language) => language.id === id) ?? LANGUAGES[0];
}

export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'function'
  | 'type'
  | 'property'
  | 'operator'
  | 'punctuation';

export interface Token {
  text: string;
  kind: TokenKind;
}

export const TOKEN_COLORS: Record<TokenKind, string> = {
  plain: '#E4E2DB',
  comment: '#6E7C75',
  string: '#A9D8B5',
  number: '#EFC08A',
  keyword: '#C9A6F0',
  function: '#8FC5F0',
  type: '#F1D28C',
  property: '#9CCFC5',
  operator: '#B9C2BC',
  punctuation: '#8E9A94',
};

const COMMON_TS = [
  'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function', 'return', 'if', 'else',
  'for', 'while', 'async', 'await', 'new', 'class', 'extends', 'interface', 'type', 'enum', 'try',
  'catch', 'finally', 'throw', 'switch', 'case', 'break', 'continue', 'typeof', 'instanceof', 'in',
  'of', 'this', 'super', 'null', 'undefined', 'true', 'false', 'void', 'as', 'implements', 'public',
  'private', 'protected', 'readonly', 'static', 'yield', 'delete', 'do',
];

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  typescript: new Set([...COMMON_TS, 'string', 'number', 'boolean', 'any', 'unknown', 'never', 'never[]', 'Promise', 'Partial', 'Record', 'Array']),
  javascript: new Set(COMMON_TS),
  php: new Set([
    '<?php', '?>', 'function', 'return', 'if', 'else', 'elseif', 'foreach', 'for', 'while', 'echo',
    'print', 'new', 'class', 'extends', 'implements', 'public', 'private', 'protected', 'static',
    'const', 'use', 'namespace', 'try', 'catch', 'finally', 'throw', 'true', 'false', 'null', 'array',
    'as', 'fn', 'match', 'switch', 'case', 'break', 'continue', 'isset', 'empty', 'require', 'include',
  ]),
  python: new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'import', 'from',
    'as', 'class', 'try', 'except', 'finally', 'with', 'lambda', 'yield', 'pass', 'raise', 'None',
    'True', 'False', 'self', 'async', 'await', 'global', 'nonlocal', 'assert', 'del', 'is',
  ]),
  bash: new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'case', 'esac', 'function',
    'echo', 'export', 'cd', 'source', 'return', 'exit', 'local', 'set', 'alias', 'sudo',
  ]),
  json: new Set(['true', 'false', 'null']),
};

const BLOCK_COMMENT_LANGUAGES = new Set<CodeLanguage>(['typescript', 'javascript', 'php']);
const HASH_COMMENT_LANGUAGES = new Set<CodeLanguage>(['python', 'bash', 'php']);

const TOKEN_RE = new RegExp(
  [
    '(\\/\\/[^\\n]*|\\/\\*|\\*\\/)', // 1 comment
    '("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`)', // 2 string
    '\\b(0[xX][0-9a-fA-F]+|\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\b', // 3 number
    '([A-Za-z_$\\\\][\\w$\\\\]*)', // 4 identifier
    '(=>|===|!==|==|!=|<=|>=|\\?\\?|&&|\\|\\||\\+\\+|--|[-+*/%=<>!?:&|^~])', // 5 operator
    '([{}()\\[\\],.;@])', // 6 punctuation
    '(\\s+)', // 7 whitespace
    '(.)', // 8 anything else
  ].join('|'),
  'g',
);

function hashCommentIndex(line: string, language: CodeLanguage): number {
  if (!HASH_COMMENT_LANGUAGES.has(language)) return -1;
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== '#') continue;
    // A '#' inside a string is not a comment.
    const before = line.slice(0, index);
    const quotes = (before.match(/['"]/g) ?? []).length;
    if (quotes % 2 === 1) continue;
    if (language === 'php' && line.trimStart().startsWith('#')) return index;
    if (language !== 'php') return index;
    return index;
  }
  return -1;
}

function classifyIdentifier(
  value: string,
  language: CodeLanguage,
  rest: string,
  previousChar: string,
): TokenKind {
  if (KEYWORDS[language].has(value)) return 'keyword';
  if (language === 'json') return 'property';
  const nextMeaningful = rest.trimStart();
  if (nextMeaningful.startsWith('(')) return 'function';
  if (previousChar === '.') return 'property';
  if (/^[A-Z]/.test(value)) return 'type';
  return 'plain';
}

/** Tokenise source into coloured segments, line by line. */
export function highlight(code: string, language: CodeLanguage): Token[][] {
  const lines = code.replace(/\t/g, '  ').split('\n');
  let inBlockComment = false;

  return lines.map((rawLine) => {
    const line = rawLine;
    const tokens: Token[] = [];
    const commentStart = hashCommentIndex(line, language);
    const scanEnd = commentStart === -1 ? line.length : commentStart;

    if (inBlockComment) {
      const close = line.indexOf('*/');
      if (close === -1) {
        return [{ text: line || ' ', kind: 'comment' }];
      }
      tokens.push({ text: line.slice(0, close + 2), kind: 'comment' });
      inBlockComment = false;
      if (close + 2 < line.length) {
        tokens.push({ text: line.slice(close + 2), kind: 'plain' });
      }
      return tokens;
    }

    const segment = line.slice(0, scanEnd);
    TOKEN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = TOKEN_RE.exec(segment)) !== null) {
      const text = match[0];
      if (match[1] !== undefined) {
        if (text === '*/') {
          inBlockComment = false;
          tokens.push({ text, kind: 'comment' });
          continue;
        }
        if (text === '/*') {
          if (!BLOCK_COMMENT_LANGUAGES.has(language)) {
            tokens.push({ text, kind: 'operator' });
            continue;
          }
          const close = segment.indexOf('*/', TOKEN_RE.lastIndex);
          if (close === -1) {
            inBlockComment = true;
            tokens.push({ text: segment.slice(match.index), kind: 'comment' });
            TOKEN_RE.lastIndex = segment.length;
            continue;
          }
          tokens.push({ text: segment.slice(match.index, close + 2), kind: 'comment' });
          TOKEN_RE.lastIndex = close + 2;
          continue;
        }
        tokens.push({ text, kind: 'comment' });
        continue;
      }
      if (match[2] !== undefined) {
        tokens.push({ text, kind: 'string' });
        continue;
      }
      if (match[3] !== undefined) {
        tokens.push({ text, kind: 'number' });
        continue;
      }
      if (match[4] !== undefined) {
        const rest = segment.slice(TOKEN_RE.lastIndex);
        const previous = tokens.length > 0 ? tokens[tokens.length - 1].text.slice(-1) : '';
        tokens.push({ text, kind: classifyIdentifier(text, language, rest, previous) });
        continue;
      }
      if (match[5] !== undefined) {
        tokens.push({ text, kind: 'operator' });
        continue;
      }
      if (match[6] !== undefined) {
        tokens.push({ text, kind: 'punctuation' });
        continue;
      }
      tokens.push({ text, kind: 'plain' });
    }

    if (commentStart !== -1) {
      tokens.push({ text: line.slice(commentStart), kind: 'comment' });
    }
    if (tokens.length === 0) tokens.push({ text: ' ', kind: 'plain' });
    return tokens;
  });
}
