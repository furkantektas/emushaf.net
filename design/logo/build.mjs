// Builds every logo file, the site's icons in public/ and both sheets. Run from anywhere: node design/logo/build.mjs
// The sheets become PNGs when Google Chrome is installed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mark, parts, star, svg } from './star.mjs';
const here = (p) => new URL(p, import.meta.url);
const json = (p) => JSON.parse(readFileSync(here(p), 'utf8'));
const colours = json('./colours.json'), word = json('./wordmark.json');
const INK = '#141a45', PAPER = '#fdf6e0';
for (const d of ['marks', 'tiles', 'lockups', 'small']) mkdirSync(here(d), { recursive: true });
const save = (p, s) => writeFileSync(here(p), s);

const tiny = { body: star(8, 6, 8), line: star(8, 4, 5.5), field: star(8, 3, 4.3), heart: star(8, 2, 2.8), under: star(8, 2, 2.8) };
// 32 px: one unit is one pixel, so every straight edge lands on the grid.
const px32 = { body: star(16, 11), line: star(16, 8), field: star(16, 7), heart: star(16, 4), under: star(16, 4) };
const paint = (c) => ({ body: c.body, heart: c.heart === c.ground ? null : c.heart, line: c.line === c.ground ? null : c.line });
const ground = (c, n = 100) => `<path fill="${c.ground}" d="M0 0H${n}V${n}H0Z"/>`;
const tile = (c, r = .64) => svg(ground(c) + `<g transform="translate(${50 - 50 * r} ${50 - 50 * r}) scale(${r})">${mark(paint(c))}</g>`);

const [x0, y0, x1, y1] = word.box;
const textOn = (c) => ({ 'lapis-altin': INK, kagit: INK, 'lapis-zemin': PAPER, gece: PAPER })[c.id] ?? c.body;
/** Mark and name. `k` scales the 1000-unit wordmark. */
function lockup(c, stacked) {
  const m = mark(paint(c)), fill = textOn(c), W = x1 - x0;
  const cap = -y0; // ascender height above the baseline
  const k = stacked ? .038 : .066, w = W * k;
  const box = stacked ? [Math.max(100, w), 100 + 18 + cap * k + 1] : [100 + 20 + w, 100];
  const tx = stacked ? (box[0] - w) / 2 : 120, ty = stacked ? 118 + cap * k : 50 + cap * k / 2;
  const mx = stacked ? (box[0] - 100) / 2 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box[0].toFixed(1)} ${box[1].toFixed(1)}"><g transform="translate(${mx.toFixed(2)} 0)">${m}</g><path fill="${fill}" transform="translate(${(tx - x0 * k).toFixed(2)} ${ty.toFixed(2)}) scale(${k})" d="${word.d}"/></svg>\n`;
}
for (const c of colours) {
  save(`marks/${c.id}.svg`, svg(mark(paint(c)))); save(`tiles/${c.id}.svg`, tile(c));
  if (c.group === 'core' || c.group === 'one-colour') {
    save(`lockups/${c.id}.svg`, lockup(c)); save(`lockups/${c.id}-stacked.svg`, lockup(c, true));
    save(`small/${c.id}-16.svg`, svg(mark(paint(c), tiny), 16)); save(`small/${c.id}-32.svg`, svg(mark(paint(c), px32), 32));
  }
}
const by = Object.fromEntries(colours.map((c) => [c.id, c]));
const M = (id) => svg(mark(paint(by[id]))), cell = (id, cls, inner) => `<section class="${cls}" style="background:${by[id].ground}">${inner}</section>`;
const css = `*{box-sizing:border-box;margin:0}body{width:1400px;background:${PAPER};color:${INK};font:15px/1.4 system-ui,sans-serif}svg{display:block;width:100%;height:100%}main{display:grid;grid-template-columns:repeat(12,1fr)}section{display:grid;place-items:center;position:relative}i{display:block}.w{grid-column:span 12;height:680px}.h{grid-column:span 6;height:340px}.t{grid-column:span 4;height:300px}.q{grid-column:span 3;height:300px}.lk{width:430px}.st{width:150px}.lk svg,.st svg{height:auto}
.tab{display:flex;align-items:center;gap:9px;background:#fff;border-radius:10px 10px 0 0;padding:10px 60px 10px 14px;font-size:13px;box-shadow:0 1px 6px #0002}.tab i{width:16px;height:16px}.app{width:150px;height:150px;border-radius:34px;overflow:hidden;box-shadow:0 10px 28px #0003}
header{padding:56px 56px 8px}h2{font-size:22px;padding:34px 56px 16px}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding:0 56px}.g b{display:block;margin-top:10px}.g small{opacity:.65}.c{aspect-ratio:1;border-radius:14px;overflow:hidden}`;
const page = (title, body) => `<!doctype html><html lang="tr"><meta charset="utf-8"><title>${title}</title><style>${css}</style>${body}</html>`;
save('sheet.html', page('eMushaf: Sekiz', `<main>${cell('lapis-altin', 'w', `<i style="width:470px;height:470px">${M('lapis-altin')}</i>`)}
${['lapis-zemin', 'kagit', 'gece', 'yaldiz'].map((id) => cell(id, 'h', `<i class="lk">${lockup(by[id])}</i>`)).join('')}
${cell('murekkep', 't', `<i class="st">${lockup(by.murekkep, true)}</i>`)}<section class="t" style="background:#e9e4d3"><i class="app">${tile(by['lapis-zemin'], .7)}</i></section>${cell('tek-lapis', 't', `<i class="st">${lockup(by['tek-lapis'], true)}</i>`)}
<section class="h" style="background:#dfe3ea"><div class="tab"><i>${svg(mark(paint(by['lapis-altin']), tiny), 16)}</i>Kur’an-ı Kerim oku | eMushaf</div></section>
${cell('ramazan', 'h', `<i style="width:210px;height:210px">${M('ramazan')}</i>`)}</main>`));
const names = { core: 'Ana renkler', 'one-colour': 'Tek renk', tonal: 'Ton sür ton', family: 'Renk ailesi' };
save('colours.html', page('eMushaf: Sekiz, renkler', Object.entries(names).map(([g, n]) => `<h2>${n}</h2><div class="g" style="grid-template-columns:repeat(${{ tonal: 5, family: 7 }[g] ?? 4},1fr)">${colours.filter((c) => c.group === g).map((c) => `<div><div class="c">${tile(c, .66)}</div><b>${c.name}</b><small>${c.use}</small></div>`).join('')}</div>`).join('') + '<style>body{background:#e8e8e6}</style><div style="height:56px"></div>'));

