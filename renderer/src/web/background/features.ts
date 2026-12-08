// PoE1 fork: only these features are offered for now (same list as main/src/app/features.cjs).
// The others stay in the code, hidden from menus, settings and hotkeys.
export type FeatureId = 'priceCheck' | 'stashPrices' | 'compare' | 'upgrader' | 'itemInfo';

// itemInfo: only the map check (Capslock on a map).
const ENABLED: ReadonlySet<string> = new Set<FeatureId>(['priceCheck', 'stashPrices', 'compare', 'upgrader', 'itemInfo']);

export const featureOn = (id: string): boolean => ENABLED.has(id);

// Hotkeys that belong to an enabled feature.
export const VISIBLE_HOTKEYS: ReadonlySet<string> = new Set(['omnikey', 'stashPrices', 'pobCompare', 'priceLocked', 'priceCheck']);

// Main menu routes that are shown.
export const VISIBLE_ROUTES: ReadonlySet<string> = new Set(['/upgrader']);

export const HOME_ROUTE = 'upgrader';
