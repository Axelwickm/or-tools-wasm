import assert from 'node:assert/strict';
import { glob, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

test('production Docker copies native bridge headers into the compiler source tree', async () => {
  const repo = fileURLToPath(new URL('../../', import.meta.url));
  const dockerfile = await readFile(path.join(repo,'server/Dockerfile'),'utf8');
  assert.match(dockerfile,/^WORKDIR \/repo$/m);
  const copies = new Set<string>();
  for (const [, args] of dockerfile.matchAll(/^COPY[ \t]+(javascript\/.*)$/gm)) {
    const sources = args.trim().split(/\s+/);
    const destination = sources.pop()!;
    for (const pattern of sources) {
      let matched = false;
      for await (const file of glob(pattern, { cwd: repo })) {
        matched = true;
        const source = file.split(path.sep).join('/');
        const target = destination.endsWith('/')
          ? path.posix.join(destination, path.posix.basename(source))
          : destination;
        assert.equal(path.posix.resolve('/repo', target), `/repo/${source}`, `Native COPY destination for ${source}`);
        copies.add(source);
      }
      assert.ok(matched, `Native COPY source does not exist: ${pattern}`);
    }
  }
  const seen = new Set<string>();
  async function includes(file: string): Promise<void> {
    if (seen.has(file)) return;
    seen.add(file);
    const source = await readFile(path.join(repo,file),'utf8');
    for (const match of source.matchAll(/^#include "(javascript\/[^\"]+)"/gm)) {
      assert.ok(copies.has(match[1]), `Production Docker omits ${match[1]}, included from ${file}`);
      await includes(match[1]);
    }
  }
  const entries = await readdir(path.join(repo,'server/src'));
  await Promise.all(entries.filter(file=>/\.(h|cc)$/.test(file)).map(file=>includes(`server/src/${file}`)));
});
