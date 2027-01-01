import { Surahs } from '../data/surahs.ts';
import { CUZ_COUNT, cuzStart, isPage, pageOfMedina, pageOfVerse, versesLabel } from './mushaf.ts';

export type Result = { id: string; title: string; detail: string; page: number; sura?: { order: number; arabic: string } };

/** Turkish-friendly folding: "Âl-i İmrân", "ali imran" and "aliimran" all meet in the middle. */
export const fold = (text: string) =>
    text
        .toLocaleLowerCase('tr')
        .replace(/ı/g, 'i')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');

const PASSAGES = [
    { name: 'Âyetel Kürsî', keys: ['ayetelkursi', 'ayetulkursi', 'kursi'], sura: 2, verse: 255 },
    { name: 'Âmenerrasûlü', keys: ['amenerrasulu'], sura: 2, verse: 285 },
    { name: 'Hüvallâhüllezî', keys: ['huvallahullezi', 'levenzelna'], sura: 59, verse: 21 },
];

const index = Surahs.map((surah) => ({
    surah,
    keys: [fold(surah.name), surah.url, ...(surah.alias ? [fold(surah.alias)] : [])],
}));

/** True when the words differ by at most one typed, missing or swapped letter. */
function nearly(a: string, b: string) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return (
        a.slice(i + 1) === b.slice(i + 1) ||
        a.slice(i) === b.slice(i + 1) ||
        a.slice(i + 1) === b.slice(i) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    );
}

function findSurahs(key: string) {
    if (!key) return [];
    const rank = (keys: string[]) => {
        if (keys.includes(key)) return 0;
        if (keys.some((k) => k.startsWith(key))) return 1;
        if (key.length > 2 && keys.some((k) => k.includes(key))) return 2;
        if (key.length > 3 && keys.some((k) => nearly(k, key) || nearly(k.slice(0, key.length), key))) return 3;
        return 9;
    };
    return index
        .map(({ surah, keys }) => ({ surah, score: rank(keys) }))
        .filter((r) => r.score < 9)
        .sort((a, b) => a.score - b.score)
        .map((r) => r.surah);
}

const surahResult = (s: (typeof Surahs)[number]): Result => ({
    id: `sure-${s.order}`,
    title: s.alias ? `${s.name} (${s.alias})` : s.name,
    detail: `${s.order}. sure · sayfa ${s.start}`,
    page: s.start,
    sura: { order: s.order, arabic: s.arabic },
});
const pageResult = (n: number): Result => ({ id: `sayfa-${n}`, title: `Sayfa ${n}`, detail: versesLabel(n), page: n });
const cuzResult = (n: number): Result => ({
    id: `cuz-${n}`,
    title: `${n}. cüz`,
    detail: `Sayfa ${cuzStart(n)}`,
    page: cuzStart(n),
});
const medinaResult = (n: number): Result => {
    const page = pageOfMedina(n);
    return { id: `medine-${n}`, title: `Medine baskısı ${n}`, detail: `Burada sayfa ${page} · ${versesLabel(page)}`, page };
};
const verseResult = (s: (typeof Surahs)[number], verse: number): Result => {
    const page = pageOfVerse(s.order, verse);
    return { id: `ayet-${s.order}-${verse}`, title: `${s.name} ${verse}. ayet`, detail: `Sayfa ${page}`, page };
};

const verse = (sura: number, n: number) => {
    const surah = Surahs[sura - 1];
    return surah && n >= 1 && n <= surah.verses ? [verseResult(surah, n)] : [];
};

const NAMED_CUZ: Record<string, number> = { amme: 30, tebareke: 29 };

/** True for "sayfa" or "cüz" on their own: a search that has only just begun. */
export const needsNumber = (query: string) => /^(sayfa(si)?|cuzu?|sure(si)?|ayeti?|medine)$/.test(fold(query));

const isCuz = (n: number) => n >= 1 && n <= CUZ_COUNT;
const isMedina = (n: number) => n >= 1 && n <= 604;

export function search(input: string): Result[] {
    const query = input.trim();
    if (!query) return [];

    const reference = query.match(/^(\d{1,3})\s*[-–:/.,\s]\s*(\d{1,3})$/);
    if (reference) return verse(Number(reference[1]), Number(reference[2]));

    if (/^\d+$/.test(query)) {
        const n = Number(query);
        return [
            ...(isPage(n) ? [pageResult(n)] : []),
            ...(isCuz(n) ? [cuzResult(n)] : []),
            ...(n >= 1 && n <= 114 ? [surahResult(Surahs[n - 1])] : []),
            ...(isMedina(n) ? [medinaResult(n)] : []),
        ];
    }

    const [n, second] = (query.match(/\d+/g) ?? []).map(Number);
    const words = fold(query.replace(/\d+/g, ' '));
    if (n !== undefined) {
        if (/^(sayfa(si|yi|ya)?|sf|syf|s)$/.test(words)) return isPage(n) ? [pageResult(n)] : [];
        if (/^cuz[ue]?$/.test(words)) return isCuz(n) ? [cuzResult(n)] : [];
        if (words.startsWith('medi')) return isMedina(n) ? [medinaResult(n)] : [];
        // "36. suresi", "2. sure 255. ayet"
        if (/^sure(si|sinin)?(ayeti?)?$/.test(words)) {
            if (second !== undefined) return verse(n, second);
            return Surahs[n - 1] ? [surahResult(Surahs[n - 1])] : [];
        }
        const name = words.replace(/^sure/, '').replace(/(suresinin|suresi|sure)?(ayeti?)?$/, '');
        // In "bakara 2:255" the first number is the sura's own; in "kehf 1-10" it is the verse.
        return findSurahs(name)
            .map((s) => ({ s, at: second !== undefined && n === s.order ? second : n }))
            .filter(({ s, at }) => at >= 1 && at <= s.verses)
            .slice(0, 4)
            .map(({ s, at }) => verseResult(s, at));
    }

    if (needsNumber(query)) return [];
    const called = words.match(/^(.+)cuzu?$/);
    if (called && called[1] in NAMED_CUZ) return [cuzResult(NAMED_CUZ[called[1]])];

    const name = words.length > 6 ? words.replace(/^sure/, '').replace(/(suresi|sure)$/, '') : words;
    const passages = name.length > 2 ? PASSAGES.filter((p) => p.keys.some((k) => k.startsWith(name))) : [];
    return [
        ...passages.map((p) => {
            const page = pageOfVerse(p.sura, p.verse);
            return { id: `bolum-${p.name}`, title: p.name, detail: `${Surahs[p.sura - 1].name} ${p.verse} · sayfa ${page}`, page };
        }),
        ...findSurahs(name).map(surahResult),
    ].slice(0, 7);
}
