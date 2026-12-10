/**
 * MorphUI RSC-safe theme entry — `morphui-react/themes`
 *
 * Exports ONLY the pure theme data (5 built-in presets, the grouped
 * `themes` registry, and pure theme helper functions + types) with no
 * React hooks, no `forwardRef`/`memo`, and no browser-global access.
 *
 * This subpath is built WITHOUT a `"use client"` directive, so it can be
 * imported into React Server Components (e.g. to define a theme in a
 * server component). The component entry (`morphui-react`) is a client
 * boundary — import components from there, theme data from here.
 *
 * RSC audit (see agent-ctx/12-RSC-AUDIT.md): every component uses
 * `forwardRef`/`memo` and is therefore a client component; the 5 presets
 * below are the only RSC-safe exports in the package.
 */
export {
  lightTheme,
  darkTheme,
  warmTheme,
  coolTheme,
  purpleTheme,
  themes,
  getTheme,
  getAvailableThemes,
  isValidThemeName,
  mergeThemes,
  createThemeVariant,
  getThemeInfo,
  type ThemeName,
  type Theme,
} from './components/theme/themes';
