import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useToast } from '@/components/Toast';
import { usePalette } from '@/hooks/use-palette';
import { pickImageFromLibrary } from '@/lib/images';
import { fonts } from '@/theme/typography';
import type { ImageBlock } from '@/types';

const MIN_RATIO = 0.62;
const MAX_RATIO = 2.6;

export function ImageBlockView({
  block,
  onChange,
  onSelect,
  selected,
}: {
  block: ImageBlock;
  onChange: (block: ImageBlock) => void;
  onSelect?: () => void;
  selected?: boolean;
}) {
  const palette = usePalette();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const ratio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, block.aspectRatio || 4 / 3));

  const replace = async () => {
    onSelect?.();
    setBusy(true);
    try {
      const picked = await pickImageFromLibrary();
      if (picked) {
        onChange({ ...block, uri: picked.uri, aspectRatio: picked.aspectRatio, name: picked.name });
        toast.show('Image replaced');
      }
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not add that image');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: selected ? palette.accent : palette.hairline,
          backgroundColor: palette.surfaceAlt,
        },
      ]}
    >
      {block.uri ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Select image block" onPress={onSelect}>
          <Image source={{ uri: block.uri }} style={[styles.image, { aspectRatio: ratio }]} resizeMode="cover" />
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose image"
          onPress={replace}
          style={[styles.placeholder, { aspectRatio: ratio }]}
        >
          <Ionicons name="image-outline" size={22} color={palette.textMuted} />
          <Text style={[styles.placeholderText, { color: palette.textMuted }]}>Choose an image</Text>
        </Pressable>
      )}

      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Replace image"
          onPress={replace}
          style={({ pressed }) => [styles.overlayButton, { opacity: pressed ? 0.6 : 1 }]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FBF8F0" />
          ) : (
            <Ionicons name="image-outline" size={15} color="#FBF8F0" />
          )}
        </Pressable>
        {block.uri ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove image"
            onPress={() => {
              onSelect?.();
              onChange({ ...block, uri: '', name: undefined });
              toast.show('Image removed');
            }}
            style={({ pressed }) => [styles.overlayButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="trash-outline" size={15} color="#FBF8F0" />
          </Pressable>
        ) : null}
      </View>

      {block.name ? (
        <View style={styles.caption}>
          <Ionicons name="attach" size={11} color={palette.textMuted} />
          <Text style={[styles.captionText, { color: palette.textMuted }]} numberOfLines={1}>
            {block.name}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
  },
  placeholder: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  placeholderText: {
    fontFamily: fonts.sans,
    fontSize: 13,
  },
  overlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  overlayButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,18,17,0.52)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  captionText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    flexShrink: 1,
  },
});
