/**
 * Attributes the shell build's chunks to what loads them, using Vite's
 * build manifest, and compares the result with a size budget.
 */

export interface ManifestChunk {
  readonly file: string;
  readonly src?: string;
  readonly isEntry?: boolean;
  readonly isDynamicEntry?: boolean;
  readonly imports?: readonly string[];
  readonly css?: readonly string[];
}

export type Manifest = Readonly<Record<string, ManifestChunk>>;

export interface ChunkGroup {
  /** "initial", "module:catalog", "demo-backend"… the key used in budgets.json. */
  readonly name: string;
  readonly description: string;
  /** Output files (JS and CSS) this group adds. */
  readonly files: readonly string[];
}

export interface FileSize {
  readonly raw: number;
  readonly gzip: number;
}

export interface BudgetRow {
  readonly name: string;
  readonly description: string;
  readonly files: number;
  readonly raw: number;
  readonly gzip: number;
  /** Bytes, gzip. */
  readonly budget: number;
  readonly withinBudget: boolean;
}

export interface BudgetReport {
  readonly rows: readonly BudgetRow[];
  /** Configuration problems: groups without a budget, budgets without a group. */
  readonly problems: readonly string[];
}

/** Files loaded by these manifest keys and, recursively, their static imports. */
export function staticClosure(manifest: Manifest, keys: readonly string[]): Set<string> {
  const files = new Set<string>();
  const seen = new Set<string>();
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`The build manifest has no entry "${key}".`);
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
    for (const imported of chunk.imports ?? []) visit(imported);
  };
  for (const key of keys) visit(key);
  return files;
}

function dynamicGroupOf(key: string): { name: string; description: string } {
  const moduleMatch = /(?:^|\/)modules\/([^/]+)\//.exec(key);
  if (moduleMatch?.[1]) {
    return {
      name: `module:${moduleMatch[1]}`,
      description: `${moduleMatch[1]} module, first visit`,
    };
  }
  if (/(?:^|\/)packages\/mock-api\//.test(key)) {
    return { name: 'demo-backend', description: 'Mock API (demo only, not product code)' };
  }
  return { name: `lazy:${key.replace(/^(\.\.\/)+/, '')}`, description: 'Other lazy chunk' };
}

/**
 * "initial" is what the HTML entry loads. Every lazily loaded group is
 * charged with what it adds on top of that; chunks shared by several modules
 * count for each, since whichever opens first pays for them.
 */
export function groupChunks(manifest: Manifest): ChunkGroup[] {
  const entries = Object.entries(manifest);
  const htmlEntries = entries.filter(([, chunk]) => chunk.isEntry).map(([key]) => key);
  if (htmlEntries.length === 0) throw new Error('The build manifest has no entry point.');
  const initial = staticClosure(manifest, htmlEntries);

  const lazyKeys = new Map<string, { description: string; keys: string[] }>();
  for (const [key, chunk] of entries) {
    if (!chunk.isDynamicEntry) continue;
    const { name, description } = dynamicGroupOf(key);
    const group = lazyKeys.get(name) ?? { description, keys: [] };
    group.keys.push(key);
    lazyKeys.set(name, group);
  }

  const lazy = [...lazyKeys]
    .map(([name, { description, keys }]) => ({
      name,
      description,
      files: [...staticClosure(manifest, keys)].filter((file) => !initial.has(file)).sort(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return [
    { name: 'initial', description: 'Shell, first load', files: [...initial].sort() },
    ...lazy,
  ];
}

export function evaluateBudget(
  groups: readonly ChunkGroup[],
  sizeOf: (file: string) => FileSize,
  budgetsKb: Readonly<Record<string, number>>,
): BudgetReport {
  const problems: string[] = [];
  const rows: BudgetRow[] = [];

  for (const group of groups) {
    const sizes = group.files.map(sizeOf);
    const raw = sizes.reduce((sum, size) => sum + size.raw, 0);
    const gzip = sizes.reduce((sum, size) => sum + size.gzip, 0);
    const budgetKb = budgetsKb[group.name];
    if (budgetKb === undefined) {
      problems.push(`"${group.name}" has no budget. Add one to scripts/bundle/budgets.json.`);
      continue;
    }
    const budget = Math.round(budgetKb * 1000);
    rows.push({
      name: group.name,
      description: group.description,
      files: group.files.length,
      raw,
      gzip,
      budget,
      withinBudget: gzip <= budget,
    });
  }
  for (const name of Object.keys(budgetsKb)) {
    if (!groups.some((group) => group.name === name)) {
      problems.push(`budgets.json lists "${name}", which the build does not produce.`);
    }
  }
  return { rows, problems };
}

const kb = (bytes: number) => `${(bytes / 1000).toFixed(2)} kB`;

export function formatReport(report: BudgetReport): string {
  const lines = [
    '| Group | What | Files | Raw | Gzip | Budget (gzip) | Used | |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
    ...report.rows.map(
      (row) =>
        `| \`${row.name}\` | ${row.description} | ${String(row.files)} | ${kb(row.raw)} | ${kb(row.gzip)} | ${kb(row.budget)} | ${String(Math.round((row.gzip / row.budget) * 100))}% | ${row.withinBudget ? 'ok' : '**over**'} |`,
    ),
  ];
  for (const problem of report.problems) lines.push('', `Problem: ${problem}`);
  return lines.join('\n');
}

export const passes = (report: BudgetReport) =>
  report.problems.length === 0 && report.rows.every((row) => row.withinBudget);
