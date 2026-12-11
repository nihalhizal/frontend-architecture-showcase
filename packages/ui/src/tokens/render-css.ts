import { COLOR_ROLES, type Palette, PALETTES } from './palette.ts';
import {
  CONTROL_HEIGHT,
  FONT_FAMILY,
  FONT_SIZE,
  FONT_WEIGHT,
  LINE_HEIGHT,
  MOTION,
  RADIUS,
  SHADOW,
  SPACE,
  Z_INDEX,
} from './scales.ts';

const HEADER = `/* GENERATED FILE — do not edit by hand.
 * Source: packages/ui/src/tokens/{palette,scales}.ts
 * Regenerate: npm run tokens -w @procura/ui
 */`;

function declarations(prefix: string, values: Readonly<Record<string, string>>, indent = '  ') {
  return Object.entries(values)
    .map(([key, value]) => `${indent}--${prefix}-${key}: ${value};`)
    .join('\n');
}

function colorBlock(palette: Palette, indent: string): string {
  return COLOR_ROLES.map((role) => `${indent}--color-${role}: ${palette[role]};`).join('\n');
}

/** Renders every token as CSS custom properties, with light/dark theme switching. */
export function renderTokensCss(): string {
  return `${HEADER}

:root {
${declarations('font', FONT_FAMILY)}
${declarations('text', FONT_SIZE)}
${declarations('leading', LINE_HEIGHT)}
${declarations('weight', FONT_WEIGHT)}
${declarations('space', SPACE)}
${declarations('radius', RADIUS)}
${declarations('control', CONTROL_HEIGHT)}
${declarations('motion', MOTION)}
${declarations('shadow', SHADOW)}
${declarations('z', Z_INDEX)}
}

/* Light is the default; the OS preference applies unless a theme is set explicitly. */
:root,
[data-theme='light'] {
  color-scheme: light;
${colorBlock(PALETTES.light, '  ')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    color-scheme: dark;
${colorBlock(PALETTES.dark, '    ')}
  }
}

[data-theme='dark'] {
  color-scheme: dark;
${colorBlock(PALETTES.dark, '  ')}
}
`;
}
