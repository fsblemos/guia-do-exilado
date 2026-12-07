// PoE1 "Item Class" -> trade category (same ids as Awakened PoE Trade's CATEGORY_TO_TRADE_ID).
export const CLASS_TO_CATEGORY: Record<string, string> = {
  Helmets: 'armour.helmet',
  'Body Armours': 'armour.chest',
  Gloves: 'armour.gloves',
  Boots: 'armour.boots',
  Shields: 'armour.shield',
  Quivers: 'armour.quiver',
  Amulets: 'accessory.amulet',
  Rings: 'accessory.ring',
  Belts: 'accessory.belt',
  Trinkets: 'accessory.trinket',
  Wands: 'weapon.wand',
  Sceptres: 'weapon.sceptre',
  Staves: 'weapon.staff',
  Warstaves: 'weapon.warstaff',
  Bows: 'weapon.bow',
  'One Hand Maces': 'weapon.onemace',
  'Two Hand Maces': 'weapon.twomace',
  Daggers: 'weapon.dagger',
  'Rune Daggers': 'weapon.runedagger',
  Claws: 'weapon.claw',
  'One Hand Swords': 'weapon.onesword',
  'Thrusting One Hand Swords': 'weapon.onesword',
  'Two Hand Swords': 'weapon.twosword',
  'One Hand Axes': 'weapon.oneaxe',
  'Two Hand Axes': 'weapon.twoaxe',
  'Fishing Rods': 'weapon.rod',
  Jewels: 'jewel',
  'Abyss Jewels': 'jewel.abyss',
  'Cluster Jewels': 'jewel.cluster',
  'Life Flasks': 'flask',
  'Mana Flasks': 'flask',
  'Hybrid Flasks': 'flask',
  'Utility Flasks': 'flask',
  Tinctures: 'tincture',
  Charms: 'azmeri.charm',
  Maps: 'map',
  'Sanctum Relics': 'sanctum.relic',
  Relics: 'sanctum.relic',
  Grafts: 'graft',
  Idols: 'idol',
  'Heist Blueprints': 'heistmission.blueprint',
  'Heist Contracts': 'heistmission.contract',
  'Heist Tools': 'heistequipment.heisttool',
  'Heist Brooches': 'heistequipment.heistreward',
  'Heist Gear': 'heistequipment.heistweapon',
  'Heist Cloaks': 'heistequipment.heistutility',
  'Skill Gems': 'gem.activegem',
  'Support Gems': 'gem.supportgem',
};

// Cluster jewels come as "Jewels" in the item text; the base tells them apart.
export function categoryOf(itemClass: string, base: string): string | null {
  if (/Cluster Jewel$/.test(base)) return 'jewel.cluster';
  return CLASS_TO_CATEGORY[itemClass] ?? null;
}

// Equipment whose defences / physical damage scale with quality.
export const AUG_CLASSES = new Set([
  'Helmets',
  'Body Armours',
  'Gloves',
  'Boots',
  'Shields',
  'Wands',
  'Sceptres',
  'Staves',
  'Warstaves',
  'Bows',
  'One Hand Maces',
  'Two Hand Maces',
  'Daggers',
  'Rune Daggers',
  'Claws',
  'One Hand Swords',
  'Thrusting One Hand Swords',
  'Two Hand Swords',
  'One Hand Axes',
  'Two Hand Axes',
]);
// PoE1 has no rune sockets: the rune editor never opens.
export function augCategoryOf(itemClass: string): string | null {
  void itemClass;
  return null;
}

// Supports where the level weighs a lot on the price.
export const SPECIAL_SUPPORT = new Set(['Empower Support', 'Enlighten Support', 'Enhance Support', 'Awakened Empower Support', 'Awakened Enlighten Support', 'Awakened Enhance Support']);

export const PDPS_CLASSES = new Set([
  'One Hand Axes',
  'Two Hand Axes',
  'One Hand Swords',
  'Thrusting One Hand Swords',
  'Two Hand Swords',
  'One Hand Maces',
  'Two Hand Maces',
  'Bows',
  'Claws',
  'Daggers',
  'Warstaves',
]);

// The minimum cannot be rounded to an integer.
export const DECIMAL_PROPS = new Set(['aps', 'crit', 'reload_time']);

// PoE1: sockets are not "exceptional" by count; links are what matters (see createBasePlan).
export function baseRuneSockets(itemClass: string): number {
  void itemClass;
  return 0;
}

// Most sockets a base can have (6 on two-handers and body armours, 4 on gloves/boots/helmets, 3 on one-handers and shields).
export function maxSockets(itemClass: string): number {
  if (/^(Body Armours|Two Hand Axes|Two Hand Maces|Two Hand Swords|Bows|Staves|Warstaves)$/.test(itemClass)) return 6;
  if (/^(Helmets|Gloves|Boots)$/.test(itemClass)) return 4;
  if (/^(Shields|One Hand Axes|One Hand Maces|One Hand Swords|Thrusting One Hand Swords|Claws|Daggers|Rune Daggers|Wands|Sceptres)$/.test(itemClass)) return 3;
  return 0;
}

// PoE1: the top tiers of most mods need item level 84-86; above 86 nothing changes.
export function ilvlCap(itemClass: string): number {
  return /Jewels$/.test(itemClass) ? 84 : 86;
}

// The game writes the class sometimes in plural, sometimes singular.
export function canonicalClass(cls: string): string {
  const c = cls.trim();
  if (CLASS_TO_CATEGORY[c] || AUG_CLASSES.has(c)) return c;
  for (const t of [c + 's', c.replace(/s$/, ''), c.replace(/y$/, 'ies')])
    if (CLASS_TO_CATEGORY[t] || AUG_CLASSES.has(t)) return t;
  return c;
}
