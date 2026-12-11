/** Non-colour design tokens. Emitted as CSS custom properties by the generator. */

export const FONT_FAMILY = {
  sans: "'Public Sans Variable', 'Public Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
  mono: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
} as const;

/** Fixed rem scale (ratio ~1.15): product UI does not use fluid type. */
export const FONT_SIZE = {
  xs: '0.75rem',
  sm: '0.8125rem',
  md: '0.875rem',
  lg: '1rem',
  xl: '1.25rem',
  '2xl': '1.75rem',
} as const;

export const LINE_HEIGHT = {
  tight: '1.2',
  snug: '1.35',
  normal: '1.5',
} as const;

export const FONT_WEIGHT = {
  regular: '400',
  medium: '550',
  semibold: '650',
  bold: '800',
} as const;

/** 4px grid. */
export const SPACE = {
  '0': '0',
  '1': '0.25rem',
  '2': '0.5rem',
  '3': '0.75rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '8': '2rem',
  '10': '2.5rem',
  '12': '3rem',
} as const;

/** Catalog print has square corners; controls get a barely-there 2px. */
export const RADIUS = {
  none: '0',
  sm: '2px',
} as const;

export const CONTROL_HEIGHT = {
  sm: '2rem',
  md: '2.5rem',
} as const;

export const MOTION = {
  fast: '120ms',
  normal: '180ms',
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const;

export const SHADOW = {
  overlay: '0 12px 32px rgb(20 23 26 / 0.22), 0 2px 6px rgb(20 23 26 / 0.12)',
} as const;

export const Z_INDEX = {
  header: '20',
  overlay: '40',
  toast: '50',
} as const;
