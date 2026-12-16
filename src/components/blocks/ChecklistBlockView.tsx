import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AutoTextInput } from '@/components/AutoTextInput';
import { usePalette } from '@/hooks/use-palette';
import { createChecklistItem } from '@/lib/notes';
import { fonts } from '@/theme/typography';
import type { ChecklistBlock, ChecklistItem } from '@/types';

export function ChecklistBlockView({
  block,
  onChange,
  autoFocus,
  onFocus,
}: {
  block: ChecklistBlock;
  onChange: (block: ChecklistBlock) => void;
  autoFocus?: boolean;
  onFocus?: () => void;
}) {
  const palette = usePalette();
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const inputs = useRef<Record<string, React.ComponentRef<typeof TextInput> | null>>({});

  useEffect(() => {
    if (autoFocus && block.items.length > 0) {
      const first = block.items[0];
      const timer = setTimeout(() => inputs.current[first.id]?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [autoFocus, block.items]);

  useEffect(() => {
    if (!focusItemId) return;
    const timer = setTimeout(() => {
      inputs.current[focusItemId]?.focus();
      setFocusItemId(null);
    }, 40);
    return () => clearTimeout(timer);
  }, [focusItemId]);

  const patchItem = (id: string, patch: Partial<ChecklistItem>) => {
    onChange({ ...block, items: block.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  };

  const addItemAfter = (index: number) => {
    const item = createChecklistItem();
    const items = [...block.items];
    items.splice(index + 1, 0, item);
    onChange({ ...block, items });
    setFocusItemId(item.id);
  };

  const addItem = () => addItemAfter(block.items.length - 1);

  const removeItem = (id: string) => {
    const items = block.items.filter((item) => item.id !== id);
    onChange({ ...block, items: items.length > 0 ? items : [createChecklistItem()] });
  };

  const done = block.items.filter((item) => item.done && item.text.trim()).length;
  const total = block.items.filter((item) => item.text.trim()).length;

  return (
    <View style={styles.root}>
      {block.items.map((item, index) => (
        <View key={item.id} style={styles.row}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
            accessibilityLabel={`Toggle ${item.text || 'list item'}`}
            onPress={() => patchItem(item.id, { done: !item.done })}
            hitSlop={8}
            style={[
              styles.box,
              {
                borderColor: item.done ? palette.accent : palette.textMuted,
                backgroundColor: item.done ? palette.accent : 'transparent',
              },
            ]}
          >
            {item.done ? <Ionicons name="checkmark" size={13} color={palette.onAccent} /> : null}
          </Pressable>
          <AutoTextInput
            ref={(node) => {
              inputs.current[item.id] = node;
            }}
            value={item.text}
            onChangeText={(text) => patchItem(item.id, { text })}
            onFocus={onFocus}
            accessibilityLabel="Checklist item text"
            placeholder="List item"
            placeholderTextColor={palette.textMuted}
            returnKeyType="done"
            blurOnSubmit
            onSubmitEditing={() => addItemAfter(index)}
            style={[
              styles.itemText,
              {
                color: item.done ? palette.textMuted : palette.textSecondary,
                textDecorationLine: item.done ? 'line-through' : 'none',
              },
            ]}
            minHeight={22}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove checklist item"
            onPress={() => removeItem(item.id)}
            hitSlop={8}
            style={({ pressed }) => [styles.remove, { opacity: pressed ? 0.5 : 0.55 }]}
          >
            <Ionicons name="close" size={14} color={palette.textMuted} />
          </Pressable>
        </View>
      ))}

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add checklist item"
          onPress={addItem}
          style={({ pressed }) => [styles.addRow, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Ionicons name="add" size={15} color={palette.accent} />
          <Text style={[styles.addText, { color: palette.accentText }]}>Add item</Text>
        </Pressable>
        {total > 0 ? (
          <Text style={[styles.count, { color: palette.textMuted }]}>
            {done}/{total} done
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 2,
    minHeight: 30,
  },
  box: {
    width: 21,
    height: 21,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  itemText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14.5,
    lineHeight: 22,
    paddingTop: 1,
    paddingBottom: 1,
  },
  remove: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingLeft: 1,
  },
  addText: {
    fontFamily: fonts.sansMedium,
    fontSize: 12.5,
  },
  count: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
  },
});
