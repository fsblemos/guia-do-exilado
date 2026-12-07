'use strict';
// PoE1 fork: only these features are offered for now. The others stay in the code (to keep merging upstream)
// but get no hotkey, no overlay and no menu entry. Keep in sync with renderer/src/web/background/features.ts.
const ENABLED = new Set(['priceCheck', 'stashPrices', 'compare', 'upgrader']);

const featureOn = (id) => ENABLED.has(id);

module.exports = { featureOn, ENABLED };
