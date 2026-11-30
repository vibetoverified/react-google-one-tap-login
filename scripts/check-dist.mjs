// Sanity checks on the built package: both formats load on the server without touching window, both
// start with "use client", and the compat entry shares the main entry instead of bundling its own copy.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const fail = (msg) => {
  console.error(`check-dist: ${msg}`);
  process.exit(1);
};
for (const f of ['index.js', 'index.cjs', 'react-google-login.js', 'react-google-login.cjs']) {
  const src = readFileSync(`dist/${f}`, 'utf8');
  if (!src.startsWith('"use client";')) fail(`${f} doesn't start with "use client"`);
  if (f.startsWith('react-google-login') && src.includes('addCredentialListener')) {
    fail(`${f} bundles its own copy of the core`);
  }
}
const esm = await import('../dist/index.js');
const cjs = createRequire(import.meta.url)('../dist/index.cjs');
for (const mod of [esm, cjs]) {
  for (const name of ['default', 'GoogleOneTapLogin', 'useGoogleOneTapLogin', 'GoogleSignInButton', 'signOut', 'decodeCredential']) {
    if (!mod[name]) fail(`missing export ${name}`);
  }
}
const compat = await import('../dist/react-google-login.js');
if (!compat.GoogleLogin || !compat.GoogleLogout) fail('compat entry is missing GoogleLogin/GoogleLogout');
console.log('check-dist: ok');
