/**
 * Verifies the workspace dependency rules in ./rules.ts against the real
 * repository: every package.json and every import in every source file.
 *
 *   node scripts/architecture/check.ts
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkArchitecture, extractImports, layerOf, type Workspace } from './rules.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));
const WORKSPACE_GROUPS = ['apps', 'packages', 'modules'];
const SKIP = new Set([
  'node_modules',
  'dist',
  'dist-remote',
  'dist-federated',
  'coverage',
  'public',
]);

interface PackageJson {
  name: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

function readWorkspaces(): Workspace[] {
  return WORKSPACE_GROUPS.flatMap((group) =>
    readdirSync(join(root, group), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => {
        const dir = `${group}/${entry.name}`;
        const pkg = JSON.parse(
          readFileSync(join(root, dir, 'package.json'), 'utf8'),
        ) as PackageJson;
        return {
          name: pkg.name,
          dir,
          layer: layerOf(dir, pkg.name),
          dependencies: Object.keys(pkg.dependencies ?? {}),
          devDependencies: Object.keys(pkg.devDependencies ?? {}),
        };
      }),
  );
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [path] : [];
  });
}

const workspaces = readWorkspaces();
const files = workspaces.flatMap((workspace) => sourceFiles(join(root, workspace.dir)));
const imports = files.flatMap((path) =>
  extractImports(relative(root, path).split('\\').join('/'), readFileSync(path, 'utf8')),
);
const violations = checkArchitecture(workspaces, imports);

if (violations.length > 0) {
  console.error(`Architecture check failed with ${String(violations.length)} violation(s):\n`);
  for (const violation of violations)
    console.error(`  ${violation.where}\n    ${violation.message}\n`);
  process.exitCode = 1;
} else {
  console.log(
    `Architecture check passed: ${String(workspaces.length)} workspaces, ${String(files.length)} files, ${String(imports.length)} imports.`,
  );
}
