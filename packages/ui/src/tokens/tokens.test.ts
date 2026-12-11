import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from './contrast.ts';
import { COLOR_ROLES, CONTRAST_PAIRS, PALETTES, type ThemeName } from './palette.ts';
import { renderTokensCss } from './render-css.ts';

const THEMES: ThemeName[] = ['light', 'dark'];

describe('contrast helper', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    // #767676 on white is the classic 4.54:1 threshold colour.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });

  it('rejects colours it cannot measure', () => {
    expect(() => parseHex('rgb(0 0 0)')).toThrow();
  });
});

describe.each(THEMES)('%s palette', (theme) => {
  const palette = PALETTES[theme];

  it('defines every colour role', () => {
    for (const role of COLOR_ROLES) expect(palette[role]).toBeTruthy();
  });

  it.each(CONTRAST_PAIRS.map((pair) => [`${pair.fg} on ${pair.bg}`, pair] as const))(
    'meets WCAG 2.2 AA: %s',
    (_name, pair) => {
      const ratio = contrastRatio(palette[pair.fg], palette[pair.bg]);
      expect(ratio, `${pair.fg} on ${pair.bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
        pair.min,
      );
    },
  );
});

describe('generated tokens.css', () => {
  it('is in sync with the TypeScript token source (run `npm run tokens -w @procura/ui`)', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const onDisk = readFileSync(join(here, 'tokens.css'), 'utf8');
    expect(onDisk).toBe(renderTokensCss());
  });

  it('emits light, dark and OS-preference theme blocks', () => {
    const css = renderTokensCss();
    expect(css).toContain("[data-theme='dark']");
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(`--color-shell: ${PALETTES.light.shell};`);
    expect(css).toContain(`--color-shell: ${PALETTES.dark.shell};`);
  });
});
