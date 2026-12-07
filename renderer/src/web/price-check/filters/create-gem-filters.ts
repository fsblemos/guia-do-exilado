import type { PricePlan } from './interfaces';
import { SPECIAL_SUPPORT } from './item-classes';
import { nf } from './util';
import type { ParsedItem } from '../../../parser/item-parser';

export function createGemPlan(item: ParsedItem, base: PricePlan): PricePlan {
  const prop = (label: string) => item.properties.find((p) => p.label === label)?.value;
  const cls = item.itemClass.replace(/s$/, '');
    const lvl = Number(/^(\d+)/.exec(prop('Level') ?? '')?.[1]) || null;
    return {
      ...base,
      gem: item.name,
      fixedLabel: cls,
      baseType: null,
      subtitle: '',
      subtitleLevel: lvl ?? undefined,
      // Level only counts from 19 up (3 on special supports) and quality from 16.
      // PoE1: level counts from 20 (3 on special supports, 5 on Awakened ones) and quality from 16; corruption changes the price.
      filters: {
        ...base.filters,
        sockets: nf(null),
        links: nf(null),
        gemSockets: nf(null),
        gemLevel: nf(lvl, !!lvl && lvl >= (SPECIAL_SUPPORT.has(item.name) ? 3 : /^Awakened /.test(item.name) ? 5 : 20)),
        quality: nf(item.quality, !!item.quality && item.quality >= 16),
        corrupted: item.corrupted ? 'yes' : 'no',
        mirrored: 'any',
        sanctified: 'any',
      },
    };
}
