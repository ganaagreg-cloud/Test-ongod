import { applyTheme, type Surface, type ThemeMode } from '@ongod/tokens';
import { readTheme } from './preference';

// ADR-0102. Import this file FIRST in app/_layout.tsx: it sets the day or night colours on the
// shared theme objects before any other module builds its styles from them.
export const themeMode: ThemeMode = readTheme();
applyTheme(themeMode);

/**
 * The browsing screens (Сан, series, playlists): the white `cream` surface by day, the dark forest
 * by night like every other tab (Ganaa, 2026-12-17: a white Сан at night looked broken).
 */
export const browsingSurface: Surface = themeMode === 'day' ? 'cream' : 'dark';

/** Status bar text for the current mode: dark on the white day pages, light on the night ones. */
export const modeStatusBar: 'dark' | 'light' = themeMode === 'day' ? 'dark' : 'light';
