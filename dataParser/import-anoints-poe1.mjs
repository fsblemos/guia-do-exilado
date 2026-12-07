// Usage: node dataParser/import-anoints-poe1.mjs "<Exile-UI folder>"
// PoE1 amulet anoints (Blight oils), from Exile-UI's data/english/anoints.json (MIT, (c) 2022 Lailloken).
// Output shape is the one the price check reads: oils by index, "allocates <notable>" -> oil indices.
import fs from 'node:fs';
import path from 'node:path';

const src = process.argv[2];
if (!src) {
  console.error('Uso: node dataParser/import-anoints-poe1.mjs "<pasta do Exile-UI>"');
  process.exit(1);
}
const raw = JSON.parse(fs.readFileSync(path.join(src, 'data', 'english', 'anoints.json'), 'utf8'));
// Exile-UI's recipe numbers are 1-based in this order (14 = Prismatic).
const OILS = [
  ['clear-oil', 'Clear Oil'],
  ['sepia-oil', 'Sepia Oil'],
  ['amber-oil', 'Amber Oil'],
  ['verdant-oil', 'Verdant Oil'],
  ['teal-oil', 'Teal Oil'],
  ['azure-oil', 'Azure Oil'],
  ['indigo-oil', 'Indigo Oil'],
  ['violet-oil', 'Violet Oil'],
  ['crimson-oil', 'Crimson Oil'],
  ['black-oil', 'Black Oil'],
  ['opalescent-oil', 'Opalescent Oil'],
  ['silver-oil', 'Silver Oil'],
  ['golden-oil', 'Golden Oil'],
  ['prismatic-oil', 'Prismatic Oil'],
];
const map = {};
for (const [notable, v] of Object.entries(raw.amulets || {})) {
  const ids = String(v.recipe || '')
    .split(',')
    .map((x) => Number(x.trim()) - 1)
    .filter((n) => n >= 0 && n < OILS.length);
  if (ids.length === 3) map[`allocates ${notable.toLowerCase()}`] = ids;
}
const out = {
  _source: 'Derived from Exile-UI (MIT, (c) 2022 Lailloken): data/english/anoints.json (PoE1 amulet anoints).',
  // No official Portuguese names at hand: the English name is used in both languages.
  oils: OILS.map(([id, en]) => ({ id, en, pt: en, icon: '' })),
  map,
};
fs.writeFileSync(path.join(import.meta.dirname, '..', 'renderer', 'public', 'data', 'anoints.json'), JSON.stringify(out));
console.log(`anoints.json (PoE1): ${Object.keys(map).length} notáveis`);
