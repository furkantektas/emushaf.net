// Draws the link previews in public/paylas: one for the site, one per sura and one per cüz.
// Run by hand after changing a name, a page number or the design: node scripts/share-images.mjs
// Needs Google Chrome (or CHROME=/path/to/it) and a connection for the fonts. The scans are never used here.
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Surahs } from '../data/surahs.ts';
import { mark, svg } from '../design/logo/star.mjs';
import { CUZ_COUNT, CUZ_NAMES, cuzAt, cuzEnd, cuzStart, span, versesLabel } from '../lib/mushaf.ts';

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [W, H, PER_SHEET] = [1200, 630, 10];

const cards = [
    { file: 'emushaf', look: 'lapis', title: 'Kur’an-ı Kerim', facts: '114 sure, 30 cüz, 605 sayfa' },
    ...Surahs.map((s) => ({
        file: `sure-${s.url}`, look: { 'Mekkî': 'mekki', 'Medenî': 'medeni' }[s.revealed] ?? 'lapis', name: s.order, title: `${s.name} Suresi`,
        facts: `${s.revealed}, ${s.verses} ayet, sayfa ${span(s.start, s.end)}, ${span(cuzAt(s.start), cuzAt(s.end))}. cüz`,
    })),
    ...Array.from({ length: CUZ_COUNT }, (_, i) => i + 1).map((c) => ({
        file: `cuz-${c}`, look: 'lapis', number: c, title: `${c}. Cüz${CUZ_NAMES[c] ? ` (${CUZ_NAMES[c]})` : ''}`,
        facts: `Sayfa ${span(cuzStart(c), cuzEnd(c))}, ${versesLabel(cuzStart(c))} ile başlar`,
    })),
];

const names = readFileSync('app/sura-font.css', 'utf8').replace(/url\('(.+?)'\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join('app', file)).toString('base64')})`);
// Colours from design/logo/colours.json: the Kaaba's cover for Mekkî suras, the green dome for Medenî ones, lapis for the rest.
const LOOKS = {
    lapis: { ground: '#1f2f9e', tone: '#26379f', ink: '#fdf6e0', art: '#f0cf7a', star: { body: '#fdf6e0', heart: '#b37d10' } },
    mekki: { ground: '#111111', tone: '#1b1a17', ink: '#fdf6e0', art: '#d9ab4f', star: { body: '#d9ab4f' } },
    medeni: { ground: '#0c3d2c', tone: '#124533', ink: '#fdf6e0', art: '#f0cf7a', star: { body: '#fdf6e0', heart: '#0f6b4a' } },
};
const art = (c) => c.number ? `<div class="number">${c.number}</div>` : c.name ? `<div class="big">${String.fromCodePoint(0xe000 + c.name)}</div>` : `<div class="star">${svg(mark(LOOKS[c.look].star))}</div>`;
const card = (c) => {
    const l = LOOKS[c.look];
    return `<div class="card" style="background:${l.ground};color:${l.ink};--art:${l.art}"><div class="back">${svg(mark({ body: l.tone }))}</div>${art(c)}<h1>${c.title}</h1><p>${c.facts}</p><b>${c.name || c.number ? svg(mark(l.star)) : ''}${c.name || c.number ? 'eMushaf' : 'emushaf.net'}</b></div>`;
};

const html = (sheet) => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Commissioner:FLAR,wght@100,500..700&display=block">
<style>
${names}
*{margin:0;box-sizing:border-box}
body{width:${W}px;font-family:Commissioner,sans-serif}
svg{display:block;width:100%;height:100%}
.card{position:relative;width:${W}px;height:${H}px;padding-bottom:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden}
.big,.number,.star,h1,p{position:relative}
.back{position:absolute;width:1180px;height:1180px;left:10px;top:-275px}
.big,.number,.star{height:270px;color:var(--art)}
.big{font:250px/1 'Sure Adlari';display:grid;place-items:center}
.number{font:700 220px/270px Commissioner;font-variation-settings:'FLAR' 100}
.star{width:250px;height:250px;margin-bottom:20px}
h1{font-size:68px;line-height:1.15;font-weight:700;font-variation-settings:'FLAR' 100;letter-spacing:-.02em}
p{margin-top:12px;font-size:32px;font-weight:500;opacity:.82}
b{position:absolute;left:0;right:0;bottom:34px;display:flex;align-items:center;justify-content:center;gap:12px;font-size:30px;font-variation-settings:'FLAR' 100}
b svg{width:44px;height:44px}
</style>${sheet.map(card).join('')}`;

mkdirSync('public/paylas', { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'paylas-'));
const sheets = Array.from({ length: Math.ceil(cards.length / PER_SHEET) }, (_, i) => cards.slice(i * PER_SHEET, (i + 1) * PER_SHEET));

async function draw(sheet, n) {
    const [page, shot] = [join(dir, `${n}.html`), join(dir, `${n}.png`)];
    writeFileSync(page, html(sheet));
    await promisify(execFile)(CHROME, [
        '--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--virtual-time-budget=10000', `--user-data-dir=${join(dir, `profile-${n}`)}`,
        `--window-size=${W},${H * sheet.length}`, `--screenshot=${shot}`, `file://${page}`,
    ], { timeout: 60000 });
    await Promise.all(sheet.map((c, i) =>
        sharp(shot).extract({ left: 0, top: i * H, width: W, height: H }).png({ palette: true, colours: 48, effort: 8 }).toFile(`public/paylas/${c.file}.png`)));
}

try {
    for (let i = 0; i < sheets.length; i += 3) await Promise.all(sheets.slice(i, i + 3).map((sheet, j) => draw(sheet, i + j)));
    console.log(`${cards.length} images in public/paylas`);
} finally {
    rmSync(dir, { recursive: true, force: true });
}
