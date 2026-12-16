import React, { useEffect, useRef } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { AutoTextInput } from '@/components/AutoTextInput';
import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';
import type { TextBlock } from '@/types';

export function TextBlockView({
  block,
  onChange,
  autoFocus,
  onFocus,
}: {
  block: TextBlock;
  onChange: (block: TextBlock) => void;
  autoFocus?: boolean;
  onFocus?: () => void;
}) {
  const palette = usePalette();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const isHeading = block.kind === 'heading';

  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  return (
    <AutoTextInput
      ref={inputRef}
      value={block.text}
      onChangeText={(text) => onChange({ ...block, text })}
      onFocus={onFocus}
      accessibilityLabel={isHeading ? 'Heading text' : 'Text block content'}
      placeholder={isHeading ? 'Section heading' : 'Write something…'}
      placeholderTextColor={palette.textMuted}
      style={[
        isHeading ? styles.heading : styles.text,
        { color: isHeading ? palette.text : palette.textSecondary },
      ]}
      minHeight={isHeading ? 30 : 24}
    />
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 24,
    paddingTop: 2,
    paddingBottom: 2,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 21,
    lineHeight: 29,
    paddingTop: 6,
    paddingBottom: 2,
  },
});
