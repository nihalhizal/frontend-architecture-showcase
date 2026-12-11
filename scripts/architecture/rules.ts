/**
 * The dependency rules of the Procura workspaces, as data, plus a pure
 * checker. `check.ts` feeds it the real repository; tests feed it fixtures.
 */

export type Layer = 'contracts' | 'ui' | 'platform' | 'mock-api' | 'module' | 'app';

export interface LayerRule {
  /** Layers whose packages this layer may import at runtime. */
  readonly allow: readonly Layer[];
  /** Layers this layer may import from test files only. */
  readonly testOnly?: readonly Layer[];
  /** Layers this layer may import only with a dynamic `import()` outside tests. */
  readonly lazyOnly?: readonly Layer[];
}

export const LAYER_RULES: Readonly<Record<Layer, LayerRule>> = {
  // The shared vocabulary: depends on nothing of ours.
  contracts: { allow: [] },
  // Presentation only: knows nothing about the domain or the runtime.
  ui: { allow: [] },
  platform: { allow: ['contracts'] },
  'mock-api': { allow: ['contracts'] },
  // Feature modules never import each other; they meet through contracts and events.
  module: { allow: ['contracts', 'platform', 'ui'], testOnly: ['mock-api'] },
  // The shell composes everything. The demo backend stays out of the main bundle.
  app: {
    allow: ['contracts', 'platform', 'ui', 'module'],
    testOnly: ['mock-api'],
    lazyOnly: ['mock-api'],
  },
};

export interface Workspace {
  /** Package name, e.g. @procura/ui. */
  readonly name: string;
  /** Repository-relative directory, e.g. packages/ui. */
  readonly dir: string;
  readonly layer: Layer;
  readonly dependencies: readonly string[];
  readonly devDependencies: readonly string[];
}

export interface ImportRecord {
  /** Repository-relative path of the importing file. */
  readonly file: string;
  readonly specifier: string;
  readonly kind: 'static' | 'dynamic';
  readonly line: number;
}

export interface Violation {
  readonly where: string;
  readonly message: string;
}

const INTERNAL_SCOPE = '@procura/';

export function layerOf(dir: string, name: string): Layer {
  if (dir.startsWith('apps/')) return 'app';
  if (dir.startsWith('modules/')) return 'module';
  const layer = name.slice(INTERNAL_SCOPE.length);
  if (layer === 'contracts' || layer === 'ui' || layer === 'platform' || layer === 'mock-api') {
    return layer;
  }
  throw new Error(`No architecture layer is defined for ${name} (${dir}).`);
}

/** Test code: test files and the test support folders next to them. */
export function isTestFile(file: string): boolean {
  return /\.test\.tsx?$/.test(file) || file.includes('/src/test/');
}

/** "@procura/ui/testing" → "@procura/ui"; anything outside our scope → undefined. */
export function internalPackageOf(specifier: string): string | undefined {
  if (!specifier.startsWith(INTERNAL_SCOPE)) return undefined;
  const [scope, name] = specifier.split('/');
  return `${scope ?? ''}/${name ?? ''}`;
}

/** Normalises a/b/../c → a/c. Returns undefined when it climbs above the root. */
export function resolveRelative(fromFile: string, specifier: string): string | undefined {
  const parts = fromFile.split('/').slice(0, -1);
  for (const segment of specifier.split('/')) {
    if (segment === '.' || segment === '') continue;
    if (segment === '..') {
      if (parts.length === 0) return undefined;
      parts.pop();
    } else {
      parts.push(segment);
    }
  }
  return parts.join('/');
}

function checkManifest(workspace: Workspace, byName: ReadonlyMap<string, Workspace>): Violation[] {
  const rule = LAYER_RULES[workspace.layer];
  const where = `${workspace.dir}/package.json`;
  const violations: Violation[] = [];

  for (const dependency of workspace.dependencies) {
    const target = byName.get(dependency);
    if (!target) continue;
    if (!rule.allow.includes(target.layer) && !rule.lazyOnly?.includes(target.layer)) {
      violations.push({
        where,
        message: `${workspace.name} (${workspace.layer}) must not depend on ${dependency} (${target.layer}).`,
      });
    }
  }
  for (const dependency of workspace.devDependencies) {
    const target = byName.get(dependency);
    if (!target) continue;
    if (!rule.allow.includes(target.layer) && !rule.testOnly?.includes(target.layer)) {
      violations.push({
        where,
        message: `${workspace.name} (${workspace.layer}) must not depend on ${dependency} (${target.layer}), not even in tests.`,
      });
    }
  }
  return violations;
}

