// Usage: npm run test:stash (with the reference clone next to the project, every slot of every tab is compared too)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

// The app imports TypeScript files without extension.
registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith('./') && !path.extname(spec) && ctx.parentURL?.endsWith('.ts') ? next(spec + '.ts', ctx) : next(spec, ctx)),
});
const sl = await import('../renderer/src/web/stash-prices/stash-layout.ts');

const root = path.resolve(import.meta.dirname, '..');
let errors = 0;
let checked = 0;
const ok = (cond, msg) => {
  checked++;
  if (!cond && ++errors <= 30) console.log('ERRO: ' + msg);
};
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

const data = JSON.parse(fs.readFileSync(path.join(root, 'renderer/public/data/stash-tabs.json'), 'utf8'));
const slot = (tab, h, name, opts) => {
  const s = sl.layoutTab(data.tabs[tab], h, opts).slots.find((x) => x.name === name);
  return s ? [s.x, s.y, s.size] : null;
};

// PoE1 (Exile-UI's PoE1 branch). currency1: box h//24, gap Round(h/90). 1440p: box 60, gap 16.
same(slot('currency1', 1440, 'scroll fragment'), [83, 248, 60], '1440p fragmento de pergaminho (84/1440 com 10 casas x 1440 = 83,99…)');
same(slot('currency1', 1440, 'scroll of wisdom'), [159, 248, 60], '1440p segue a linha (83 + 60 + 16)');
same(slot('currency1', 1440, 'portal scroll'), [235, 248, 60], '1440p terceiro da linha');
// 1080p: box 45, gap Round(12) = 12; y = Floor(186).
same(slot('currency1', 1080, 'scroll fragment'), [62, 186, 45], '1080p fragmento de pergaminho (62,99…)');
same(slot('currency1', 1080, 'scroll of wisdom'), [119, 186, 45], '1080p segue a linha (62 + 45 + 12)');
// Folder: +47 reference pixels on y, x unchanged.
same(slot('currency1', 1080, 'scroll fragment', { inFolder: true }), [62, 221, 45], '1080p aba em pasta (Floor 221,25)');
// Essences: fixed 4 px gap at any size.
same(slot('essences', 1080, 'deafening essence of greed'), [45, 157, 45], '1080p essência (Floor 45 e 157,5)');
same(slot('essences', 1080, 'shrieking essence of greed'), [94, 157, 45], '1080p essência segue a linha (45 + 45 + 4)');
same(slot('essences', 2160, 'shrieking essence of greed'), [184, 315, 90], '2160p o espaço continua 4 px (90 + 90 + 4)');
same(slot('currency1', 1080, 'scroll of wisdom', { offsetX: 3, offsetY: -2 }), [122, 184, 45], 'ajuste fino');
// Sub-tab buttons: h/36 tall, 4.5x wide on currency tabs; 19h/720 tall, 4x wide on the others.
const btn = sl.layoutTab(data.tabs.currency1, 1080).buttons;
same(btn.map((b) => [b.tab, b.x, b.y, b.w, b.h]), [['currency1', 94, 139, 135, 30], ['currency2', 263, 139, 135, 30], ['currency3', 435, 139, 135, 30]], '1080p botões das sub-abas de moedas');
const fbtn = sl.layoutTab(data.tabs.fragments, 1080).buttons;
same(fbtn.map((b) => [b.tab, b.w, b.h]), [['fragments', 116, 29], ['threads', 116, 29]], '1080p botões de fragmentos (Round(28,5) = 29, 4x de largura)');

const tabs = sl.tabIds(data);
same(tabs.length, 10, 'abas do Exile-UI (PoE1)');
for (const id of tabs) {
  const t = data.tabs[id];
  ok(t.slots.length > 0, `${id}: sem slots`);
  ok(t.slots[0].x && t.slots[0].y, `${id}: primeiro slot sem x/y`);
  ok(t.slots.every((s) => s.ninjaId === '' || /^[a-z0-9-]+$/.test(s.ninjaId)), `${id}: id do poe.ninja estranho`);
  ok(t.types.length > 0, `${id}: sem tipo do poe.ninja`);
  for (const h of [1080, 1440, 2160]) {
    const placed = sl.layoutTab(t, h).slots;
    ok(placed.every((s) => s.x >= 0 && s.y >= 0 && s.x + s.size <= Math.floor((h * 37) / 60) + s.size && s.y + s.size <= h), `${id} ${h}p: slot fora do baú`);
  }
}
same(sl.validTab(data, 'nada'), 'currency1', 'aba que sumiu volta para a primeira');
same(sl.validTab(data, 'essences'), 'essences', 'aba que existe');

