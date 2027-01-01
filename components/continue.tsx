'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { cuzAt, pageHref, versesLabel } from '@/lib/mushaf';
import { removeReading, useStore } from '@/lib/store';

/** The open book on the home page: where you left off, or the illuminated opening on a first visit. */
export function OpenBook() {
    const store = useStore();
    const last = store?.readings[0]?.page;
    const page = last ?? 0;
    const right = page & ~1;
    const fresh = last === undefined;
    return (
        <section className="open-book" aria-label={fresh ? 'Okumaya başla' : 'Kaldığınız yer'} data-first={store === null || undefined}>
            <Link href={pageHref(page)} className="book" tabIndex={-1} aria-hidden>
                {[right, right + 1].map((p) => (
                    <span key={p} className="book-leaf" data-here={(!fresh && p === page) || undefined}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p <= 604 && <img src={`/sayfa/${p}.png`} alt="" width={1024} height={p < 2 ? 1531 : 1680} fetchPriority="high" />}
                    </span>
                ))}
            </Link>
            <div className="book-caption">
                <p>
                    {fresh ? 'Fatiha ve Bakara ile başlayın' : versesLabel(page)}
                    <small>{fresh ? '114 sure, 30 cüz, 605 sayfa' : `Sayfa ${page}, ${cuzAt(page)}. cüz`}</small>
                </p>
                <Link href={pageHref(page)} className="btn btn-main">{fresh ? 'Okumaya başla' : 'Okumaya devam et'}</Link>
            </div>
        </section>
    );
}

export function OtherReadings() {
    const store = useStore();
    // Holds the space the list will take, sized by the script in app/layout.tsx, so nothing moves under a thumb.
    if (!store) return <section className="others-hold" aria-hidden />;
    const others = store.readings.slice(1);
    if (!others.length) return null;
    return (
        <section aria-labelledby="diger">
            <h2 id="diger">Diğer okumalarınız</h2>
            <ul className="list">
                {others.map((r) => (
                    <li key={r.id} className="row-wrap">
                        <Link href={pageHref(r.page)} className="row">
                            <span className="row-no">{r.page}</span>
                            <span className="row-name">{versesLabel(r.page)}<small>{new Date(r.at).toLocaleDateString('tr', { day: 'numeric', month: 'long' })}</small></span>
                        </Link>
                        <button type="button" className="icon-btn" aria-label={`${versesLabel(r.page)} okumasını listeden kaldır`} onClick={() => removeReading(r.id)}><X aria-hidden /></button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
