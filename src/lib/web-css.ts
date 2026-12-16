import { Platform } from 'react-native';

/** Small page-level fixes for the web export (focus rings, overscroll colour). */
export function installWebStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById('margin-web-styles')) return;
  const style = document.createElement('style');
  style.id = 'margin-web-styles';
  style.textContent = [
    'input:focus, textarea:focus { outline: none !important; }',
    'input, textarea { -webkit-tap-highlight-color: transparent; }',
    'html, body, #root { height: 100%; }',
    'body { margin: 0; overscroll-behavior-y: none; }',
  ].join('\n');
  document.head.appendChild(style);
}

export function setWebBackground(color: string): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  document.body.style.backgroundColor = color;
  const root = document.getElementById('root');
  if (root) root.style.backgroundColor = color;
}
