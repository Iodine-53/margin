import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useToast } from '@/components/Toast';
import { Chip } from '@/components/primitives';
import { pluralise } from '@/lib/format';
import { LANGUAGES, TOKEN_COLORS, highlight, languageMeta } from '@/lib/highlight';
import { CODE_CARD } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import type { CodeBlock } from '@/types';

export function CodeBlockView({
  block,
  onChange,
  autoFocus,
  onFocus,
}: {
  block: CodeBlock;
  onChange: (block: CodeBlock) => void;
  autoFocus?: boolean;
  onFocus?: () => void;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(Boolean(autoFocus));
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!autoFocus) return;
    setEditing(true);
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  const lines = useMemo(() => highlight(block.code, block.language), [block.code, block.language]);
  const language = languageMeta(block.language);
  const hasCode = block.code.trim().length > 0;

  const copy = async () => {
    onFocus?.();
    if (!hasCode) {
      toast.show('Nothing to copy yet');
      return;
    }
    try {
      await Clipboard.setStringAsync(block.code);
      toast.show(`${language.label} copied`);
    } catch {
      toast.show('Could not copy');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.languageRow}
          keyboardShouldPersistTaps="handled"
        >
          {LANGUAGES.map((option) => (
            <Chip
              key={option.id}
              tone="code"
              label={option.short}
              active={option.id === block.language}
              accessibilityLabel={`Set language ${option.label}`}
              onPress={() => onChange({ ...block, language: option.id })}
            />
          ))}
        </ScrollView>
      </View>

      {editing ? (
        <TextInput
          ref={inputRef}
          value={block.code}
          onChangeText={(code) => onChange({ ...block, code })}
          onFocus={onFocus}
          accessibilityLabel="Code content"
          placeholder="Paste or write code…"
          placeholderTextColor={CODE_CARD.muted}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          style={styles.input}
          scrollEnabled={false}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit code"
          onPress={() => {
            setEditing(true);
            onFocus?.();
            setTimeout(() => inputRef.current?.focus(), 40);
          }}
          style={styles.preview}
        >
          {hasCode ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.previewContent}>
              <View>
                {lines.map((tokens, index) => (
                  <View key={`line-${index}`} style={styles.line}>
                    <Text style={styles.lineNumber}>{index + 1}</Text>
                    <Text style={styles.lineText}>
                      {tokens.map((token, tokenIndex) => (
                        <Text key={`token-${tokenIndex}`} style={{ color: TOKEN_COLORS[token.kind] }}>
                          {token.text}
                        </Text>
                      ))}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyText}>Tap to write code</Text>
            </View>
          )}
        </Pressable>
      )}
      {!editing && hasCode ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(20,24,26,0)', CODE_CARD.bg]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.previewFade}
        />
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {language.label} ·{' '}
          {pluralise(
            lines.filter((line, index) => index < lines.length - 1 || line.some((token) => token.text.trim())).length,
            'line',
          )}
        </Text>
        <View style={styles.footerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy code"
            onPress={copy}
            hitSlop={6}
            style={({ pressed }) => [styles.copyButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="copy-outline" size={13} color={CODE_CARD.chipActiveText} />
            <Text style={styles.copyText}>Copy</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Preview code' : 'Edit code'}
            onPress={() => setEditing((current) => !current)}
            hitSlop={6}
            style={({ pressed }) => [styles.modeButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name={editing ? 'eye-outline' : 'pencil'} size={12} color="#C9D4CE" />
            <Text style={styles.modeText}>{editing ? 'Preview' : 'Edit'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const CODE_FONT = Platform.select({ web: fonts.mono, default: fonts.mono });

const styles = StyleSheet.create({
  card: {
    backgroundColor: CODE_CARD.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CODE_CARD.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CODE_CARD.header,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: CODE_CARD.border,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingRight: 6,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 8,
    backgroundColor: CODE_CARD.chipActive,
  },
  copyText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11.5,
    color: CODE_CARD.chipActiveText,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    fontFamily: CODE_FONT,
    fontSize: 12.5,
    lineHeight: 19,
    color: CODE_CARD.text,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 74,
  },
  preview: {
    paddingVertical: 10,
  },
  previewFade: {
    position: 'absolute',
    right: 0,
    top: 42,
    bottom: 38,
    width: 26,
  },
  previewContent: {
    paddingHorizontal: 12,
    paddingRight: 22,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  lineNumber: {
    fontFamily: CODE_FONT,
    fontSize: 11,
    lineHeight: 19,
    color: CODE_CARD.gutter,
    width: 22,
    textAlign: 'right',
    marginRight: 11,
  },
  lineText: {
    fontFamily: CODE_FONT,
    fontSize: 12.5,
    lineHeight: 19,
    color: CODE_CARD.text,
  },
  emptyPreview: {
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  emptyText: {
    fontFamily: fonts.mono,
    fontSize: 12.5,
    color: CODE_CARD.muted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: CODE_CARD.border,
  },
  footerText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#7C8882',
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  modeText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    color: '#C9D4CE',
  },
});
