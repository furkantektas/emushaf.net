'use client';

import { Command } from 'cmdk';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { needsNumber, search } from '@/lib/search';
import { SuraName } from './sura-name';

type Props = { onPick: (page: number) => void; onQuery?: (query: string) => void; large?: boolean; shortcut?: boolean };

export function SearchBox({ onPick, onQuery, large, shortcut }: Props) {
    const [query, setQuery] = useState('');
    const input = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const results = useMemo(() => search(query), [query]);
    const asked = query.trim();
    const shown = Boolean(asked) && (open || !large);
    const nothing = !asked || results.length
        ? ''
        : needsNumber(asked)
          ? 'Numarasını da yazın: “sayfa 130”, “cüz 5” ya da “2:255”.'
          : `“${asked}” bulunamadı. Sure adı, “2:255” gibi bir ayet, cüz ya da 0–604 arası bir sayfa yazın.`;

    // cmdk always reports an open list.
    useEffect(() => input.current?.setAttribute('aria-expanded', String(shown && results.length > 0)));

    const change = (next: string) => {
        setQuery(next);
        setOpen(true);
        onQuery?.(next);
    };

    useEffect(() => {
        if (!shortcut) return;
        const onKey = (e: KeyboardEvent) => {
            const typing = (e.target as Element).matches('input, textarea');
            if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                input.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [shortcut]);

    return (
        <Command
            shouldFilter={false}
            loop
            label="Sure, ayet, cüz veya sayfa ara"
            className="search"
            data-large={large || undefined}
            onFocus={() => setOpen(true)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
            onKeyDown={(e) => {
                if (e.key !== 'Escape' || !query) return;
                e.preventDefault();
                e.stopPropagation();
                change('');
            }}
        >
            <div className="search-field">
                <Search aria-hidden />
                <Command.Input ref={input} value={query} onValueChange={change} placeholder="Yâsîn, 2:255, cüz 5, sayfa 130" enterKeyHint="go" autoCorrect="off" autoCapitalize="none" />
                {query && (
                    <button type="button" className="icon-btn" aria-label="Aramayı temizle" onClick={() => { change(''); input.current?.focus(); }}>
                        <X aria-hidden />
                    </button>
                )}
            </div>
            <p role="status" className="sr-only">{nothing}</p>
            <div className="search-list" hidden={!shown}>
                {nothing && <p className="search-empty" aria-hidden>{nothing}</p>}
                <Command.List>
                    {results.map((r) => (
                        <Command.Item key={r.id} value={r.id} onSelect={() => onPick(r.page)} className="search-item">
                            <span><strong>{r.title}</strong><small>{r.detail}</small></span>
                            {r.sura && <SuraName {...r.sura} />}
                        </Command.Item>
                    ))}
                </Command.List>
            </div>
        </Command>
    );
}
