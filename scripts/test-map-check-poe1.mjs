// PoE1 map check: a Ctrl+Alt+C map copy against renderer/public/data/map-mods-poe1.json. Usage: npm run test:map
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (spec, ctx, next) => (/^\.\.?\//.test(spec) && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const { parseItem } = await import('../renderer/src/parser/item-parser.ts');
const { parseMap } = await import('../renderer/src/parser/map-parser.ts');
const { POE1_MAP_MOD_DEFAULT_RANKS, POE1_MAP_MOD_LABELS } = await import('../renderer/src/web/map-check/map-mods-poe1.ts');

const root = path.resolve(import.meta.dirname, '..');
const defs = JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/map-mods-poe1.json'), 'utf8')).mods;
const text = fs.readFileSync(path.join(root, 'scripts/fixtures/mapa-poe1.txt'), 'utf8');

let errors = 0;
let checked = 0;
const test = (name, fn) => {
  checked++;
  try {
    fn();
  } catch (err) {
    errors++;
    console.log(`ERRO: ${name}\n  ${String(err.message).split('\n').join('\n  ')}`);
  }
};

const item = parseItem(text);
const mp = parseMap(item, defs, (id) => POE1_MAP_MOD_DEFAULT_RANKS[id] ?? 0, () => false, (id) => POE1_MAP_MOD_LABELS[id] ?? id);
const byId = Object.fromEntries(mp.mods.map((m) => [m.id, m]));

test('classe e tier', () => {
  assert.equal(item.itemClass, 'Maps');
  assert.equal(mp.tier, 16);
});
test('propriedades do mapa', () => {
  const props = Object.fromEntries(mp.summary.map((s) => [s.prop, s.value]));
  assert.equal(props['Item Quantity'], '+87%');
  assert.equal(props['Monster Pack Size'], '+33%');
  assert.equal(props['More Currency'], '+40%');
  assert.equal(props['More Scarabs'], '+30%');
});
test('mods sem número (cópia avançada)', () => {
  assert.ok(byId.m003, 'sem regeneração');
  assert.ok(byId.m001, 'raros refletem elemental');
  assert.ok(byId.m076, 'abominações');
});
test('mod de duas linhas fica inteiro', () => {
  assert.equal(byId.m012?.value, '360%/+45%');
});
test('o padrão de duas linhas ganha do de uma', () => {
  assert.ok(byId.m195, 'carga de resistência + máximo');
  assert.equal(byId.m053, undefined);
});
test('valor numérico', () => {
  assert.equal(byId.m030?.value, '39%');
});
test('mod desconhecido', () => {
  assert.deepEqual(mp.unknown, ['Monsters do something nobody catalogued yet']);
});
test('perigo = pior nota', () => {
  assert.equal(mp.danger, 4);
  assert.equal(mp.mods[0].rank, 4);
});
test('todo mod tem nome em português', () => {
  const missing = defs.map((d) => d.id).filter((id) => !POE1_MAP_MOD_LABELS[id]);
  assert.deepEqual(missing, []);
});
test('ids únicos', () => {
  assert.equal(new Set(defs.map((d) => d.id)).size, defs.length);
});

console.log(errors ? `${errors} de ${checked} falharam` : `ok (${checked} verificações)`);
process.exit(errors ? 1 : 0);