// EXILE_UI=<folder>, or the reference folder next to the project.
const findExileUi = () => {
  if (process.env.EXILE_UI) return process.env.EXILE_UI;
  for (let dir = root; ; dir = path.dirname(dir)) {
    const p = path.join(dir, '_referencia', 'Exile-UI');
    if (fs.existsSync(p)) return p;
    if (path.dirname(dir) === dir) return '';
  }
};
const rawFile = path.join(findExileUi(), 'data', 'global', '[stash-ninja] tabs.json');
if (fs.existsSync(rawFile)) {
  const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
  const r = (a, b) => (h) => Math.round((h * a) / b);
  const TABS = { delve: [20, r(1, 80)], essences: [24, () => 4], fragments: [24, r(1, 72)], threads: [20, r(1, 72)], currency1: [24, r(1, 90)], currency2: [24, r(1, 90)], currency3: [24, r(1, 90)], blight: [24, r(1, 60)], delirium: [20, r(1, 72)], ultimatum: [20, r(1, 90)] };
  let compared = 0;
  for (const h of [720, 1080, 1200, 1440, 1600, 2160]) {
    for (const folder of [false, true]) {
      for (const [tab, list] of Object.entries(raw)) {
        const [div, gapOf] = TABS[tab];
        const dBox = Math.floor(h / div);
        const gap = gapOf(h);
        const expect = new Map();
        let xC = 0;
        let yC = 0;
        // Same walk as Exile-UI's Init_stash: "prime" steps by h/12; names are matched by position (Exile-UI keeps short names).
        const order = [];
        for (const a of list) {
          const prime = /prime/i.test(String(a[2]));
          xC = Number(a[0]) ? Math.floor(Number((Number(a[0]) / 1440).toFixed(10)) * h) : xC + (prime ? h / 12 : dBox) + gap;
          yC = Number(a[1]) ? Math.floor(((Number(a[1]) + (folder ? 47 : 0)) / 1440) * h) : yC;
          if (!String(a[2]).startsWith('tab_')) order.push([xC, yC]);
        }
        const placedSlots = sl.layoutTab(data.tabs[tab], h, { inFolder: folder }).slots;
        data.tabs[tab].slots.forEach((def, i) => expect.set(def.name, order[i]));
        const got = new Map(placedSlots.map((s) => [s.name, [s.x, s.y]]));
        same(got.size, expect.size, `${tab} ${h}p: número de slots`);
        for (const [name, xy] of expect) {
          compared++;
          same(got.get(name), xy, `${tab} ${h}p${folder ? ' pasta' : ''}: ${name}`);
        }
      }
    }
  }
  console.log(`(comparado com o Exile-UI: ${compared} posições)`);
} else console.log('(Exile-UI não encontrado em _referencia: só as posições escritas à mão)');

const rates = { exalted: 400, chaos: 30 };
same(sl.formatPrice(1.5, rates, 'exalted', 'pt-BR'), { n: '1,5', unit: 'div' }, 'a partir de 0,8 div em Divine');
same(sl.formatPrice(0.8, rates, 'exalted', 'en-US'), { n: '0.8', unit: 'div' }, 'limite de 0,8 div');
same(sl.formatPrice(0.05, rates, 'exalted', 'en-US'), { n: '20', unit: 'ex' }, 'abaixo em exalted');
same(sl.formatPrice(0.05, rates, 'chaos', 'en-US'), { n: '1.5', unit: 'c' }, 'abaixo em chaos');
same(sl.formatPrice(0.0001, rates, 'exalted', 'en-US'), { n: '0.04', unit: 'ex' }, 'valor pequeno com 2 casas');
same(sl.formatPrice(0.00001, rates, 'exalted', 'en-US'), { n: '0.004', unit: 'ex' }, 'abaixo de 0,01 não vira 0');
same(sl.formatPrice(0.0000123, rates, 'exalted', 'pt-BR'), { n: '0,0049', unit: 'ex' }, 'abaixo de 0,01 com 2 dígitos');
same(sl.formatPrice(0.1, {},'exalted', 'en-US'), { n: '0.1', unit: 'div' }, 'sem câmbio fica em Divine');
same(sl.formatPrice(25000, rates, 'exalted', 'en-US'), { n: '25k', unit: 'div' }, 'número grande encurtado');
ok(sl.passesMin(0.01, rates, 'exalted', 1), '4 ex passa do mínimo 1');
ok(!sl.passesMin(0.001, rates, 'exalted', 1), '0,4 ex não passa do mínimo 1');
ok(sl.passesMin(0.001, rates, 'exalted', 0), 'sem mínimo mostra tudo com preço');
ok(!sl.passesMin(0, rates, 'exalted', 0), 'sem preço não aparece');
same([...sl.bestIds([{ id: 'a', div: 1 }, { id: 'b', div: 3 }, { id: 'c', div: 2 }, { id: 'd', div: 3 }, { id: 'e', div: 0 }])], ['b', 'd', 'c'], 'os 3 mais caros, empate na ordem do baú');

console.log(errors ? `\n${errors} erro(s) em ${checked} checagens` : `ok: ${checked} checagens`);
process.exit(errors ? 1 : 0);
