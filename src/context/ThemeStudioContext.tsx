'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type VisualThemeId =
  | 'electric-noir'
  | 'nocturne-prism'
  | 'lumina-botanica'
  | 'amber-sol';

export type InicioLayoutId = 'editorial' | 'bento' | 'galeria';

export type MotionLevel = 'fluido' | 'sutil';

export interface VisualThemeMeta {
  id: VisualThemeId;
  nombre: string;
  subtitulo: string;
  esClaro: boolean;
  swatches: [string, string, string];
}

export const VISUAL_THEMES: VisualThemeMeta[] = [
  {
    id: 'electric-noir',
    nombre: 'Esmeralda Eléctrica',
    subtitulo: 'Zafiro profundo, aurora cian-esmeralda y oro líquido',
    esClaro: false,
    swatches: ['#00E5A0', '#00D4FF', '#F2CA7B'],
  },
  {
    id: 'nocturne-prism',
    nombre: 'Prisma Nocturno',
    subtitulo: 'Índigo vibrante, iris violeta, orquídea y turquesa eléctrico',
    esClaro: false,
    swatches: ['#A855F7', '#FF4FD8', '#18F2D5'],
  },
  {
    id: 'lumina-botanica',
    nombre: 'Día Luminoso',
    subtitulo: 'Marfil perlado claro, jade eléctrico, azul iris y oro vivo',
    esClaro: true,
    swatches: ['#F7F5EE', '#00C48C', '#4F6DFF'],
  },
  {
    id: 'amber-sol',
    nombre: 'Sol de Bergamota',
    subtitulo: 'Terciopelo ciruela, ámbar eléctrico, coral y menta',
    esClaro: false,
    swatches: ['#FF9F2E', '#FF4D8D', '#1DE9B6'],
  },
];

export const INICIO_LAYOUTS: Array<{
  id: InicioLayoutId;
  nombre: string;
  descripcion: string;
}> = [
  {
    id: 'editorial',
    nombre: 'Editorial Vivo',
    descripcion: 'Escena protagonista 7+5 con pliego luminoso y pulso cronológico',
  },
  {
    id: 'bento',
    nombre: 'Bento Vitrina',
    descripcion: 'Panel asimétrico con ensayo activo, métricas vivas y accesos rápidos',
  },
  {
    id: 'galeria',
    nombre: 'Galería de Auras',
    descripcion: 'Tarjetas sensoriales con degradados botánicos por perfil olfativo',
  },
];

const THEME_KEY = 'isreal_parfum_visual_theme_v2';
const LAYOUT_KEY = 'isreal_parfum_inicio_layout_v2';
const MOTION_KEY = 'isreal_parfum_motion_level_v2';

interface ThemeStudioContextValue {
  theme: VisualThemeId;
  themeMeta: VisualThemeMeta;
  layout: InicioLayoutId;
  motion: MotionLevel;
  studioOpen: boolean;
  setTheme: (next: VisualThemeId) => void;
  setLayout: (next: InicioLayoutId) => void;
  setMotion: (next: MotionLevel) => void;
  setStudioOpen: (open: boolean) => void;
  toggleStudio: () => void;
}

const ThemeStudioContext = createContext<ThemeStudioContextValue | null>(null);

export function ThemeStudioProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<VisualThemeId>('lumina-botanica');
  const [layout, setLayoutState] = useState<InicioLayoutId>('bento');
  const [motion, setMotionState] = useState<MotionLevel>('fluido');
  const [studioOpen, setStudioOpen] = useState(false);

  // Sincronizar preferencias guardadas al montar en cliente
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedTheme = window.localStorage.getItem(THEME_KEY) as VisualThemeId | null;
    const savedLayout = window.localStorage.getItem(LAYOUT_KEY) as InicioLayoutId | null;
    const savedMotion = window.localStorage.getItem(MOTION_KEY) as MotionLevel | null;
    const params = new URLSearchParams(window.location.search);
    const paramTheme = params.get('tema') as VisualThemeId | null;
    const paramLayout = params.get('formato') as InicioLayoutId | null;

    const validThemes = new Set<string>(VISUAL_THEMES.map((t) => t.id));
    const validLayouts = new Set<string>(INICIO_LAYOUTS.map((l) => l.id));

    const resolvedTheme =
      paramTheme && validThemes.has(paramTheme)
        ? paramTheme
        : savedTheme && validThemes.has(savedTheme)
          ? savedTheme
          : 'lumina-botanica';

    const resolvedLayout =
      paramLayout && validLayouts.has(paramLayout)
        ? paramLayout
        : savedLayout && validLayouts.has(savedLayout)
          ? savedLayout
          : 'bento';

    const resolvedMotion: MotionLevel =
      savedMotion === 'sutil' ? 'sutil' : 'fluido';

    // Aplicar inmediatamente a documentElement sin esperar otro ciclo
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.motion = resolvedMotion;

    // Usar microtarea para evitar advertencia de render sincrónico en efecto
    queueMicrotask(() => {
      setThemeState(resolvedTheme);
      setLayoutState(resolvedLayout);
      setMotionState(resolvedMotion);
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = motion;
  }, [theme, motion]);

  const setTheme = useCallback((next: VisualThemeId) => {
    setThemeState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_KEY, next);
    }
  }, []);

  const setLayout = useCallback((next: InicioLayoutId) => {
    setLayoutState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LAYOUT_KEY, next);
    }
  }, []);

  const setMotion = useCallback((next: MotionLevel) => {
    setMotionState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MOTION_KEY, next);
    }
  }, []);

  const toggleStudio = useCallback(() => {
    setStudioOpen((prev) => !prev);
  }, []);

  const themeMeta = useMemo(
    () => VISUAL_THEMES.find((t) => t.id === theme) ?? VISUAL_THEMES[0]!,
    [theme]
  );

  const value = useMemo<ThemeStudioContextValue>(
    () => ({
      theme,
      themeMeta,
      layout,
      motion,
      studioOpen,
      setTheme,
      setLayout,
      setMotion,
      setStudioOpen,
      toggleStudio,
    }),
    [
      theme,
      themeMeta,
      layout,
      motion,
      studioOpen,
      setTheme,
      setLayout,
      setMotion,
      toggleStudio,
    ]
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
