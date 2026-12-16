import React, { forwardRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Platform, TextInput, type TextInputProps } from 'react-native';

/**
 * Multiline TextInput that grows with its content on native *and* on the web.
 * react-native-web reports `scrollHeight` through onContentSizeChange, so the
 * same height loop works on both — except that `scrollHeight` can never go
 * below the height already applied, so a block would stay tall after its text
 * was replaced by something shorter (a paste lifted out into a code block, an
 * undo, or clearing the line). On the web we therefore re-measure against
 * `height: auto` whenever the value changes, which shrinks as well as grows.
 */
export const AutoTextInput = forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { minHeight?: number }>(
  function AutoTextInput({ value, onChangeText, style, minHeight = 22, onContentSizeChange, ...rest }, ref) {
    const [contentHeight, setContentHeight] = useState(minHeight);
    const nodeRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

    const attachRef = useCallback(
      (node: React.ComponentRef<typeof TextInput> | null) => {
        nodeRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<React.ComponentRef<typeof TextInput> | null>).current = node;
      },
      [ref],
    );

    const handleContentSize = useCallback(
      (event: Parameters<NonNullable<TextInputProps['onContentSizeChange']>>[0]) => {
        const next = Math.ceil(event.nativeEvent.contentSize.height);
        setContentHeight((current) => (Math.abs(current - next) > 1 ? next : current));
        onContentSizeChange?.(event);
      },
      [onContentSizeChange],
    );

    useLayoutEffect(() => {
      if (Platform.OS !== 'web') return;
      const node = nodeRef.current as unknown as HTMLTextAreaElement | null;
      if (!node || typeof node.scrollHeight !== 'number') return;
      const applied = node.style.height;
      node.style.height = 'auto';
      const measured = Math.ceil(node.scrollHeight);
      node.style.height = applied;
      if (!measured) return;
      const target = Math.max(minHeight, measured);
      setContentHeight((current) => (Math.abs(current - target) > 1 ? target : current));
      // Re-check after every height change too: a paste briefly paints the raw
      // text before it is lifted into another block, and that taller measure
      // would otherwise stick to a block whose text never changed.
    }, [contentHeight, value, minHeight]);

    return (
      <TextInput
        {...rest}
        {...(Platform.OS === 'web' ? { rows: 1 } : null)}
        ref={attachRef}
        value={value}
        onChangeText={onChangeText}
        multiline
        scrollEnabled={false}
        textAlignVertical="top"
        onContentSizeChange={handleContentSize}
        style={[style, { height: Math.max(minHeight, contentHeight) }]}
      />
    );
  },
);
