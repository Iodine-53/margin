import { useAppState } from '@/store/app-store';
import { PALETTES, type Palette } from '@/theme/tokens';

export function usePalette(): Palette {
  const { theme } = useAppState();
  return PALETTES[theme];
}
