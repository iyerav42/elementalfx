// Type-checks the built packages the way an app installs them from npm, under
// every module resolution an ESM app might use. Needs `pnpm build` first.
//
// Under node16 and nodenext, TypeScript reads dist/*.d.ts as ES modules (the
// packages are "type": "module"), so every relative import in them needs an
// explicit .js extension. Without one, the import fails to resolve and, with
// skipLibCheck on, everything the package exports silently becomes `any`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');

const packages = readdirSync(join(root, 'packages'))
  .map((dir) => join(root, 'packages', dir))
  .filter((dir) => existsSync(join(dir, 'package.json')))
  .map((dir) => ({ dir, manifest: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) }));

// Every export that ships types, e.g. '@elementalfx/fluid' and '@elementalfx/fluid/element'.
const entries = packages.flatMap(({ manifest }) =>
  Object.entries(manifest.exports ?? {})
    .filter(([, target]) => typeof target === 'object' && target.types)
    .map(([subpath]) => manifest.name + subpath.slice(1)),
);

const consumer = `
type IsAny<T> = 0 extends 1 & T ? true : false;
// Names the exports whose type is \`any\`, which must come out as never.
type AnyExports<M> = { [K in keyof M]-?: IsAny<M[K]> extends true ? K : never }[keyof M];
type ExpectNever<T extends never> = T;

${entries.map((entry, i) => `import * as entry${i} from '${entry}';`).join('\n')}
${entries.map((entry, i) => `export type Check${i} = ExpectNever<AnyExports<typeof entry${i}>>; // ${entry}`).join('\n')}

// The example from issue #1: both lines must be rejected, not accepted as \`any\`.
import { createFluid, type FluidOptions } from '@elementalfx/fluid';
// @ts-expect-error not a preset
createFluid(document.body, { preset: 'not-a-preset' });
// @ts-expect-error not options
export const badFluid: FluidOptions = 'not-options';

import { createRipples } from '@elementalfx/ripples';
// @ts-expect-error not a preset
createRipples(document.body, { preset: 'not-a-preset' });

import { dissolve } from '@elementalfx/dissolve';
// @ts-expect-error not an effect
dissolve(document.body, { effect: 'not-an-effect' });

import { Fluid } from '@elementalfx/react/fluid';
// @ts-expect-error not a preset
export const badElement = Fluid({ options: { preset: 'not-a-preset' } });
`;

const modes = {
  nodenext: { module: 'nodenext', moduleResolution: 'nodenext' },
  node16: { module: 'node16', moduleResolution: 'node16' },
  bundler: { module: 'esnext', moduleResolution: 'bundler' },
};

let app;

before(() => {
  for (const { dir, manifest } of packages) {
    assert.ok(existsSync(join(dir, 'dist')), `${manifest.name} has no dist/; run pnpm build first`);
  }
  // A throwaway app with the packages "installed" as links to the workspace.
  app = mkdtempSync(join(tmpdir(), 'elementalfx-types-'));
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'app', private: true, type: 'module' }));
  mkdirSync(join(app, 'node_modules', '@elementalfx'), { recursive: true });
  for (const { dir, manifest } of packages) symlinkSync(dir, join(app, 'node_modules', manifest.name), 'dir');
  writeFileSync(join(app, 'consumer.mts'), consumer);
});

after(() => rmSync(app, { recursive: true, force: true }));

for (const [mode, options] of Object.entries(modes)) {
  test(`published types resolve with moduleResolution ${mode}`, () => {
    const config = {
      compilerOptions: {
        ...options,
        target: 'es2022',
        lib: ['es2022', 'dom', 'dom.iterable'],
        types: [],
        strict: true,
        noEmit: true,
        // Check our .d.ts files too, so a broken import inside them is reported, not hidden.
        skipLibCheck: false,
      },
      files: ['consumer.mts'],
    };
    writeFileSync(join(app, `tsconfig.${mode}.json`), JSON.stringify(config, null, 2));
    const result = spawnSync(process.execPath, [tsc, '-p', `tsconfig.${mode}.json`], { cwd: app, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
}
