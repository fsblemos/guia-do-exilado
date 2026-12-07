// Everything on the renderer side that differs between Path of Exile 1 and 2. This fork targets PoE1.
export const GAME = 'poe1' as const;

// PoE1 trade lives at /trade/search/<league>/<id> (PoE2: /trade2/search/poe2/<league>/<id>).
export const TRADE_PATH = 'trade';
export const TRADE_SEARCH_PREFIX = `https://www.pathofexile.com/${TRADE_PATH}/search/`;
export const TRADE_SEARCH_URL_RE = /^https:\/\/(www\.|br\.)?pathofexile\.com\/trade\/search\//i;

export function tradeSearchUrl(league: string, id: string): string {
  return `${TRADE_SEARCH_PREFIX}${encodeURIComponent(league)}/${id}`;
}

export const NINJA_ECONOMY = 'https://poe.ninja/poe1/economy';
export const POEDB = 'https://poedb.tw/us/';
