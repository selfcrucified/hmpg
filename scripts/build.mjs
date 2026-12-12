// HMPG standalone page generator. No dependencies; Node.js 20+.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import vm from 'node:vm';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(resolve(root, 'src/index.template.html'), 'utf8');
const seen = new Set();
const output = template.replace(/<!-- HMPG:include (src\/(?:js|css)\/[a-z0-9_/-]+\.(?:js|css)) -->/g, (_, path) => {
  if (seen.has(path)) throw new Error('Duplicate source: ' + path);
  seen.add(path);
  return readFileSync(resolve(root, path), 'utf8');
});
if (!seen.size || output.includes('<!-- HMPG:include ')) throw new Error('Invalid include marker');
let scripts = 0;
for (const m of output.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new vm.Script(m[1], { filename: 'index.html#script-' + (++scripts) });
}
const target = resolve(root, 'index.html');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== output) {
    console.error('Generated index.html differs from source. Run node scripts/build.mjs');
    process.exitCode = 1;
  }
} else writeFileSync(target, output, 'utf8');
console.log('HMPG: ' + seen.size + ' source files, ' + scripts + ' script blocks, ' + Buffer.byteLength(output) + ' bytes.');
