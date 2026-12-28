'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

/**
 * Dos versiones 100% coherentes de la identidad elegida por el propietario:
 * - lumina-day (Día Luminoso): marfil perlado, jade eléctrico, azul iris y oro miel.
 * - lumina-night (Noche Luminosa): espejo nocturno exacto en obsidiana zafiro profunda
 *   con los mismos acentos jade eléctrico, azul iris luminoso y oro miel cálido.
 */
export type VisualThemeId = 'lumina-day' | 'lumina-night';

const THEME_KEY = 'isreal_parfum_mode_day_night_v3';

interface ThemeStudioContextValue {
  theme: VisualThemeId;
  isDark: boolean;
  setTheme: (next: VisualThemeId) => void;
  toggleTheme: () => void;
}

const ThemeStudioContext = createContext<ThemeStudioContextValue | null>(null);

export function ThemeStudioProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<VisualThemeId>('lumina-day');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramTema = params.get('tema');
    const saved = window.localStorage.getItem(THEME_KEY);

    let resolved: VisualThemeId = 'lumina-day';
    if (paramTema === 'noche' || paramTema === 'lumina-night' || paramTema === 'dark') {
      resolved = 'lumina-night';
    } else if (paramTema === 'dia' || paramTema === 'lumina-day' || paramTema === 'light') {
      resolved = 'lumina-day';
    } else if (saved === 'lumina-night') {
      resolved = 'lumina-night';
    }

    document.documentElement.dataset.theme = resolved;
    queueMicrotask(() => {
      setThemeState(resolved);
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTheme = useCallback((next: VisualThemeId) => {
    setThemeState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_KEY, next);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: VisualThemeId =
        prev === 'lumina-day' ? 'lumina-night' : 'lumina-day';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_KEY, next);
      }
      return next;
    });
  }, []);

  const value = useMemo<ThemeStudioContextValue>(
    () => ({
      theme,
      isDark: theme === 'lumina-night',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeStudioContext.Provider value={value}>
      {children}
    </ThemeStudioContext.Provider>
  );
}

export function useThemeStudio(): ThemeStudioContextValue {
  const ctx = useContext(ThemeStudioContext);
  if (!ctx) {
    throw new Error('useThemeStudio debe usarse dentro de ThemeStudioProvider');
  }
  return ctx;
}
