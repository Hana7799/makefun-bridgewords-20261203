// Tiny self-check for game/src/words.js (not shipped in game/): every triple must hold
// three non-empty uppercase words and no triple may repeat. Run: node check-words.mjs
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./game/src/words.js', import.meta.url), 'utf8');
const triples = [...source.matchAll(/\[\s*'([A-Z]+)',\s*'([A-Z]+)',\s*'([A-Z]+)'\s*\]/g)].map((m) => [m[1], m[2], m[3]]);

let failures = 0;
if (triples.length === 0) {
  console.error('FAIL: no triples found in words.js');
  failures += 1;
}
const seen = new Set();
for (const triple of triples) {
  if (triple.some((word) => word === '' || word !== word.toUpperCase())) {
    console.error(`FAIL: bad triple ${JSON.stringify(triple)}`);
    failures += 1;
  }
  const key = triple.join('/');
  if (seen.has(key)) {
    console.error(`FAIL: duplicate triple ${key}`);
    failures += 1;
  }
  seen.add(key);
}
console.log(`${triples.length} triples, ${failures} failures`);
process.exitCode = failures === 0 ? 0 : 1;
