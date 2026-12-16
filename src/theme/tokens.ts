import type { ThemeName } from '@/types';

export interface Palette {
  name: ThemeName;
  label: string;
  /** Page background. */
  bg: string;
  /** Card, sheet and input background. */
  surface: string;
  /** Recessed background: chips, pills, inactive segments. */
  surfaceAlt: string;
  /** Pressed state for recessed surfaces. */
  surfacePress: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  hairline: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  onAccent: string;
  danger: string;
  dangerSoft: string;
  pin: string;
  tagBg: string;
  tagText: string;
  scrim: string;
  shadow: string;
  isDark: boolean;
}

export const PALETTES: Record<ThemeName, Palette> = {
  paper: {
    name: 'paper',
    label: 'Paper',
    bg: '#F4F1E8',
    surface: '#FFFDF7',
    surfaceAlt: '#EBE5D7',
    surfacePress: '#E1DAC9',
    text: '#1B1A16',
    textSecondary: '#4C473D',
    textMuted: '#7D7768',
    border: 'rgba(27,26,22,0.12)',
    hairline: 'rgba(27,26,22,0.07)',
    accent: '#1E5748',
    accentSoft: '#DEEAE2',
    accentText: '#1B4C40',
    onAccent: '#F7FBF8',
    danger: '#B23A2E',
    dangerSoft: '#F4E1DD',
    pin: '#A9691A',
    tagBg: '#EEE7D7',
    tagText: '#5C5648',
    scrim: 'rgba(24,21,16,0.42)',
    shadow: '#2B2418',
    isDark: false,
  },
  night: {
    name: 'night',
    label: 'Night',
    bg: '#0F1211',
    surface: '#181C1A',
    surfaceAlt: '#222825',
    surfacePress: '#2B322E',
    text: '#F1EFE7',
    textSecondary: '#C5C2B7',
    textMuted: '#8C938D',
    border: 'rgba(240,238,231,0.14)',
    hairline: 'rgba(240,238,231,0.07)',
    accent: '#82D6B6',
    accentSoft: 'rgba(130,214,182,0.14)',
    accentText: '#9CE3C7',
    onAccent: '#07130E',
    danger: '#E9836F',
    dangerSoft: 'rgba(233,131,111,0.16)',
    pin: '#E0AE63',
    tagBg: '#232A26',
    tagText: '#BEBBB0',
    scrim: 'rgba(0,0,0,0.6)',
    shadow: '#000000',
    isDark: true,
  },
};

/** Code cards stay dark in both themes — high contrast is the point. */
export const CODE_CARD = {
  bg: '#14181A',
  header: '#101416',
  border: 'rgba(255,255,255,0.07)',
  gutter: '#5D6A66',
  text: '#E4E2DB',
  muted: '#8B958F',
  chipActive: 'rgba(130,214,182,0.16)',
  chipActiveText: '#9CE3C7',
  chipText: '#96A19B',
  lineHighlight: 'rgba(255,255,255,0.04)',
};
