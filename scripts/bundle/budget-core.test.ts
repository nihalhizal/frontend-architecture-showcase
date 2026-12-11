import { describe, expect, it } from 'vitest';
import { evaluateBudget, formatReport, groupChunks, type Manifest, passes } from './budget-core.ts';

const MANIFEST: Manifest = {
  'index.html': {
    file: 'assets/index.js',
    isEntry: true,
    imports: ['_react.js', '_manifest.js'],
    css: ['assets/index.css'],
  },
  '_react.js': { file: 'assets/react.js' },
  '_manifest.js': { file: 'assets/manifest.js' },
  '_dialog.js': { file: 'assets/dialog.js', imports: ['_react.js'], css: ['assets/dialog.css'] },
  '../../modules/catalog/src/entry.tsx': {
    file: 'assets/catalog.js',
    isDynamicEntry: true,
    imports: ['_react.js', '_dialog.js'],
  },
  '../../modules/requests/src/entry.tsx': {
    file: 'assets/requests.js',
    isDynamicEntry: true,
    imports: ['_dialog.js'],
  },
  '../../modules/requests/src/api.ts': { file: 'assets/requests-api.js', isDynamicEntry: true },
  '../../packages/mock-api/src/browser.ts': { file: 'assets/mock.js', isDynamicEntry: true },
};

const size = (file: string) => ({ raw: file.length * 100, gzip: file.length * 10 });

describe('groupChunks', () => {
  it('charges each lazy group with what it adds to the first load', () => {
    expect(groupChunks(MANIFEST)).toEqual([
      {
        name: 'initial',
        description: 'Shell, first load',
        files: ['assets/index.css', 'assets/index.js', 'assets/manifest.js', 'assets/react.js'],
      },
      {
        name: 'demo-backend',
        description: expect.any(String) as string,
        files: ['assets/mock.js'],
      },
      {
        name: 'module:catalog',
        description: 'catalog module, first visit',
        // Shared with requests: counted for both.
        files: ['assets/catalog.js', 'assets/dialog.css', 'assets/dialog.js'],
      },
      {
        name: 'module:requests',
        description: 'requests module, first visit',
        files: [
          'assets/dialog.css',
          'assets/dialog.js',
          'assets/requests-api.js',
          'assets/requests.js',
        ],
      },
    ]);
  });

  it('fails loudly on a broken manifest', () => {
    expect(() =>
      groupChunks({ 'index.html': { file: 'a.js', isEntry: true, imports: ['_x.js'] } }),
    ).toThrow('The build manifest has no entry "_x.js".');
  });
});

describe('evaluateBudget', () => {
  const budgets = { initial: 1, 'module:catalog': 1, 'module:requests': 1, 'demo-backend': 1 };

  it('passes within budget and reports usage', () => {
    const report = evaluateBudget(groupChunks(MANIFEST), size, budgets);
    expect(passes(report)).toBe(true);
    expect(report.rows.find((row) => row.name === 'initial')).toMatchObject({
      files: 4,
      gzip: (16 + 15 + 18 + 15) * 10,
      budget: 1000,
      withinBudget: true,
    });
    expect(formatReport(report)).toContain(
      '| `initial` | Shell, first load | 4 | 6.40 kB | 0.64 kB | 1.00 kB | 64% | ok |',
    );
  });

  it('fails when a group grows past its budget', () => {
    const report = evaluateBudget(groupChunks(MANIFEST), size, {
      ...budgets,
      'module:catalog': 0.3,
    });
    expect(passes(report)).toBe(false);
    expect(formatReport(report)).toContain('**over**');
  });

  it('requires a budget for every new lazy group and flags stale ones', () => {
    const { 'module:requests': _removed, ...withoutRequests } = budgets;
    const report = evaluateBudget(groupChunks(MANIFEST), size, {
      ...withoutRequests,
      'module:old': 5,
    });
    expect(passes(report)).toBe(false);
    expect(report.problems).toEqual([
      '"module:requests" has no budget. Add one to scripts/bundle/budgets.json.',
      'budgets.json lists "module:old", which the build does not produce.',
    ]);
  });
});
