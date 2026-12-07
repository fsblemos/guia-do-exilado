// Usage: npm run test:price-poe1 (PoE1 items, Ctrl+Alt+C text -> parser -> filters -> trade query)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith('.') && !/\.(ts|js|mjs|cjs|json)$/.test(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
// The renderer bridge reads `window`; the services under test never call it.
globalThis.window ??= globalThis;
const { parseItem, poe1Sockets } = await import('../renderer/src/parser/item-parser.ts');
const { buildPlan } = await import('../renderer/src/web/price-check/filters/create-plan.ts');
const { buildSearchQuery } = await import('../renderer/src/web/price-check/trade/pathofexile-trade.ts');
const { normalizeStat } = await import('../renderer/src/web/price-check/trade/stat-text.ts');

const root = path.resolve(import.meta.dirname, '..');
let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 40) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

// A tiny stand-in for the trade site's data (PoE1 ids and texts).
const STATS = {
  pseudo: { 'has shaper influence': 'pseudo.pseudo_has_shaper_influence', 'has elder influence': 'pseudo.pseudo_has_elder_influence' },
  explicit: {
    '# to maximum life': 'explicit.stat_3299347043',
    '#% to lightning resistance': 'explicit.stat_1671376347',
    '#% to fire resistance': 'explicit.stat_3372524247',
    '# to strength': 'explicit.stat_4080418644',
    '#% increased physical damage': 'explicit.stat_1509134228',
    'area contains many totems': 'explicit.stat_2563183002',
  },
  implicit: {
    '#% to all elemental resistances': 'implicit.stat_2901986750',
    '#% increased spell damage': 'implicit.stat_2974417149',
    '#% to global critical strike multiplier': 'implicit.stat_3556824919',
  },
};
const data = {
  statId(key, types) {
    for (const t of types) if (STATS[t]?.[key]) return { id: STATS[t][key], text: key, type: t };
    return null;
  },
  optionStat: () => null,
  localOf: () => undefined,
  hasType: (b) => ['astral plate', 'fingerless silk gloves', 'strand map', 'reaver sword', 'ice nova of frostbolts'].includes(b.toLowerCase()),
  uniquesOf: () => [],
  currency: (t) => (/^chaos orb$|^chaos$/i.test(t) ? { id: 'chaos', text: 'Chaos Orb', image: '', group: 'Currency' } : undefined),
  tradeType: (name) => (name === 'Ice Nova of Frostbolts' ? { option: 'Ice Nova', discriminator: 'alt_x' } : name === 'Strand Map' ? { option: 'Strand Map', discriminator: 'warfortheatlas' } : name),
};

same(poe1Sockets('R-R-R-B-G-R'), { count: 6, links: 6 }, '6L');
same(poe1Sockets('B B-G'), { count: 3, links: 2 }, 'grupos separados');
same(poe1Sockets('R-R-G-B-R G'), { count: 6, links: 5 }, '5L + 1');
same(poe1Sockets('S S'), null, 'soquete do PoE2 não é do PoE1');
same(normalizeStat('+110 to maximum Life').key, '# to maximum life', 'texto do mod normalizado');

const blocks = fs.readFileSync(path.join(root, 'scripts/fixtures/itens-poe1.txt'), 'utf8').split(/^=====\s*$/m).map((b) => b.trim()).filter(Boolean);
const items = blocks.map((b) => parseItem(b));
ok(items.every(Boolean), 'todos os itens lidos');
const [chest, gloves, gem, map, chaos, sword] = items;

// Body armour: 6L, two influences, pseudo totals, armour property.
same([chest.itemClass, chest.rarity, chest.name, chest.base, chest.itemLevel, chest.quality], ['Body Armours', 'Rare', 'Carrion Shell', 'Astral Plate', 86, 20], 'peito: cabeçalho');
same([chest.socketCount, chest.links], [6, 6], 'peito: soquetes e links');
same(chest.influences, ['Shaper', 'Elder'], 'peito: influências');
same(chest.mods.map((m) => m.kind), ['implicit', 'prefix', 'suffix', 'suffix', 'suffix'], 'peito: tipos de mod');
const chestPlan = buildPlan(chest, data, 10);
same([chestPlan.mode, chestPlan.category, chestPlan.baseType], ['search', 'armour.chest', 'Astral Plate'], 'peito: plano');
same(chestPlan.filters.links, { enabled: true, min: 6, max: null }, 'peito: filtro de 6 links ligado');
ok(chestPlan.stats.some((s) => s.tradeId === 'pseudo.pseudo_has_shaper_influence' && s.enabled), 'peito: influência Shaper ligada');
ok(chestPlan.stats.some((s) => s.tradeId === 'pseudo.pseudo_has_elder_influence' && s.enabled), 'peito: influência Elder ligada');
const ele = chestPlan.stats.find((s) => s.tradeId === 'pseudo.pseudo_total_elemental_resistance');
same(ele?.value, 30 + 44 + 47, 'peito: resistência elemental total (10x3 + 44 + 47)');
const life = chestPlan.stats.find((s) => s.tradeId === 'pseudo.pseudo_total_life');
same(life?.value, 110 + 15, 'peito: vida total conta 30 de força como 15 de vida');
ok(chestPlan.stats.some((s) => s.kind === 'prop' && s.propKey === 'ar'), 'peito: armadura como propriedade');
const chestQ = buildSearchQuery(chestPlan, 'available').query;
same(chestQ.filters.socket_filters?.filters?.links, { min: 6 }, 'busca: links em socket_filters');
same(chestQ.filters.type_filters?.filters?.category, { option: 'armour.chest' }, 'busca: categoria');
ok(!chestQ.filters.equipment_filters, 'busca: sem equipment_filters do PoE2');
ok(chestQ.filters.armour_filters?.filters?.ar, 'busca: armadura em armour_filters');
ok(!JSON.stringify(chestQ).includes('rune_sockets') && !JSON.stringify(chestQ).includes('sanctified'), 'busca: nada do PoE2');
same(chestQ.status, { option: 'available' }, 'busca: status');

