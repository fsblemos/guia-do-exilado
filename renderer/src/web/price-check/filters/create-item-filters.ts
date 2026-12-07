import type { PricePlan } from './interfaces';
import { augCategoryOf, categoryOf, maxSockets } from './item-classes';
import { nf } from './util';
import type { ParsedItem } from '../../../parser/item-parser';
import type { PriceDataService } from '../trade/price-data.service';

export function createBasePlan(item: ParsedItem): PricePlan {
  const rarity = item.rarity;
  const cls = item.itemClass.replace(/s$/, '');
  // PoE1: "R-G-B B" -> socketCount/links from the parser.
  const socketCount = item.socketCount ?? 0;
  const links = item.links ?? 0;
  // Base name without "Synthesised " (the trade site knows the plain base, with a synthesised filter).
  const baseName = (item.base || '').replace(/^Synthesised /, '') || null;
  const base: PricePlan = {
    mode: 'search',
    title: item.name || item.base,
    // A normal item's name is already its base: no second line repeating it.
    subtitle: item.name && baseName && baseName !== item.name ? baseName : '',
    rarity,
    category: categoryOf(item.itemClass, baseName ?? ''),
    categoryLabel: cls,
    isWaystone: false,
    canToggleBase: false,
    fixedLabel: '',
    unique: null,
    gem: null,
    baseType: baseName,
    bulk: null,
    filters: {
      byBase: false,
      rarity: { enabled: false, value: rarity === 'Normal' ? 'normal' : rarity === 'Magic' ? 'magic' : 'nonunique' },
      ilvl: nf(item.itemLevel),
      quality: nf(item.quality),
      gemLevel: nf(null),
      tier: nf(null),
      // 6 sockets: worth a Jeweller's (shown, off unless all 6). Links: on from 5 (5L and 6L carry the price).
      sockets: nf(socketCount >= 6 ? socketCount : null, socketCount >= 6 && maxSockets(item.itemClass) >= 6 && links < 5),
      links: nf(links >= 5 ? links : null, links >= 5),
      gemSockets: nf(null),
      reqLevel: { enabled: false, min: null, max: item.levelReq ?? null },
      corrupted: 'any',
      twiceCorrupted: 'any',
      mirrored: 'any',
      sanctified: 'any',
      foil: 'any',
      noFractured: false,
      synthesised: item.synthesised ? 'yes' : 'any',
      fracturedItem: 'any',
      listed: '',
      currency: '',
    },
    stats: [],
    sockets: { total: socketCount, empty: 0 },
    augCategory: augCategoryOf(item.itemClass),
    candidates: [],
    simQuality: null,
    itemQuality: item.quality ?? 0,
    unmatched: [],
    preset: 'pseudo',
    canBase: false,
  };
  return base;
}

// Mode "unsupported" when the site cannot search the item.
export function createItemPlan(item: ParsedItem, data: PriceDataService, base: PricePlan): PricePlan {
  const rarity = item.rarity;
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;

  const isUnique = rarity === 'Unique';
  // PoE1 maps take the place of PoE2 waystones (same flow: the tier sets the price, mods stay hidden).
  const isWaystone = base.category === 'map';
  const tier = Number(/(\d+)/.exec(prop('Map Tier') ?? '')?.[1]) || null;
  const plan: PricePlan = { ...base };
  if (item.unidentified) {
    plan.filters.byBase = true;
    plan.reason = 'price.r.unidentified';
    if (rarity === 'Unique') plan.candidates = data.uniquesOf(item.base || item.name);
  } else if (isUnique) {
    plan.unique = { name: item.name, type: item.base };
    plan.category = null;
  } else if (rarity === 'Normal') {
    plan.filters.byBase = true;
  }
  if (isWaystone) {
    plan.isWaystone = true;
    // A PoE1 map has its own name (e.g. "Strand Map"): searched by type plus tier.
    const mapName = item.rarity === 'Unique' ? item.base : (item.base || item.name).replace(/^(Blighted |Blight-ravaged )/, '');
    plan.title = tier ? `${item.rarity === 'Unique' ? item.name : mapName} (Tier ${tier})` : item.name || mapName;
    plan.subtitle = '';
    plan.fixedLabel = `${plan.categoryLabel}`;
    if (item.rarity !== 'Unique' && mapName && data.hasType(mapName)) {
      plan.baseType = mapName;
      plan.filters.byBase = true;
    }
  }
  if (isWaystone && tier) {
    plan.filters.tier = { enabled: true, min: tier, max: tier };
    plan.filters.mirrored = 'any';
    plan.filters.sanctified = 'any';
  }
  if (isUnique) {
    plan.foilItem = item.foil || undefined;
    plan.filters.mirrored = 'any';
    plan.filters.sanctified = 'any';
  }
  // Magic jewel: only magic ones enter the comparison.
  if (item.itemClass === 'Jewels' && rarity === 'Magic') plan.filters.rarity = { enabled: true, value: 'magic' };
  // Normal: exact rarity on (only normal accepts a Chance Orb).
  if (rarity === 'Normal' && !isWaystone) plan.filters.rarity.enabled = true;
  plan.canToggleBase = !!plan.baseType && !!plan.category && !isUnique && !isWaystone && !item.unidentified;
  if (isUnique) plan.fixedLabel = plan.baseType ?? '';
  if (!plan.canToggleBase && !plan.fixedLabel) plan.fixedLabel = plan.baseType ?? plan.categoryLabel;
  // "Corrupted" already includes twice corrupted: there is no separate filter.
  plan.filters.corrupted = 'any';
  plan.filters.twiceCorrupted = 'any';

  // No category of its own in the app, but the site sells this base: searches by type (covers any item in the game).
  const typeName = item.base || item.name;
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem && typeName && data.hasType(typeName)) {
    plan.filters.byBase = true;
    plan.baseType = typeName;
    plan.fixedLabel = typeName;
  }
  if (!plan.category && !plan.unique && !plan.filters.byBase && !plan.gem) {
    return { ...plan, mode: 'unsupported', reason: 'price.r.unsupported', reasonArg: item.itemClass || '?' };
  }
  return plan;
}
