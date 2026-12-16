import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  /** A single tap target shown on the pill, e.g. Undo. */
  action?: ToastAction;
  /** How long the pill stays up, in ms. Defaults to 1900, or 4600 with an action. */
  duration?: number;
}

interface ToastContextValue {
  show: (message: string, options?: ToastOptions) => void;
  hide: () => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const palette = usePalette();
  const [content, setContent] = useState<{ message: string; action?: ToastAction } | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fadeOut = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: false }).start(({ finished }) => {
      if (finished) setContent(null);
    });
  }, [opacity]);

  const show = useCallback(
    (text: string, options?: ToastOptions) => {
      setContent({ message: text, action: options?.action });
      if (hideTimer.current) clearTimeout(hideTimer.current);
      opacity.stopAnimation();
      Animated.timing(opacity, { toValue: 1, duration: 140, useNativeDriver: false }).start();
      const duration = options?.duration ?? (options?.action ? 4600 : 1900);
      hideTimer.current = setTimeout(fadeOut, duration);
    },
    [fadeOut, opacity],
  );

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  const action = content?.action;

  return (
    <ToastContext.Provider value={{ show, hide: fadeOut }}>
      <View style={styles.root}>
        {children}
        {content ? (
          <Animated.View pointerEvents="box-none" style={[styles.host, { opacity }]}>
            <View style={[styles.toast, { backgroundColor: palette.isDark ? '#E9E6DD' : '#23211C' }]}>
              <Text style={[styles.text, { color: palette.isDark ? '#14130F' : '#FBF8F0' }]}>
                {content.message}
              </Text>
              {action ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  onPress={() => {
                    fadeOut();
                    action.onPress();
                  }}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.action,
                    {
                      backgroundColor: palette.isDark ? 'rgba(20,19,15,0.1)' : 'rgba(251,248,240,0.14)',
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.actionText, { color: palette.isDark ? '#14130F' : '#FBF8F0' }]}>
                    {action.label}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 108,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 9,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  text: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    flexShrink: 1,
  },
  action: {
    height: 26,
    paddingHorizontal: 11,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.1,
  },
});
