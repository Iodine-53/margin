import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function IconButton({
  name,
  label,
  onPress,
  size = 20,
  color,
  style,
  disabled,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => [
        styles.iconButton,
        { opacity: disabled ? 0.35 : pressed ? 0.55 : 1 },
        style,
      ]}
    >
      <Ionicons name={name} size={size} color={color ?? palette.textSecondary} />
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
  tone = 'neutral',
  accessibilityLabel,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: IconName;
  tone?: 'neutral' | 'code';
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const background = tone === 'code'
    ? active ? 'rgba(130,214,182,0.16)' : 'transparent'
    : active ? palette.accent : palette.surfaceAlt;
  const textColor = tone === 'code'
    ? active ? '#9CE3C7' : '#96A19B'
    : active ? palette.onAccent : palette.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: Boolean(active) }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: background, opacity: pressed ? 0.75 : 1 },
        tone === 'code' && styles.chipCode,
        active && tone === 'neutral' && styles.chipActiveShadow,
      ]}
    >
      {icon ? <Ionicons name={icon} size={13} color={textColor} style={{ marginRight: 5 }} /> : null}
      <Text style={[styles.chipText, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TagPill({ label, onRemove }: { label: string; onRemove?: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole={onRemove ? 'button' : undefined}
      accessibilityLabel={onRemove ? `Remove tag ${label}` : undefined}
      onPress={onRemove}
      disabled={!onRemove}
      style={[styles.tag, { backgroundColor: palette.tagBg }]}
    >
      <Text style={[styles.tagText, { color: palette.tagText }]}>{label}</Text>
      {onRemove ? <Ionicons name="close" size={12} color={palette.textMuted} style={{ marginLeft: 4 }} /> : null}
    </Pressable>
  );
}

export function SectionLabel({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const palette = usePalette();
  return <Text style={[styles.sectionLabel, { color: palette.textMuted }, style]}>{children}</Text>;
}

export const textStyles = StyleSheet.create({
  body: {
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 23,
  },
});

const styles = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  chip: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCode: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipActiveShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  chipText: {
    fontFamily: fonts.sansMedium,
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 7,
  },
  tagText: {
    fontFamily: fonts.sansMedium,
    fontSize: 11.5,
  },
  sectionLabel: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
});
