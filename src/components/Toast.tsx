import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { fonts } from '@/theme/typography';

interface ToastContextValue {
  show: (message: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const palette = usePalette();
  const [message, setMessage] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (text: string) => {
      setMessage(text);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      Animated.timing(opacity, { toValue: 1, duration: 140, useNativeDriver: false }).start();
      hideTimer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: false }).start(({ finished }) => {
          if (finished) setMessage(null);
        });
      }, 1900);
    },
    [opacity],
  );

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      <View style={styles.root}>
        {children}
        {message ? (
          <Animated.View pointerEvents="none" style={[styles.host, { opacity }]}>
            <View style={[styles.toast, { backgroundColor: palette.isDark ? '#E9E6DD' : '#23211C' }]}>
              <Text style={[styles.text, { color: palette.isDark ? '#14130F' : '#FBF8F0' }]}>{message}</Text>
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
    paddingHorizontal: 16,
    paddingVertical: 11,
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
  },
});
