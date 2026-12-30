import { useEffect } from 'react';

export function useListPosition(url: string, ready: boolean) {
  const key = 'ir_position_' + url;
  useEffect(() => {
    if (!ready) return;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved === null) return;
      const frame = requestAnimationFrame(() => {
        window.scrollTo(0, Number(saved) || 0);
        sessionStorage.removeItem(key);
      });
      return () => cancelAnimationFrame(frame);
    } catch { /* La navegación sigue disponible sin almacenamiento. */ }
  }, [key, ready]);

  return () => {
    try { sessionStorage.setItem(key, String(window.scrollY)); } catch { /* opcional */ }
  };
}