// Synthesised gloves: base without "Synthesised", synthesised filter on, no links filter (2L).
same(gloves.synthesised, true, 'luvas: sintetizada');
same(gloves.links, 2, 'luvas: 2 links');
const glovesPlan = buildPlan(gloves, data, 10);
same(glovesPlan.baseType, 'Fingerless Silk Gloves', 'luvas: base sem "Synthesised"');
same(glovesPlan.filters.links.enabled, false, 'luvas: 2L não filtra links');
const glovesQ = buildSearchQuery({ ...glovesPlan, filters: { ...glovesPlan.filters, byBase: true } }, 'available').query;
same(glovesQ.filters.misc_filters?.filters?.synthesised_item, { option: 'true' }, 'luvas: synthesised_item');
same(glovesQ.type, 'Fingerless Silk Gloves', 'luvas: tipo');
ok(glovesQ.stats[0].filters.some((f) => f.id === 'implicit.stat_2974417149'), 'luvas: implícito encontrado');

// Transfigured gem: discriminator, level 20 and quality 20 on, corrupted.
const gemPlan = buildPlan(gem, data, 10);
same(gemPlan.gem, 'Ice Nova of Frostbolts', 'gema: nome');
const gemQ = buildSearchQuery(gemPlan, 'available').query;
same(gemQ.type, { option: 'Ice Nova', discriminator: 'alt_x' }, 'gema transfigurada: discriminador');
same(gemQ.filters.misc_filters?.filters?.gem_level, { min: 20 }, 'gema: nível em misc_filters');
same(gemQ.filters.misc_filters?.filters?.quality, { min: 20 }, 'gema: qualidade em misc_filters');
same(gemQ.filters.misc_filters?.filters?.corrupted, { option: 'true' }, 'gema: corrompida');

// Map: searched by type and tier; quantity etc. available but off; map mods hidden.
const mapPlan = buildPlan(map, data, 10);
same([mapPlan.isWaystone, mapPlan.category, mapPlan.filters.tier], [true, 'map', { enabled: true, min: 16, max: 16 }], 'mapa: tier');
const mapQ = buildSearchQuery(mapPlan, 'available').query;
same(mapQ.type, { option: 'Strand Map', discriminator: 'warfortheatlas' }, 'mapa: tipo com série');
same(mapQ.filters.map_filters?.filters?.map_tier, { min: 16, max: 16 }, 'mapa: map_tier');
ok(mapPlan.stats.some((s) => s.kind === 'map' && s.propKey === 'map_iiq'), 'mapa: quantidade de itens disponível');

// Currency goes to the bulk exchange.
const chaosPlan = buildPlan(chaos, data, 10);
same([chaosPlan.mode, chaosPlan.bulk?.id, chaosPlan.bulk?.stack], ['bulk', 'chaos', 12], 'chaos: troca em massa');

// Weapon: 5L, physical/elemental DPS, crit in weapon_filters.
same([sword.socketCount, sword.links], [6, 5], 'espada: 6 soquetes, 5 links');
const swordPlan = buildPlan(sword, data, 10);
same(swordPlan.filters.links, { enabled: true, min: 5, max: null }, 'espada: 5 links');
const pdps = swordPlan.stats.find((s) => s.propKey === 'pdps');
same(pdps?.value, 300 * 1.3, 'espada: DPS físico (média 300 x 1,3)');
const edps = swordPlan.stats.find((s) => s.propKey === 'edps');
same(edps?.value && Math.round(edps.value * 100) / 100, Math.round((15 + 27.5) * 1.3 * 100) / 100, 'espada: DPS elemental soma as duas faixas');
const swordQ = buildSearchQuery({ ...swordPlan, stats: swordPlan.stats.map((s) => (s.propKey === 'crit' ? { ...s, enabled: true } : s)) }, 'available').query;
ok(swordQ.filters.weapon_filters?.filters?.pdps, 'espada: pdps em weapon_filters');
ok(swordQ.filters.weapon_filters?.filters?.crit, 'espada: crítico em weapon_filters');
ok(swordQ.stats[0].filters.some((f) => f.id === 'implicit.stat_3556824919'), 'espada: implícito de multiplicador');

console.log(errors ? `\n${errors} erro(s) em ${checked} checagens` : `price check PoE1: ${checked} checagens OK`);
process.exit(errors ? 1 : 0);
