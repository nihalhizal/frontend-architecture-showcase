import { describe, expect, it } from 'vitest';
import {
  checkArchitecture,
  extractImports,
  type ImportRecord,
  resolveRelative,
  type Workspace,
} from './rules.ts';

const workspace = (
  name: string,
  dir: string,
  layer: Workspace['layer'],
  dependencies: string[] = [],
  devDependencies: string[] = [],
): Workspace => ({ name, dir, layer, dependencies, devDependencies });

const WORKSPACES: Workspace[] = [
  workspace('@procura/contracts', 'packages/contracts', 'contracts'),
  workspace('@procura/ui', 'packages/ui', 'ui'),
  workspace('@procura/platform', 'packages/platform', 'platform', ['@procura/contracts']),
  workspace('@procura/mock-api', 'packages/mock-api', 'mock-api', ['@procura/contracts']),
  workspace(
    '@procura/module-catalog',
    'modules/catalog',
    'module',
    ['@procura/contracts', '@procura/platform', '@procura/ui'],
    ['@procura/mock-api'],
  ),
  workspace('@procura/module-requests', 'modules/requests', 'module', ['@procura/contracts']),
  workspace('@procura/shell', 'apps/shell', 'app', [
    '@procura/contracts',
    '@procura/mock-api',
    '@procura/module-catalog',
  ]),
];

const record = (file: string, specifier: string, kind: ImportRecord['kind'] = 'static') => ({
  file,
  specifier,
  kind,
  line: 1,
});

const messages = (imports: ImportRecord[], workspaces = WORKSPACES) =>
  checkArchitecture(workspaces, imports).map((violation) => violation.message);

describe('architecture rules', () => {
  it('accepts the intended shape', () => {
    expect(
      messages([
        record('modules/catalog/src/CatalogPage.tsx', '@procura/ui'),
        record('modules/catalog/src/CatalogPage.tsx', './StockBadge.tsx'),
        record('modules/catalog/src/catalog.test.tsx', '@procura/mock-api/node'),
        record('apps/shell/src/main.tsx', '@procura/mock-api/browser', 'dynamic'),
        record('apps/shell/src/test/setup.ts', '@procura/mock-api/node'),
        record('apps/shell/vitest.config.ts', '../../vitest.shared.ts'),
        record('packages/ui/src/Button.tsx', 'react'),
      ]),
    ).toEqual([]);
  });

  it('stops feature modules from importing each other', () => {
    const catalogWithRequests = WORKSPACES.map((candidate) =>
      candidate.name === '@procura/module-catalog'
        ? { ...candidate, dependencies: [...candidate.dependencies, '@procura/module-requests'] }
        : candidate,
    );
    expect(
      messages(
        [record('modules/catalog/src/x.tsx', '@procura/module-requests')],
        catalogWithRequests,
      ),
    ).toEqual([
      '@procura/module-catalog (module) must not depend on @procura/module-requests (module).',
      'Feature modules must not import each other (@procura/module-catalog → @procura/module-requests). Use an event from @procura/contracts or link by URL.',
    ]);
  });

  it('stops relative imports from reaching into another workspace', () => {
    expect(messages([record('modules/catalog/src/x.tsx', '../../requests/src/api.ts')])).toEqual([
      '"../../requests/src/api.ts" reaches outside modules/catalog. Import the package by name instead.',
    ]);
    // Only tool configs may reach the shared root config.
    expect(
      messages([record('modules/catalog/src/x.ts', '../../../vitest.shared.ts')]),
    ).toHaveLength(1);
  });

  it('keeps the demo backend out of production code and the main bundle', () => {
    expect(messages([record('modules/catalog/src/api.ts', '@procura/mock-api')])).toEqual([
      '@procura/module-catalog imports @procura/mock-api without declaring it in package.json.',
    ]);
    expect(messages([record('apps/shell/src/main.tsx', '@procura/mock-api/browser')])).toEqual([
      '@procura/mock-api may only be loaded with a dynamic import() here, so it stays out of the main bundle.',
    ]);
  });

  it('keeps lower layers independent of higher ones', () => {
    const platformWithUi = WORKSPACES.map((candidate) =>
      candidate.name === '@procura/platform'
        ? { ...candidate, dependencies: [...candidate.dependencies, '@procura/ui'] }
        : candidate,
    );
    expect(messages([record('packages/platform/src/x.ts', '@procura/ui')], platformWithUi)).toEqual(
      [
        '@procura/platform (platform) must not depend on @procura/ui (ui).',
        'platform code must not import ui code (@procura/ui).',
      ],
    );
  });

  it('requires internal imports to be declared', () => {
    expect(messages([record('modules/requests/src/x.tsx', '@procura/platform')])).toEqual([
      '@procura/module-requests imports @procura/platform without declaring it in package.json.',
    ]);
  });
});

describe('extractImports', () => {
  it('finds static, multi-line, re-export, side-effect, dynamic and mocked imports', () => {
    const source = [
      "import { a } from './a.ts';",
      'import {',
      '  b,',
      '  type C,',
      "} from '@procura/ui';",
      "export { d } from './d.ts';",
      "import './styles.css';",
      "const lazy = () => import('./entry.tsx');",
      "vi.mock('@procura/platform');",
    ].join('\n');
    expect(
      extractImports('x.ts', source).map(({ specifier, kind, line }) => [specifier, kind, line]),
    ).toEqual([
      ['./a.ts', 'static', 1],
      ['@procura/ui', 'static', 2],
      ['./d.ts', 'static', 6],
      ['./styles.css', 'static', 7],
      ['./entry.tsx', 'dynamic', 8],
      ['@procura/platform', 'static', 9],
    ]);
  });

  it('ignores strings and comments that only look like imports', () => {
    const source = [
      "export const API = { reset: '/api/demo/reset' };",
      "// import x from '@procura/module-requests';",
      "/* const y = import('@procura/module-admin'); */",
      "const url = 'https://example.test/x';",
    ].join('\n');
    expect(extractImports('x.ts', source)).toEqual([]);
  });
});

describe('resolveRelative', () => {
  it('normalises paths and refuses to climb above the root', () => {
    expect(resolveRelative('modules/catalog/src/a.ts', '../../requests/x.ts')).toBe(
      'modules/requests/x.ts',
    );
    expect(resolveRelative('a.ts', '../x.ts')).toBeUndefined();
  });
});
