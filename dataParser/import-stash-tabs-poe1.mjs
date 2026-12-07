// Usage: node dataParser/import-stash-tabs-poe1.mjs "<Exile-UI folder>"
// PoE1 special stash tabs, from Exile-UI's "[stash-ninja] tabs.json" (MIT, (c) 2022 Lailloken).
// Positions stay in 1440p reference units; sizes and steps follow Exile-UI's modules/stash-ninja.ahk (PoE1 branch).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = process.argv[2];
if (!src) {
  console.error('Uso: node dataParser/import-stash-tabs-poe1.mjs "<pasta do Exile-UI>"');
  process.exit(1);
}
const file = path.join(src, 'data', 'global', '[stash-ninja] tabs.json');
const out = path.join(root, 'renderer', 'public', 'data', 'stash-tabs.json');

// box = floor(h / box); gap = round(h * gap[0] / gap[1]), or a fixed number of pixels.
const TAB_SIZES = {
  currency1: { box: 24, gap: [1, 90] },
  currency2: { box: 24, gap: [1, 90] },
  currency3: { box: 24, gap: [1, 90] },
  fragments: { box: 24, gap: [1, 72] },
  threads: { box: 20, gap: [1, 72] },
  essences: { box: 24, gap: 4 },
  delve: { box: 20, gap: [1, 80] },
  blight: { box: 24, gap: [1, 60] },
  delirium: { box: 20, gap: [1, 72] },
  ultimatum: { box: 20, gap: [1, 90] },
};

// poe.ninja PoE1 types each tab needs (Exile-UI's list plus the items it prices from another page).
const CURRENCY = ['Currency', 'Fragment', 'Astrolabe', 'EnshroudingCrystal', 'AllflameEmber'];
const TAB_TYPES = {
  currency1: CURRENCY,
  currency2: CURRENCY,
  currency3: CURRENCY,
  fragments: ['Fragment', 'DeliriumOrb'],
  threads: ['Fragment', 'Currency'],
  essences: ['Essence'],
  delve: ['Fossil', 'Resonator'],
  blight: ['Oil', 'Currency'],
  delirium: ['DeliriumOrb', 'Fragment'],
  ultimatum: ['Currency'],
};

const ORDER = ['currency1', 'currency2', 'currency3', 'fragments', 'threads', 'essences', 'delve', 'blight', 'delirium', 'ultimatum'];
const ESSENCE_TIERS = ['whispering', 'muttering', 'weeping', 'wailing', 'screaming', 'shrieking', 'deafening'];

// Same name rules as Exile-UI (its file keeps short names).
function fullName(tab, name) {
  if (tab === 'essences' && /^\d/.test(name)) return name.replace(/^(\d)\s*/, (_, d) => `${ESSENCE_TIERS[Number(d) - 1]} essence of `);
  if (tab === 'blight') return name.includes('extractor') ? name : `${name} oil`;
  if (tab === 'delirium') return name.includes('simulacrum') ? name : `${name} delirium orb`;
  if (tab === 'ultimatum') return `${name} catalyst`;
  if (tab === 'delve') return name.includes('resonator') ? name : `${name} fossil`;
  return name;
}

// Sub-tab buttons: currency tabs h/36 tall and 4.5x wide, the others 19h/720 tall and 4x wide.
const buttonShape = (tab) => (tab.startsWith('currency') ? { hr: [1, 36], wr: 4.5 } : { hr: [19, 720], wr: 4 });

const REF = 1440;
const FOLDER = 47;
const round2 = (n) => Math.round(n * 100) / 100;
// The source writes 0 for "same as the slot before"; null here so a real 0 is never mistaken for it.
const coord = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n !== 0 ? n : null;
};

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const tabs = {};
const problems = [];
for (const id of [...ORDER, ...Object.keys(raw).filter((k) => !ORDER.includes(k))]) {
  const list = raw[id];
  if (!Array.isArray(list)) continue;
  const size = TAB_SIZES[id];
  if (!size) {
    problems.push(`aba sem tamanho conhecido: ${id}`);
    continue;
  }
  const w = round2(REF / size.box);
  const slots = [];
  const buttons = [];
  for (const entry of list) {
    const [x, y, short, ninjaId] = entry;
    if (typeof short === 'string' && short.startsWith('tab_')) {
      buttons.push({ x: coord(x), y: coord(y), tab: short.slice(4), ...buttonShape(short.slice(4)) });
      continue;
    }
    const name = fullName(id, String(short));
    if (typeof ninjaId !== 'string' || !ninjaId) problems.push(`${id}: slot sem id do poe.ninja (${name})`);
    const slot = { x: coord(x), y: coord(y), w, h: w, name, ninjaId: String(ninjaId || '') };
    if (/prime/i.test(name)) slot.wide = true;
    slots.push(slot);
  }
  const first = [...buttons, ...slots][0];
  if (first && (first.x === null || first.y === null)) problems.push(`${id}: o primeiro item precisa de x e y`);
  tabs[id] = { box: size.box, gap: size.gap, buttonBox: 36, types: TAB_TYPES[id] || ['Currency'], slots, buttons };
}

const lines = (arr) => arr.map((s) => '    ' + JSON.stringify(s)).join(',\n');
const tabText = Object.entries(tabs).map(
  ([id, t]) =>
    `  ${JSON.stringify(id)}: {"box": ${t.box}, "gap": ${JSON.stringify(t.gap)}, "buttonBox": ${t.buttonBox}, "types": ${JSON.stringify(t.types)},\n   "buttons": [${t.buttons.length ? '\n' + lines(t.buttons) + '\n   ' : ''}],\n   "slots": [\n${lines(t.slots)}\n   ]}`,
);
const text = `{"_source": "Derived from Exile-UI (MIT, (c) 2022 Lailloken): data/global/[stash-ninja] tabs.json (PoE1).", "game": "poe1", "ref": ${REF}, "folder": ${FOLDER}, "buttonBox": 36, "tabs": {\n${tabText.join(',\n')}\n}}\n`;
JSON.parse(text);
fs.writeFileSync(out, text);
const count = Object.values(tabs).reduce((n, t) => n + t.slots.length, 0);
console.log(`stash-tabs.json (PoE1): ${Object.keys(tabs).length} abas, ${count} slots`);
for (const p of problems) console.log('aviso: ' + p);
