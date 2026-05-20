import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeName, ThemePreference } from '../types';

interface ThemeContextValue {
  theme: ThemeName;
  accent: string;
  isDark: boolean;
  setTheme: (theme: ThemeName) => void;
  setAccent: (accent: string) => void;
  toggleDarkLight: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'tome_theme_v2';
const DARK_THEMES: ThemeName[] = ['midnight', 'oled'];

export const THEME_PRESETS: Array<{ name: ThemeName; label: string; preview: string }> = [
  { name: 'daylight', label: 'Daylight', preview: 'linear-gradient(180deg,#F4F0EA,#D9D5CC)' },
  { name: 'sepia',    label: 'Sepia',    preview: 'linear-gradient(180deg,#F2E9D8,#DACFB6)' },
  { name: 'ink',      label: 'Ink',      preview: 'linear-gradient(180deg,#ECEFF3,#BFC6D1)' },
  { name: 'midnight', label: 'Midnight', preview: 'linear-gradient(180deg,#15131A,#0E0C12)' },
  { name: 'oled',     label: 'OLED',     preview: 'linear-gradient(180deg,#000,#0a0a0d)' },
];

export const ACCENT_PRESETS = [
  '#4F8FF7',
  '#C7FF3E',
  '#F472B6',
  '#FB923C',
  '#A78BFA',
  '#34D399',
  '#F87171',
  '#FACC15',
];

function readStored(): ThemePreference {
  if (typeof localStorage === 'undefined') return { name: 'daylight', accent: ACCENT_PRESETS[0] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ThemePreference;
      if (parsed && typeof parsed === 'object' && parsed.name) {
        return { name: parsed.name, accent: parsed.accent || ACCENT_PRESETS[0] };
      }
    }
  } catch {}
  return { name: 'daylight', accent: ACCENT_PRESETS[0] };
}

function applyAccent(accent: string) {
  const root = document.documentElement;
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-foreground', readableForeground(accent));
  root.style.setProperty('--ring', `color-mix(in oklch, ${accent} 55%, transparent)`);
}

function readableForeground(accent: string): string {
  const hex = accent.replace('#', '');
  if (hex.length !== 6) return '#ffffff';
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#11151B' : '#FFFFFF';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [{ name, accent }, setPref] = useState<ThemePreference>(() => readStored());

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = name;
    root.dataset.mode = DARK_THEMES.includes(name) ? 'dark' : 'light';
    applyAccent(accent);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, accent }));
    } catch {}
  }, [name, accent]);

  const value = useMemo<ThemeContextValue>(() => ({
    theme: name,
    accent,
    isDark: DARK_THEMES.includes(name),
    setTheme: (next) => setPref(prev => ({ ...prev, name: next })),
    setAccent: (next) => setPref(prev => ({ ...prev, accent: next })),
    toggleDarkLight: () =>
      setPref(prev => ({ ...prev, name: DARK_THEMES.includes(prev.name) ? 'daylight' : 'midnight' })),
  }), [name, accent]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
