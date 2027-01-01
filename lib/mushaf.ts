import { MEDINA_PAGE_STARTS, PAGE_STARTS, type Verse } from '../data/page-map.ts';
import { Surahs } from '../data/surahs.ts';

export const FIRST_PAGE = 0;
export const LAST_PAGE = 604;
export const CUZ_COUNT = 30;

const before = (a: Verse, b: Verse) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

/** Index of the last entry in `starts` that is not after `verse`. */
function lastStart(starts: readonly Verse[], verse: Verse) {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
        const mid = (low + high + 1) >> 1;
        if (before(verse, starts[mid])) high = mid - 1;
        else low = mid;
    }
    return low;
}

export const isPage = (n: number) => Number.isInteger(n) && n >= FIRST_PAGE && n <= LAST_PAGE;
export const clampPage = (n: number) => Math.min(LAST_PAGE, Math.max(FIRST_PAGE, n));
export const pageHref = (page: number) => `/sayfa/${page}/`;

export const pageOfVerse = (sura: number, verse: number) => lastStart(PAGE_STARTS, [sura, verse]);

/** The page of the widely used Medina print on which this page's first verse appears. */
export const medinaPage = (page: number) => lastStart(MEDINA_PAGE_STARTS, PAGE_STARTS[page]) + 1;

/** The page here that holds the first verse of a Medina page. */
export const pageOfMedina = (medina: number) => lastStart(PAGE_STARTS, MEDINA_PAGE_STARTS[medina - 1]);

/** Every cüz is twenty pages in this print; the first also holds Fatiha, the last runs on to 604. */
export const cuzAt = (page: number) => Math.min(CUZ_COUNT, Math.max(1, Math.ceil(page / 20)));
export const cuzStart = (cuz: number) => (cuz === 1 ? 0 : (cuz - 1) * 20 + 1);
export const cuzEnd = (cuz: number) => (cuz === CUZ_COUNT ? LAST_PAGE : cuz * 20);

export const surahAt = (page: number) => Surahs[PAGE_STARTS[page][0] - 1];

export function versesOn(page: number): { from: Verse; to: Verse } {
    const from = PAGE_STARTS[page];
    if (page === LAST_PAGE) return { from, to: [114, 6] };
    const [sura, verse] = PAGE_STARTS[page + 1];
    return { from, to: verse > 1 ? [sura, verse - 1] : [sura - 1, Surahs[sura - 2].verses] };
}

/** "En’âm 28–35" or, across suras, "Nebe 31 – Nâziât 14". */
export function versesLabel(page: number) {
    const { from, to } = versesOn(page);
    const a = Surahs[from[0] - 1].name;
    if (from[0] !== to[0]) return `${a} ${from[1]} – ${Surahs[to[0] - 1].name} ${to[1]}`;
    return from[1] === to[1] ? `${a} ${from[1]}` : `${a} ${from[1]}–${to[1]}`;
}

/** Every sura with a verse on the page, so a page opened for Mâide does not only say "Nisâ". */
export function surahsLabel(page: number) {
    const { from, to } = versesOn(page);
    return Surahs.slice(from[0] - 1, to[0]).map((s) => s.name).join(', ');
}

/** Reads a page out of today's URLs and the ?sayfa= links people already saved. */
export function pageFromPath(path: string): number | null {
    const url = new URL(path, 'https://emushaf.net');
    const query = url.searchParams.get('sayfa');
    if (query && /^\d+$/.test(query) && isPage(Number(query))) return Number(query);
    const [section, id] = url.pathname.split('/').filter(Boolean);
    if (section === 'sayfa' && /^\d+$/.test(id ?? '') && isPage(Number(id))) return Number(id);
    if (section === 'cuz' && Number(id) >= 1 && Number(id) <= CUZ_COUNT) return cuzStart(Number(id));
    if (section === 'sure') return Surahs.find((s) => s.url === id)?.start ?? null;
    return null;
}

/** "439–444", or "604" when both ends are the same. */
export const span = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

/** The names two cüz are better known by. */
export const CUZ_NAMES: Record<number, string> = { 29: 'Tebareke', 30: 'Amme' };

/** Where a sura begins in the Medina print. */
export const medinaStart = (sura: number) => lastStart(MEDINA_PAGE_STARTS, [sura, 1]) + 1;

/** "439–444. sayfalarda, 22–23. cüzde" */
export function whereIs({ start, end }: { start: number; end: number }) {
    return `${span(start, end)}. ${start === end ? 'sayfada' : 'sayfalarda'}, ${span(cuzAt(start), cuzAt(end))}. cüzde`;
}

/** Passages people look for by name rather than by verse. */
export const PASSAGES = [
    { name: 'Âyetü’l-Kürsî', sura: 2, from: 255, to: 255 },
    { name: 'Âmenerrasûlü', sura: 2, from: 285, to: 286 },
    { name: 'Hüvallâhüllezî', sura: 59, from: 22, to: 24 },
].map((p) => ({ ...p, page: pageOfVerse(p.sura, p.from), verses: `${Surahs[p.sura - 1].name} ${span(p.from, p.to)}` }));

export const pageTitle = (page: number) => `Kur’an-ı Kerim ${page}. sayfa: ${versesLabel(page)}`;
