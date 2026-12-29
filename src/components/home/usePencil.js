import { useEffect, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';

let engine;
const loadEngine = () => {
  engine = engine || import('@/lib/pencil').catch((err) => {
    engine = undefined;
    throw err;
  });
  return engine;
};

// On the home page, start fetching straight away instead of after the first
// render, so the pencil can begin as soon as the page appears.
if (window.location.pathname === '/') loadEngine().catch(() => {});

/** The handwriting engine once it has loaded, or null. `failed` if it can't. */
export function usePencilEngine() {
  const [state, setState] = useState({ pencil: null, failed: false });
  useEffect(() => {
    let live = true;
    loadEngine().then(
      (pencil) => live && setState({ pencil, failed: false }),
      () => live && setState({ pencil: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** True below `px` wide. The header and feature list have a phone layout. */
export function useNarrow(px = 761) {
  const query = `(max-width: ${px - 1}px)`;
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return narrow;
}

const SCALE = { standard: 1, large: 1.15, extraLarge: 1.3 };

/** What the drawings need to know about the visitor's display settings. */
export function useDrawingSettings() {
  const { theme, textScale, reducedMotion } = useTheme();
  return {
    theme,
    reducedMotion,
    scale: SCALE[textScale] || 1,
    chalk: theme === 'dark' || theme === 'highContrast',
    // Handwriting is harder to read, so these two themes get typed headings.
    typed: theme === 'dyslexia' || theme === 'highContrast',
  };
}