function checkImport(
  record: ImportRecord,
  workspace: Workspace,
  byName: ReadonlyMap<string, Workspace>,
): Violation | undefined {
  const where = `${record.file}:${String(record.line)}`;
  const test = isTestFile(record.file);

  if (record.specifier.startsWith('.')) {
    const resolved = resolveRelative(record.file, record.specifier);
    // Tool configs may share a root-level config file (vitest.shared.ts), nothing deeper.
    if (resolved === undefined) {
      return { where, message: `"${record.specifier}" climbs above the repository root.` };
    }
    // Tool configs may share a root-level config file (vitest.shared.ts), nothing deeper.
    if (record.file.endsWith('.config.ts') && !resolved.includes('/')) return undefined;
    if (!resolved.startsWith(`${workspace.dir}/`)) {
      return {
        where,
        message: `"${record.specifier}" reaches outside ${workspace.dir}. Import the package by name instead.`,
      };
    }
    return undefined;
  }

  const packageName = internalPackageOf(record.specifier);
  if (!packageName || packageName === workspace.name) return undefined;
  const target = byName.get(packageName);
  if (!target) return { where, message: `"${record.specifier}" is not a workspace package.` };

  const declared =
    workspace.dependencies.includes(packageName) ||
    (test && workspace.devDependencies.includes(packageName));
  if (!declared) {
    return {
      where,
      message: `${workspace.name} imports ${packageName} without declaring it in package.json.`,
    };
  }

  const rule = LAYER_RULES[workspace.layer];
  if (rule.allow.includes(target.layer)) return undefined;
  if (test && rule.testOnly?.includes(target.layer)) return undefined;
  if (record.kind === 'dynamic' && rule.lazyOnly?.includes(target.layer)) return undefined;

  if (workspace.layer === 'module' && target.layer === 'module') {
    return {
      where,
      message: `Feature modules must not import each other (${workspace.name} → ${packageName}). Use an event from @procura/contracts or link by URL.`,
    };
  }
  if (rule.lazyOnly?.includes(target.layer)) {
    return {
      where,
      message: `${packageName} may only be loaded with a dynamic import() here, so it stays out of the main bundle.`,
    };
  }
  return {
    where,
    message: `${workspace.layer} code must not import ${target.layer} code (${packageName}).`,
  };
}

export function checkArchitecture(
  workspaces: readonly Workspace[],
  imports: readonly ImportRecord[],
): Violation[] {
  const byName = new Map(workspaces.map((workspace) => [workspace.name, workspace]));
  const violations = workspaces.flatMap((workspace) => checkManifest(workspace, byName));

  for (const record of imports) {
    const workspace = workspaces.find((candidate) => record.file.startsWith(`${candidate.dir}/`));
    if (!workspace) continue;
    const violation = checkImport(record, workspace, byName);
    if (violation) violations.push(violation);
  }
  return violations;
}

const IMPORT_PATTERNS: readonly { kind: ImportRecord['kind']; pattern: RegExp }[] = [
  // import x from '…', import type { x } from '…', export … from '…' (may span lines)
  { kind: 'static', pattern: /^\s*(?:import|export)\s[^;'"`]*?\bfrom\s*['"]([^'"]+)['"]/gm },
  // import '…' (side effects only)
  { kind: 'static', pattern: /^\s*import\s*['"]([^'"]+)['"]/gm },
  { kind: 'dynamic', pattern: /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g },
  // vi.mock('…') pulls a module in just like an import.
  { kind: 'static', pattern: /\bvi\.mock\(\s*['"]([^'"]+)['"]/g },
];

/** Finds import specifiers in TypeScript source. Comments are stripped first. */
export function extractImports(file: string, source: string): ImportRecord[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const records: ImportRecord[] = [];
  for (const { kind, pattern } of IMPORT_PATTERNS) {
    for (const match of code.matchAll(pattern)) {
      const specifier = match[1];
      if (specifier === undefined) continue;
      const line = code.slice(0, match.index).split('\n').length;
      records.push({ file, specifier, kind, line });
    }
  }
  return records;
}
