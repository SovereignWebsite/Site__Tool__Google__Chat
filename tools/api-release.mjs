// Writes site/api/versions.json (SRI hash per pinned version) and checks that latest/ equals the newest version.
// node tools/api-release.mjs          write and check;   node tools/api-release.mjs --check   check only (exit 1 on a mismatch)
// Layout: site/api/vX/vX.Y/vX.Y.Z/chat.mjs (nested, as the Google cell's other APIs). A released file never changes.
// Each version folder carries manifest.json (path, size, sha256, sha384 SRI of every file but itself); --check fails if one moved.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../site/api/', import.meta.url).pathname, check = process.argv.includes('--check');
const sri = (f) => 'sha384-' + createHash('sha384').update(readFileSync(f)).digest('base64');
const vs = [];
for (const a of readdirSync(root).filter((d) => /^v\d+$/.test(d)))
  for (const b of readdirSync(root + a).filter((d) => /^v\d+\.\d+$/.test(d)))
    for (const c of readdirSync(`${root}${a}/${b}`).filter((d) => /^v\d+\.\d+\.\d+$/.test(d))) vs.push(c.slice(1));
vs.sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
const rel = (v) => { const [ma, mi] = v.split('.'); return `v${ma}/v${ma}.${mi}/v${v}/chat.mjs`; };
const prev = existsSync(root + 'versions.json') ? JSON.parse(readFileSync(root + 'versions.json', 'utf8')) : { versions: [] };
let bad = 0; const versions = vs.map((v) => {
  const h = sri(root + rel(v)), old = prev.versions.find((x) => x.version === v);
  if (old && old.sri !== h) { console.error(`v${v} was released with ${old.sri} but now hashes to ${h}: pinned versions never change.`); bad++; }
  return { version: v, path: '/api/' + rel(v), sri: old ? old.sri : h, manifest: '/api/' + rel(v).replace(/chat\.mjs$/, 'manifest.json') };
});
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const manifestOf = (v) => { const dir = root + rel(v).replace(/chat\.mjs$/, ''); return { version: 'v' + v, files: walk(dir.slice(0, -1)).filter((f) => !f.endsWith('/manifest.json')).sort().map((f) => { const b = readFileSync(f); return { path: f.slice(dir.length), size: b.length, sha256: createHash('sha256').update(b).digest('hex'), integrity: 'sha384-' + createHash('sha384').update(b).digest('base64') }; }) }; };
for (const v of vs) {
  const mf = root + rel(v).replace(/chat\.mjs$/, 'manifest.json'), now = manifestOf(v);
  if (existsSync(mf)) { if (readFileSync(mf, 'utf8') !== JSON.stringify(now, null, 1) + '\n') { console.error(`v${v}: manifest.json differs from the one recomputed (a published file moved, or the manifest holds anything else)`); bad++; } } // whole file, so nothing can hide in it (semgrep CH-1)
  else if (check) { console.error(`v${v}: no manifest.json`); bad++; }
  else writeFileSync(mf, JSON.stringify(now, null, 1) + '\n');
}
const newest = vs.at(-1);
if (!newest) { console.error('no version under site/api/'); process.exit(1); }
if (sri(root + 'latest/chat.mjs') !== sri(root + rel(newest))) { console.error(`latest/ is not v${newest}`); bad++; }
if (bad) process.exit(1);
if (!check) writeFileSync(root + 'versions.json', JSON.stringify({ latest: newest, latest_path: '/api/latest/chat.mjs', versions: versions.reverse() }, null, 2) + '\n');
console.log(`api ok: latest is v${newest}`);
