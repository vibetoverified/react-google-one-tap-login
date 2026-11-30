// Builds dist/: ESM + CommonJS for both entries, "use client" on top, and TypeScript declarations.
// The react-google-login entry imports the main entry at runtime, so they share one copy of the state.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, readdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });

const shared = {
  bundle: true,
  target: 'es2019',
  jsx: 'automatic',
  banner: { js: '"use client";' },
  external: ['react', 'react/jsx-runtime', 'react-dom'],
  logLevel: 'warning',
};

const mainEntry = (ext) => ({
  name: 'main-entry-external',
  setup(b) {
    b.onResolve({ filter: /^\.\/index$/ }, () => ({ path: `./index.${ext}`, external: true }));
  },
});

for (const [format, ext] of [['esm', 'js'], ['cjs', 'cjs']]) {
  await build({ ...shared, format, entryPoints: ['src/index.ts'], outfile: `dist/index.${ext}` });
  await build({
    ...shared,
    format,
    entryPoints: ['src/react-google-login.tsx'],
    outfile: `dist/react-google-login.${ext}`,
    plugins: [mainEntry(ext)],
  });
}

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', process.env.BUILD_TSCONFIG ?? 'tsconfig.build.json', '--outDir', 'dist'], {
  stdio: 'inherit',
});
for (const f of readdirSync('dist').filter((f) => f.endsWith('.d.ts'))) {
  copyFileSync(`dist/${f}`, `dist/${f.replace(/\.d\.ts$/, '.d.cts')}`);
}
console.log('built dist/');
