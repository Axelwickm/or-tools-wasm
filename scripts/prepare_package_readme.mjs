import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const packageDir = path.join(repoRoot, 'javascript');
const releaseRef = process.argv[2]
  ?? (process.env.GITHUB_REF === 'refs/heads/stable'
    ? `v${JSON.parse(readFileSync(path.join(packageDir, 'package.json'), 'utf8')).version}`
    : undefined);

const readmePath = path.join(repoRoot, 'README.md');

let readme = readFileSync(readmePath, 'utf8');
const docsRef = releaseRef ?? 'stable';
const repoBlobBase = `https://github.com/Axelwickm/or-tools-wasm/blob/${docsRef}`;
const repoTreeBase = `https://github.com/Axelwickm/or-tools-wasm/tree/${docsRef}`;
const rawBase = `https://raw.githubusercontent.com/Axelwickm/or-tools-wasm/${docsRef}`;

if (releaseRef) {
  const encodedReleaseRef = encodeURIComponent(releaseRef);
  const workflowUrl = 'https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml?query=branch%3Astable';

  readme = readme.replace(
    'https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml/badge.svg',
    'https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml/badge.svg?branch=stable'
  );

  readme = readme.replaceAll(
    'https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?',
    `https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/${encodedReleaseRef}?`
  );

  readme = readme.replaceAll(
    'https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)',
    `${workflowUrl})`
  );
}

readme = readme
  .replaceAll('(docs/solvers/cp-sat/README.md)', '(https://www.npmjs.com/package/cp-sat-wasm)')
  .replaceAll('(docs/solvers/routing/README.md)', '(https://www.npmjs.com/package/routing-wasm)')
  .replaceAll('src="docs/media/', `src="${rawBase}/docs/media/`)
  .replace(/\((docs\/[A-Za-z0-9_./-]+\.md)(#[^)]*)?\)/g,
    (_match, file, anchor = '') => `(${repoBlobBase}/${file}${anchor})`)
  .replaceAll('(server/README.md)', `(${repoBlobBase}/server/README.md)`)
  .replaceAll('(benchmarking/)', `(${repoTreeBase}/benchmarking)`)
  .replaceAll('(benchmarking/README.md)', `(${repoBlobBase}/benchmarking/README.md)`);

mkdirSync(packageDir, { recursive: true });
writeFileSync(path.join(packageDir, 'README.md'), readme);
copyFileSync(path.join(repoRoot, 'LICENSE'), path.join(packageDir, 'LICENSE'));