// The site's icons. Small sizes use the drawings made for the pixel grid; browsers pick the night colours on a dark tab bar.
const sharp = createRequire(createRequire(here('../../package.json')).resolve('next/package.json'))('sharp');
const site = (p) => fileURLToPath(here(`../../public/${p}`));
const png = (s, size) => sharp(Buffer.from(s), { density: 72 * size / Number(s.match(/viewBox="0 0 (\d+)/)[1]) }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
const { body, heart } = by['lapis-altin'], night = by.gece;
writeFileSync(site('favicon.svg'), svg(`<style>.b{fill:${body}}.h{fill:${heart}}@media(prefers-color-scheme:dark){.b{fill:${night.body}}.h{fill:${night.heart}}}</style>` +
  mark({ body: 'B', heart: 'H' }, tiny).replace('fill="B"', 'class="b"').replace('fill="H"', 'class="h"'), 16));
writeFileSync(site('favicon-96x96.png'), await png(svg(mark({ body, heart })), 96));
const ico = await Promise.all([[16, svg(mark({ body, heart }, tiny), 16)], [32, svg(mark({ body, heart }, px32), 32)], [48, svg(mark({ body, heart }))]].map(async ([n, s]) => [n, await png(s, n)]));
const head = Buffer.alloc(6 + 16 * ico.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
ico.reduce((at, [n, data], i) => {
  const o = 6 + 16 * i;
  head[o] = head[o + 1] = n; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(at, o + 12);
  return at + data.length;
}, head.length);
writeFileSync(site('favicon.ico'), Buffer.concat([head, ...ico.map(([, d]) => d)]));
// Full-bleed squares: phones cut their own corners. The star stays inside the safe circle of maskable icons.
writeFileSync(site('apple-touch-icon.png'), await png(tile(by['lapis-zemin'], .74), 180));
for (const n of [192, 512]) writeFileSync(site(`web-app-manifest-${n}x${n}.png`), await png(tile(by['lapis-zemin'], .7), n));

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(join(tmpdir(), 'logo-'));
try {
  for (const [name, height] of [['sheet', 2000], ['colours', 1930]]) execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1.5', `--user-data-dir=${profile}`, `--window-size=1400,${height}`, `--screenshot=${fileURLToPath(here(`${name}.png`))}`, here(`${name}.html`).href], { stdio: 'ignore', timeout: 60000 });
} finally { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
