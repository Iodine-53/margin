import { Fraunces_500Medium, Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_400Regular, JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/Toast';
import { usePalette } from '@/hooks/use-palette';
import { installWebStyles, setWebBackground } from '@/lib/web-css';
import { NoteEditorScreen } from '@/screens/NoteEditorScreen';
import { NotesListScreen } from '@/screens/NotesListScreen';
import { AppStateProvider, useAppState } from '@/store/app-store';
import { fonts } from '@/theme/typography';

type Route = { name: 'list' } | { name: 'editor'; noteId: string; isNew?: boolean };

function Shell() {
  const palette = usePalette();
  const { hydrated, addNote } = useAppState();
  const [route, setRoute] = useState<Route>({ name: 'list' });

  useEffect(() => {
    setWebBackground(palette.bg);
  }, [palette.bg]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'editor') {
        setRoute({ name: 'list' });
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [route.name]);

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View style={styles.column}>
      {!hydrated ? (
        <View style={styles.splash}>
          <Text style={[styles.splashWord, { color: palette.text }]}>Margin.</Text>
          <ActivityIndicator size="small" color={palette.accent} />
        </View>
      ) : route.name === 'list' ? (
        <NotesListScreen
          onOpen={(noteId) => setRoute({ name: 'editor', noteId })}
          onNew={() => {
            const note = addNote();
            setRoute({ name: 'editor', noteId: note.id, isNew: true });
          }}
        />
      ) : (
        <NoteEditorScreen
          noteId={route.noteId}
          autoFocusTitle={route.isNew}
          onBack={() => setRoute({ name: 'list' })}
        />
      )}
      </View>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display]: Fraunces_600SemiBold,
    [fonts.displayMedium]: Fraunces_500Medium,
    [fonts.sans]: Inter_400Regular,
    [fonts.sansMedium]: Inter_500Medium,
    [fonts.sansSemiBold]: Inter_600SemiBold,
    [fonts.mono]: JetBrainsMono_400Regular,
    [fonts.monoMedium]: JetBrainsMono_500Medium,
  });

  useEffect(() => {
    installWebStyles();
  }, []);

  if (!fontsLoaded && !fontError) {
    return <View style={styles.fontGate} />;
  }

  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <ToastProvider>
          <Shell />
        </ToastProvider>
      </AppStateProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  fontGate: {
    flex: 1,
    backgroundColor: '#F4F1E8',
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  splashWord: {
    fontFamily: fonts.display,
    fontSize: 28,
  },
});
