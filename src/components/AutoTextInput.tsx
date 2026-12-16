import React, { forwardRef, useCallback, useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

/**
 * Multiline TextInput that grows with its content on native *and* on the web.
 * react-native-web reports `scrollHeight` through onContentSizeChange, so the
 * same height loop works on both.
 */
export const AutoTextInput = forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { minHeight?: number }>(
  function AutoTextInput({ value, onChangeText, style, minHeight = 22, onContentSizeChange, ...rest }, ref) {
    const [contentHeight, setContentHeight] = useState(minHeight);

    const handleContentSize = useCallback(
      (event: Parameters<NonNullable<TextInputProps['onContentSizeChange']>>[0]) => {
        const next = Math.ceil(event.nativeEvent.contentSize.height);
        setContentHeight((current) => (Math.abs(current - next) > 1 ? next : current));
        onContentSizeChange?.(event);
      },
      [onContentSizeChange],
    );

    return (
      <TextInput
        {...rest}
        ref={ref}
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
