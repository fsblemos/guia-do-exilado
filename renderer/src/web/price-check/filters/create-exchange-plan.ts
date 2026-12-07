// Returns null for items not sold on the exchange market.
import type { PricePlan } from './interfaces';
import type { ParsedItem } from '../../../parser/item-parser';
import type { PriceDataService } from '../trade/price-data.service';

export function createExchangePlan(item: ParsedItem, data: PriceDataService, base: PricePlan): PricePlan | null {
  const rarity = item.rarity;
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;
  const stack = /^(\d+)/.exec(prop('Stack Size') ?? '')?.[1];

  const cur = (item.name && data.currency(item.name)) || (item.base && data.currency(item.base)) || undefined;
  // PoE1 stackables sold on the bulk exchange (currency, fragments, scarabs, oils, essences, fossils, cards...).
  const stackable = !!stack || rarity === 'Currency' || rarity === 'Divination Card' || /Stackable Currency|Map Fragments|Divination Cards|Incubators|Delve|Scarab|Omen|Tattoo|Runegraft|Memor|Embers|Astrolabe|Coffin|Allflame/i.test(item.itemClass);
  // Maps, gems and uniques have their own search (tier, level, quality, rolls).
  if (cur && stackable && rarity !== 'Gem' && rarity !== 'Unique' && !/Gems$|^Maps$/.test(item.itemClass)) {
    return { ...base, mode: 'bulk', title: cur.text, subtitle: stack ? `x${stack}` : '', bulk: { id: cur.id, text: cur.text, image: cur.image, group: cur.group, stack: Number(stack) || 1 } };
  }
  return null;
}
