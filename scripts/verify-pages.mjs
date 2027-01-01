// Guards the one thing this site must never get wrong: which page holds which verse.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MEDINA_PAGE_STARTS, PAGE_STARTS } from '../data/page-map.ts';
import { Surahs } from '../data/surahs.ts';
import { cuzAt, cuzEnd, cuzStart, medinaPage, pageFromPath, pageOfMedina, pageOfVerse, versesLabel, versesOn } from '../lib/mushaf.ts';
import { search } from '../lib/search.ts';

assert.equal(PAGE_STARTS.length, 605);
assert.equal(MEDINA_PAGE_STARTS.length, 604);
assert.equal(Surahs.reduce((sum, s) => sum + s.verses, 0), 6236);

const offset = ([sura, verse]) => Surahs.slice(0, sura - 1).reduce((sum, s) => sum + s.verses, 0) + verse;
for (let page = 0; page <= 604; page++) {
    assert.ok(existsSync(new URL(`../public/sayfa/${page}.png`, import.meta.url)), `scan ${page}`);
    const { from, to } = versesOn(page);
    assert.ok(offset(to) >= offset(from), `page ${page} is empty`);
    if (page > 0) assert.equal(offset(from), offset(versesOn(page - 1).to) + 1, `gap before page ${page}`);
    assert.equal(pageOfVerse(...from), page);
    assert.equal(pageOfVerse(...to), page);
    assert.ok(page >= cuzStart(cuzAt(page)) && page <= cuzEnd(cuzAt(page)), `cuz of ${page}`);
}
for (const s of Surahs) {
    assert.equal(pageOfVerse(s.order, 1), s.start, `${s.name} start`);
    assert.equal(pageOfVerse(s.order, s.verses), s.end, `${s.name} end`);
}

// Landmarks of the two prints.
assert.equal(versesLabel(130), 'En’âm 28–35');
assert.equal(medinaPage(130), 131);
assert.equal(pageOfMedina(131), 130);
assert.equal(medinaPage(439), 440); // Yâsîn
assert.equal(medinaPage(604), 604); // both prints end together
assert.equal(pageOfMedina(604), 604);
assert.deepEqual([2, 7, 30].map(cuzStart), [21, 121, 581]);

// Links people have already saved.
assert.equal(pageFromPath('/sayfa/?sayfa=130'), 130);
assert.equal(pageFromPath('/sure/yasin/?sayfa=441'), 441);
assert.equal(pageFromPath('/sure/yasin'), 439);
assert.equal(pageFromPath('/cuz/2/'), 21);
assert.equal(pageFromPath('/sayfa/605/'), null);
assert.equal(pageFromPath('/'), null);

const first = (q) => search(q)[0]?.page;
for (const [query, page] of [
    ['yasin', 439], ['YASİN SURESİ', 439], ['yasın', 439], ['yasni', 439], ['ali imran', 49], ['tebareke', 561],
    ['amme', 581], ['130', 130], ['medine 131', 130], ['2:255', 41], ['bakara 255', 41], ['ayetel kürsi', 41],
    ['cüz 2', 21], ['30. cüz', 581], ['sayfa 604', 604], ['nas', 604],
    ['bakara 2:255', 41], ['bakara 2 255', 41], ['bakara 2. sure 255. ayet', 41], ['bakara suresinin 255. ayeti', 41],
    ['2. sure 255. ayet', 41], ['sure 2 ayet 255', 41], ['2-255', 41], ['2–255', 41], ['yasin 36:1', 439], ['mülk 67:1', 561],
    ['ihlas 112:1', 604], ['36. suresi', 439], ['sure yasin', 439], ['5. cüzü', 81], ['amme cüzü', 581], ['130. sayfası', 130], ['sf 130', 130],
]) assert.equal(first(query), page, `search "${query}"`);
assert.equal(search('kehf 1-10')[0].title, 'Kehf 1. ayet');
assert.deepEqual(['2:287', '605', 'zzzz', '  ', 'sayfa', 'sure'].map((q) => search(q).length), [0, 0, 0, 0, 0, 0]);

console.log('605 pages, 114 suras, 30 cuz and search: OK');
