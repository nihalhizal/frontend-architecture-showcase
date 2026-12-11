/**
 * Colour source of truth for both themes. `tokens.css` is generated from this
 * file (`npm run tokens -w @procura/ui`) and a test checks WCAG contrast for
 * every text/background pair listed in CONTRAST_PAIRS.
 *
 * World: an industrial supply price book. Warm catalog stock, near-black ink,
 * a catalog-green cover/shell, and one index-tab colour per module.
 */
export const COLOR_ROLES = [
  // Grounds
  'bg',
  'surface',
  'surface-sunken',
  'band',
  // Text
  'ink',
  'ink-muted',
  'ink-subtle',
  // Lines
  'rule',
  'rule-strong',
  'border-control',
  // Shell (top bar)
  'shell',
  'shell-hover',
  'on-shell',
  'on-shell-muted',
  // Primary action
  'accent',
  'accent-hover',
  'on-accent',
  // Module index tabs
  'tab-catalog',
  'on-tab-catalog',
  'tab-requests',
  'on-tab-requests',
  'tab-admin',
  'on-tab-admin',
  // States
  'success',
  'success-bg',
  'warning',
  'warning-bg',
  'danger',
  'danger-bg',
  'danger-hover',
  'on-danger',
  'info',
  'info-bg',
  // Browser surfaces
  'focus',
  'selection',
  'on-selection',
  'scrim',
] as const;

export type ColorRole = (typeof COLOR_ROLES)[number];
export type Palette = Readonly<Record<ColorRole, string>>;
export type ThemeName = 'light' | 'dark';

export const PALETTES: Readonly<Record<ThemeName, Palette>> = {
  light: {
    bg: '#F7F5EF',
    surface: '#FFFFFF',
    'surface-sunken': '#F0EDE4',
    band: '#E7E2D3',
    ink: '#14171A',
    'ink-muted': '#4A5257',
    'ink-subtle': '#5F676C',
    rule: '#D6D1C2',
    'rule-strong': '#14171A',
    'border-control': '#767C80',
    shell: '#1F5C46',
    'shell-hover': '#184A38',
    'on-shell': '#F7F5EF',
    'on-shell-muted': '#CFE2D7',
    accent: '#1F5C46',
    'accent-hover': '#174836',
    'on-accent': '#FFFFFF',
    'tab-catalog': '#1F5C46',
    'on-tab-catalog': '#FFFFFF',
    'tab-requests': '#C9A227',
    'on-tab-requests': '#14171A',
    'tab-admin': '#4F5D67',
    'on-tab-admin': '#FFFFFF',
    success: '#28603A',
    'success-bg': '#E2EEDF',
    warning: '#6E5200',
    'warning-bg': '#F6EBC2',
    danger: '#9A3412',
    'danger-bg': '#F7E3DA',
    'danger-hover': '#7F2A0E',
    'on-danger': '#FFFFFF',
    info: '#2B5675',
    'info-bg': '#E0EAF1',
    focus: '#14171A',
    selection: '#EBD98F',
    'on-selection': '#14171A',
    scrim: 'rgb(20 23 26 / 0.45)',
  },
  dark: {
    bg: '#121513',
    surface: '#1A1E1B',
    'surface-sunken': '#161A17',
    band: '#252B26',
    ink: '#ECE9E0',
    'ink-muted': '#B6BBB4',
    'ink-subtle': '#9CA29B',
    rule: '#333A35',
    'rule-strong': '#ECE9E0',
    'border-control': '#7A827B',
    shell: '#163F31',
    'shell-hover': '#1C4D3C',
    'on-shell': '#ECE9E0',
    'on-shell-muted': '#B9D2C4',
    accent: '#6DBA94',
    'accent-hover': '#86C9A7',
    'on-accent': '#0E1210',
    'tab-catalog': '#6DBA94',
    'on-tab-catalog': '#0E1210',
    'tab-requests': '#D9B440',
    'on-tab-requests': '#0E1210',
    'tab-admin': '#A3B1BB',
    'on-tab-admin': '#0E1210',
    success: '#86C998',
    'success-bg': '#1C2D21',
    warning: '#E4C45E',
    'warning-bg': '#2E2814',
    danger: '#F2937A',
    'danger-bg': '#3A1F17',
    'danger-hover': '#F5AA96',
    'on-danger': '#0E1210',
    info: '#93BCDB',
    'info-bg': '#17242E',
    focus: '#ECE9E0',
    selection: '#5C4C14',
    'on-selection': '#ECE9E0',
    scrim: 'rgb(0 0 0 / 0.6)',
  },
};

export interface ContrastPair {
  readonly fg: ColorRole;
  readonly bg: ColorRole;
  /** 4.5 for body text, 3 for large text and non-text UI (WCAG 2.2 1.4.3 / 1.4.11). */
  readonly min: 4.5 | 3;
}

const textOn = (bg: ColorRole, ...fgs: ColorRole[]): ContrastPair[] =>
  fgs.map((fg) => ({ fg, bg, min: 4.5 }));

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...textOn('bg', 'ink', 'ink-muted', 'ink-subtle', 'success', 'warning', 'danger', 'info'),
  ...textOn('surface', 'ink', 'ink-muted', 'ink-subtle', 'success', 'warning', 'danger', 'info'),
  ...textOn('surface-sunken', 'ink', 'ink-muted', 'ink-subtle'),
  ...textOn('band', 'ink', 'ink-muted'),
  ...textOn('shell', 'on-shell', 'on-shell-muted'),
  ...textOn('shell-hover', 'on-shell'),
  ...textOn('accent', 'on-accent'),
  ...textOn('accent-hover', 'on-accent'),
  ...textOn('danger', 'on-danger'),
  ...textOn('danger-hover', 'on-danger'),
  ...textOn('tab-catalog', 'on-tab-catalog'),
  ...textOn('tab-requests', 'on-tab-requests'),
  ...textOn('tab-admin', 'on-tab-admin'),
  ...textOn('success-bg', 'success'),
  ...textOn('warning-bg', 'warning'),
  ...textOn('danger-bg', 'danger'),
  ...textOn('info-bg', 'info'),
  ...textOn('selection', 'on-selection'),
  // Non-text: control boundaries and focus indicators need 3:1 against their surroundings.
  { fg: 'border-control', bg: 'surface', min: 3 },
  { fg: 'border-control', bg: 'bg', min: 3 },
  { fg: 'focus', bg: 'bg', min: 3 },
  { fg: 'focus', bg: 'surface', min: 3 },
  { fg: 'accent', bg: 'bg', min: 3 },
  { fg: 'tab-catalog', bg: 'bg', min: 3 },
  { fg: 'tab-admin', bg: 'bg', min: 3 },
];
