'use client';

import { Tabs } from '@base-ui/react/tabs';
import { Trash2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Surahs } from '@/data/surahs';
import { CUZ_COUNT, cuzAt, cuzEnd, cuzStart, medinaPage, surahAt, versesLabel } from '@/lib/mushaf';
import { toggleBookmark, useStore } from '@/lib/store';
import { SearchBox } from './search-box';

export function IndexPanel({ page, onPick }: { page: number; onPick: (page: number) => void }) {
    const bookmarks = useStore()?.bookmarks ?? [];
    const [query, setQuery] = useState('');
    const root = useRef<HTMLDivElement>(null);
    const here = surahAt(page).order;

    useLayoutEffect(() => {
        const row = root.current?.querySelector('[aria-current]');
        const list = row?.parentElement;
        if (!row || !list) return;
        // Only the list moves; scrollIntoView would also push the search field out of a short sheet.
        list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - row.clientHeight) / 2;
    }, []);

    return (
        <div className="index" ref={root}>
            <p className="index-here">Sayfa {page}, {versesLabel(page)}. Medine baskısında sayfa {medinaPage(page)}.</p>
            <SearchBox onPick={onPick} onQuery={setQuery} />
            <Tabs.Root defaultValue="sure" className="index-tabs" hidden={Boolean(query.trim())}>
                <Tabs.List className="segmented">
                    <Tabs.Tab value="sure">Sureler</Tabs.Tab>
                    <Tabs.Tab value="cuz">Cüzler</Tabs.Tab>
                    <Tabs.Tab value="ayrac">Ayraçlar</Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="sure" className="index-list">
                    {Surahs.map((s) => (
                        <button type="button" key={s.order} className="row" aria-current={s.order === here || undefined} onClick={() => onPick(s.start)}>
                            <span className="row-no">{s.order}</span>
                            <span className="row-name">{s.name}{s.alias && ` (${s.alias})`}<small>{s.revealed}, {s.verses} ayet</small></span>
                            <span className="row-page">{s.start}</span>
                        </button>
                    ))}
                </Tabs.Panel>
                <Tabs.Panel value="cuz" className="index-list">
                    {Array.from({ length: CUZ_COUNT }, (_, i) => i + 1).map((c) => (
                        <button type="button" key={c} className="row" aria-current={c === cuzAt(page) || undefined} onClick={() => onPick(cuzStart(c))}>
                            <span className="row-no">{c}</span>
                            <span className="row-name">{c}. cüz<small>{versesLabel(cuzStart(c))}</small></span>
                            <span className="row-page">{cuzStart(c)}–{cuzEnd(c)}</span>
                        </button>
                    ))}
                </Tabs.Panel>
                <Tabs.Panel value="ayrac" className="index-list">
                    {bookmarks.length === 0 && <p className="empty">Henüz ayraç yok. Okurken üstteki ayraç düğmesine dokunun, sayfa burada görünsün.</p>}
                    {bookmarks.map((b) => (
                        <div key={b} className="row-wrap">
                            <button type="button" className="row" onClick={() => onPick(b)}>
                                <span className="row-no">{b}</span>
                                <span className="row-name">{versesLabel(b)}<small>{cuzAt(b)}. cüz</small></span>
                            </button>
                            <button type="button" className="icon-btn" aria-label={`${b}. sayfadaki ayracı sil`} onClick={() => toggleBookmark(b)}><Trash2 aria-hidden /></button>
                        </div>
                    ))}
                </Tabs.Panel>
            </Tabs.Root>
        </div>
    );
}
