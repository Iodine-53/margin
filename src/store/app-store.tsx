import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { buildSeedState } from '@/data/seed';
import { createNote as makeNote } from '@/lib/notes';
import type { Note, PersistedState, ThemeName } from '@/types';

const STORAGE_KEY = 'margin.state.v1';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface AppContextValue {
  hydrated: boolean;
  notes: Note[];
  theme: ThemeName;
  saveState: SaveState;
  lastSavedAt: number | null;
  getNote: (id: string) => Note | undefined;
  addNote: () => Note;
  updateNote: (id: string, updater: (note: Note) => Note) => void;
  deleteNote: (id: string) => void;
  restoreNote: (note: Note) => void;
  togglePin: (id: string) => void;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Tolerate a partial or older payload instead of dropping the notebook. */
function normalize(raw: unknown): PersistedState | null {
  if (!isRecord(raw) || !Array.isArray(raw.notes)) return null;
  const notes = raw.notes.filter((note): note is Note => {
    if (!isRecord(note)) return false;
    return typeof note.id === 'string' && Array.isArray(note.blocks);
  });
  const settings = isRecord(raw.settings) ? raw.settings : {};
  return {
    version: 1,
    notes: notes.map((note) => ({
      ...note,
      title: typeof note.title === 'string' ? note.title : '',
      tags: Array.isArray(note.tags) ? note.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      pinned: Boolean(note.pinned),
      createdAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
      updatedAt: typeof note.updatedAt === 'number' ? note.updatedAt : Date.now(),
    })),
    settings: { theme: settings.theme === 'night' ? 'night' : 'paper' },
  };
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => ({ version: 1, notes: [], settings: { theme: 'paper' } }));
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydratedRef = useRef(false);
  const firstWrite = useRef(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;
        const parsed = stored ? normalize(JSON.parse(stored)) : null;
        if (parsed) {
          setState(parsed);
        } else {
          const seed = buildSeedState();
          setState(seed);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
          setLastSavedAt(Date.now());
        }
      } catch {
        if (!active) return;
        setState(buildSeedState());
      } finally {
        if (active) {
          hydratedRef.current = true;
          setHydrated(true);
          setSaveState('saved');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (firstWrite.current) {
      firstWrite.current = false;
      return;
    }
    setSaveState('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        .then(() => {
          setSaveState('saved');
          setLastSavedAt(Date.now());
        })
        .catch(() => setSaveState('error'));
    }, 220);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state]);

  const getNote = useCallback((id: string) => state.notes.find((note) => note.id === id), [state.notes]);

  const addNote = useCallback(() => {
    const note = makeNote();
    setState((current) => ({ ...current, notes: [note, ...current.notes] }));
    return note;
  }, []);

  const updateNote = useCallback((id: string, updater: (note: Note) => Note) => {
    setState((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === id ? { ...updater(note), updatedAt: Date.now() } : note,
      ),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
  }, []);

  const restoreNote = useCallback((note: Note) => {
    setState((current) => ({ ...current, notes: [note, ...current.notes.filter((entry) => entry.id !== note.id)] }));
  }, []);

  const togglePin = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      notes: current.notes.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)),
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeName) => {
    setState((current) => ({ ...current, settings: { ...current.settings, theme } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, theme: current.settings.theme === 'paper' ? 'night' : 'paper' },
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      notes: state.notes,
      theme: state.settings.theme,
      saveState,
      lastSavedAt,
      getNote,
      addNote,
      updateNote,
      deleteNote,
      restoreNote,
      togglePin,
      setTheme,
      toggleTheme,
    }),
    [
      hydrated,
      state.notes,
      state.settings.theme,
      saveState,
      lastSavedAt,
      getNote,
      addNote,
      updateNote,
      deleteNote,
      restoreNote,
      togglePin,
      setTheme,
      toggleTheme,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppState must be used inside AppStateProvider');
  return context;
}
