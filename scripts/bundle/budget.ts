/**
 * Bundle size budget for the production build of the shell.
 *
 *   npm run build && node scripts/bundle/budget.ts
 *
 * Sizes are gzip level 9 of the emitted JS and CSS. Fonts are excluded.
 * In GitHub Actions the table is also written to the job summary.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { evaluateBudget, formatReport, groupChunks, type Manifest, passes } from './budget-core.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));
const dist = join(root, 'apps/shell/dist');

let manifest: Manifest;
try {
  manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8')) as Manifest;
} catch {
  console.error('No build manifest found. Run `npm run build` first.');
  process.exit(1);
}
const budgets = JSON.parse(
  readFileSync(join(root, 'scripts/bundle/budgets.json'), 'utf8'),
) as Record<string, number>;

const report = evaluateBudget(
  groupChunks(manifest),
  (file) => {
    const bytes = readFileSync(join(dist, file));
    return { raw: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length };
  },
  budgets,
);
const table = formatReport(report);
console.log(table);

const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, `## Bundle budget\n\n${table}\n`);

if (!passes(report)) {
  console.error('\nBundle budget failed.');
  process.exitCode = 1;
}
