'use client';

import { DirectionProvider } from '@base-ui/react/direction-provider';
import { Slider } from '@base-ui/react/slider';
import { Bookmark, ChevronLeft, ChevronRight, House, List, Settings2, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { cuzAt, FIRST_PAGE, LAST_PAGE, medinaPage, pageFromPath, pageHref, pageTitle, surahsLabel, versesLabel } from '@/lib/mushaf';
import { savedLayout, saveReading, toggleBookmark, useStore, type Layout } from '@/lib/store';
import { Leaf } from './leaf';
import type { SheetName } from './reader-sheets';
import { usePager } from './use-pager';

const loadSheets = () => import('./reader-sheets');
const ReaderSheets = lazy(loadSheets);

/** `open` is the spread on a phone held sideways: as wide as the screen, scrolled like `wide`. */
type View = 'single' | 'spread' | 'open' | 'wide';
const facing = (view: View) => view === 'spread' || view === 'open';

// The script in app/layout.tsx makes the same choice before the first paint; change both together.
/** Two facing pages when the window has the shape of an open book, a scrolling page when it is too short to fit one. */
function currentView(): View {
    const layout = savedLayout();
    const { innerWidth: w, innerHeight: h } = window;
    const short = w > h && h < 500;
    if (layout === 'auto') return short ? 'wide' : w >= 900 && w / h >= 1.2 ? 'spread' : 'single';
    // Two pages side by side on an upright phone would be too small to read.
    if (layout === 'spread') return short ? 'open' : w < 700 ? 'single' : 'spread';
    return layout;
}

const unitOf = (page: number, view: View) => (facing(view) ? page >> 1 : page);
const title = (page: number) => `${pageTitle(page)} | eMushaf`;

export function Reader({ initialPage, heading }: { initialPage: number; /** What was asked for, when that is not simply the page. */ heading?: string }) {
    const store = useStore();
    const layout = store?.layout;
    const [view, setView] = useState<View | null>(null); // null until measured; CSS decides for the first paint
    const mode = view ?? 'spread';
    const [page, setPage] = useState(initialPage);
    const [book, setBook] = useState({ base: unitOf(initialPage, 'spread'), epoch: 0 });
    const [chrome, setChrome] = useState(true);
    const [sheet, setSheet] = useState<SheetName | null>(null);
    const [ready, setReady] = useState(false);
    const [scrub, setScrub] = useState<number | null>(null);
    const [back, setBack] = useState<number | null>(null);

    const stage = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const trail = useRef<number | null>(null); // id of the reading these page turns belong to
    const moved = useRef(false);
    const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const openSheet = useCallback((name: SheetName) => {
        setReady(true);
        setSheet(name);
    }, []);

    const unit = unitOf(page, mode);
    const max = unitOf(LAST_PAGE, mode);

    const hideSoon = useCallback((delay: number) => {
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => {
            if (!document.querySelector('.bar:hover, .bar :focus-visible')) setChrome(false);
        }, delay);
    }, []);

    const jump = useCallback(
        (next: number, remember = true) => {
            if (remember && next !== page) {
                if (trail.current !== null) saveReading(page, trail.current);
                setBack(page);
                trail.current = null;
            }
            moved.current = true;
            setPage(next);
            setBook((b) => ({ base: unitOf(next, mode), epoch: b.epoch + 1 }));
        },
        [mode, page],
    );

    const onTurn = useCallback(
        (next: number) => {
            moved.current = true;
            setPage(facing(mode) ? next * 2 : next);
        },
        [mode],
    );

    const onStart = useCallback(() => setChrome(false), []);

    const onTap = useCallback(() => {
        clearTimeout(hideTimer.current);
        setChrome((on) => !on);
    }, []);

    const { handlers, turnBy } = usePager({ stage, track, unit, max, base: book.base, epoch: book.epoch, onStart, onTurn, onTap });

    // The address bar is the truth on load: offline shells and ?sayfa= links can differ from the prerendered page.
    useLayoutEffect(() => {
        const real = pageFromPath(location.pathname + location.search) ?? initialPage;
        const measured = currentView();
        setView(measured);
        setPage(real);
        setBook((b) => ({ base: unitOf(real, measured), epoch: b.epoch + 1 }));
        if (real !== initialPage || location.search.includes('sayfa=')) moved.current = true;
        hideSoon(3500);
        return () => clearTimeout(hideTimer.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once; layout changes are handled below
    }, []);

    const pageRef = useRef(page);
    useLayoutEffect(() => {
        pageRef.current = page;
    }, [page]);

    useEffect(() => {
        const apply = () => {
            const next = currentView();
            setView((now) => {
                if (now !== next) setBook((b) => ({ base: unitOf(pageRef.current, next), epoch: b.epoch + 1 }));
                return next;
            });
        };
        apply();
        window.addEventListener('resize', apply);
        return () => window.removeEventListener('resize', apply);
    }, [layout]);

    // Title and address follow the page; the debounce keeps fast page turns under Safari's history limit.
    useEffect(() => {
        if (!moved.current) return;
        document.title = title(page);
        const t = setTimeout(() => {
            document.title = title(page); // again: on load, Next writes the prerendered title after this effect
            window.history.replaceState(null, '', pageHref(page));
        }, 200);
        return () => clearTimeout(t);
    }, [page]);

    useEffect(() => {
        const t = setTimeout(() => {
            trail.current = saveReading(page, trail.current);
        }, 2500);
        return () => clearTimeout(t);
    }, [page]);

    // Leaving saves the last turns of a reading under way, but a quick glance never becomes one.
    useEffect(() => {
        const save = () => {
            if (trail.current !== null) saveReading(pageRef.current, trail.current);
        };
        const onHide = () => {
            if (document.visibilityState === 'hidden') save();
        };
        window.addEventListener('pagehide', save);
        document.addEventListener('visibilitychange', onHide);
        return () => {
            save();
            window.removeEventListener('pagehide', save);
            document.removeEventListener('visibilitychange', onHide);
        };
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (sheet) return;
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                return openSheet('index');
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            if (e.key === 'Tab') return flushSync(() => setChrome(true));
            const target = e.target as HTMLElement;
            if (target.matches('input')) return;
            const scroller = mode === 'wide' || mode === 'open' ? stage.current?.querySelector<HTMLElement>('.unit[data-current]') : null;
            const forward = () => {
                if (scroller && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 8)
                    scroller.scrollBy({ top: scroller.clientHeight * 0.85 });
                else turnBy(1, false);
            };
            switch (e.key) {
                case 'ArrowLeft': turnBy(1, false); break;
                case 'ArrowRight': turnBy(-1, false); break;
                case 'PageDown': forward(); break;
                case 'PageUp': turnBy(-1, false); break;
                case ' ':
                    if (target.closest('button, a')) return;
                    if (e.shiftKey) turnBy(-1, false);
                    else forward();
                    break;
                case 'ArrowDown': if (!scroller) return; scroller.scrollBy({ top: 80 }); break;
                case 'ArrowUp': if (!scroller) return; scroller.scrollBy({ top: -80 }); break;
                case 'Home': jump(FIRST_PAGE); break;
                case 'End': jump(LAST_PAGE); break;
                case '/': openSheet('index'); break;
                case 'Escape': setChrome(false); break;
                default: return;
            }
            e.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [jump, mode, openSheet, sheet, turnBy]);

    // With a mouse, the controls come back near the top and bottom edges.
    useEffect(() => {
        const onMove = (e: globalThis.PointerEvent) => {
            if (e.pointerType !== 'mouse' || e.buttons) return;
            if (e.clientY < 72 || e.clientY > window.innerHeight - 84) {
                setChrome(true);
                hideSoon(1500);
            }
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [hideSoon]);

    // Fetch the sheets once the page is up, so they open at once and are on hand offline.
    useEffect(() => {
        const t = setTimeout(() => void loadSheets().then(() => setReady(true), () => {}), 1200);
        return () => clearTimeout(t);
    }, []);

    // Have the next few pages on hand before they are asked for.
    useEffect(() => {
        if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
        const t = setTimeout(() => {
            const from = facing(mode) ? (unit + 3) * 2 : unit + 3;
            for (let p = from; p < from + 4 && p <= LAST_PAGE; p++) {
                const image = new Image();
                image.fetchPriority = 'low';
                image.src = `/sayfa/${p}.png`;
            }
        }, 700);
        return () => clearTimeout(t);
    }, [mode, unit]);

    useWakeLock(store?.keepAwake ?? false);

    const units = useMemo(() => {
        const list: number[] = [];
        for (let u = Math.max(0, unit - 2); u <= Math.min(max, unit + 2); u++) list.push(u);
        return list;
    }, [max, unit]);

    const pages = facing(mode) && view && (page | 1) <= LAST_PAGE ? [page & ~1, page | 1] : [page];
    const marked = pages.some((p) => store?.bookmarks.includes(p));
    const shown = scrub ?? page;
    const range = (from: number, to: number) => (scrub === null && pages.length > 1 && from !== to ? `${from}–${to}` : `${from}`);
    const last = pages[pages.length - 1];
    const open = chrome || sheet !== null || scrub !== null;
    // Real addresses, so each page leads to the next one without scripts too, search engines included.
    const step = facing(mode) && view ? 2 : 1;
    const nextPage = step === 2 ? (unit + 1) * 2 : page + 1;
    const prevPage = step === 2 ? (unit - 1) * 2 : page - 1;
    const turnTo = (by: 1 | -1) => (e: ReactMouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        turnBy(by, e.detail > 0);
    };
    const name = heading && shown === initialPage ? heading : surahsLabel(shown);

    return (
        <main className="reader" data-view={view ?? 'first'}>
            <h1 className="sr-only">{name}</h1>
            <p className="sr-only" aria-live="polite">{`Sayfa ${pages.join(' ve ')}, ${versesLabel(page)}`}</p>

            {/* Touch screen readers cannot tap the page itself to bring the controls back. */}
            <button type="button" className="sr-only" tabIndex={-1} aria-expanded={open} onClick={onTap}>Menü</button>

            <div ref={stage} className="stage" {...handlers}>
                <div ref={track} className="track">
                    {units.map((u) => {
                        const current = u === unit;
                        const leaves = facing(mode) ? [u * 2, u * 2 + 1].filter((p) => p <= LAST_PAGE) : [u];
                        return (
                            <div
                                key={leaves.includes(initialPage) ? 'first' : `${mode}-${u}`} // the page painted before hydration is kept
                                className="unit"
                                dir="rtl"
                                data-current={current || undefined}
                                data-near={Math.abs(u - unit) <= 1 || undefined}
                                aria-hidden={!current || undefined}
                                inert={!current}
                                style={{ transform: `translate3d(calc(${book.base - u} * (100% + 24px)),0,0)` }}
                            >
                                {leaves.map((p) => (
                                    <Leaf
                                        key={p}
                                        page={p}
                                        current={current}
                                        marked={store?.bookmarks.includes(p) ?? false}
                                        className={!view && p !== initialPage ? 'leaf-facing' : ''}
                                    />
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>

            {nextPage <= LAST_PAGE && (
                <Link href={pageHref(nextPage)} prefetch={false} className="edge edge-next" aria-label="Sonraki sayfa" draggable={false} onClick={turnTo(1)}><ChevronLeft aria-hidden /></Link>
            )}
            {prevPage >= FIRST_PAGE && (
                <Link href={pageHref(prevPage)} prefetch={false} className="edge edge-prev" aria-label="Önceki sayfa" draggable={false} onClick={turnTo(-1)}><ChevronRight aria-hidden /></Link>
            )}

            <div className="bar bar-top" data-open={open || undefined}>
                <Link href="/" className="icon-btn" aria-label="Ana sayfa"><House aria-hidden /></Link>
                <button type="button" className="bar-title" onClick={() => openSheet('index')} aria-label={`${name}, ${versesLabel(shown)}. Fihristi aç`}>
                    <strong>{name}</strong>
                    <span>{cuzAt(shown)}. cüz · {versesLabel(shown)}</span>
                </button>
                <button
                    type="button"
                    className="icon-btn"
                    aria-pressed={marked}
                    aria-label="Ayraç"
                    onClick={() => {
                        const existing = pages.filter((p) => store?.bookmarks.includes(p));
                        (existing.length ? existing : [page]).forEach(toggleBookmark);
                    }}
                >
                    <Bookmark aria-hidden fill={marked ? 'currentColor' : 'none'} />
                </button>
                <button type="button" className="icon-btn" aria-label="Görünüm ayarları" onClick={() => openSheet('settings')}><Settings2 aria-hidden /></button>
            </div>

            <div className="bar bar-bottom" data-open={open || undefined}>
                <div className="bar-info">
                    <button type="button" className="text-btn" onClick={() => openSheet('index')}><List aria-hidden />Fihrist</button>
                    <p>
                        <strong>Sayfa {scrub ?? range(pages[0], last)}</strong>
                        <span>Medine baskısında {range(medinaPage(scrub ?? pages[0]), medinaPage(last))}</span>
                    </p>
                    {back !== null && back !== page ? (
                        <button type="button" className="text-btn" aria-label={`${back}. sayfaya geri dön`} onClick={() => { trail.current = null; jump(back, false); setBack(null); }}>
                            <Undo2 aria-hidden />{back}
                        </button>
                    ) : <span />}
                </div>
                <div dir="rtl">
                    <DirectionProvider direction="rtl">
                        <Slider.Root
                            value={shown}
                            min={FIRST_PAGE}
                            max={LAST_PAGE}
                            onValueChange={(v) => setScrub(v as number)}
                            onValueCommitted={(v) => { setScrub(null); jump(v as number); }}
                        >
                            <Slider.Control className="scrub">
                                <Slider.Track className="scrub-track">
                                    <Slider.Indicator className="scrub-fill" />
                                    <Slider.Thumb className="scrub-thumb" getAriaLabel={() => 'Sayfa'} getAriaValueText={(_, v) => `Sayfa ${v}, ${versesLabel(v)}`} />
                                </Slider.Track>
                            </Slider.Control>
                        </Slider.Root>
                    </DirectionProvider>
                </div>
            </div>

            {ready && (
                <Suspense>
                    <ReaderSheets open={sheet} page={page} onClose={() => setSheet(null)} onPick={(p) => { setSheet(null); jump(p); hideSoon(1500); }} />
                </Suspense>
            )}
        </main>
    );
}

/** Keeps the screen on while a page is open; reading a page can take longer than a phone's sleep timer. */
function useWakeLock(enabled: boolean) {
    useEffect(() => {
        if (!enabled || !('wakeLock' in navigator)) return;
        let lock: WakeLockSentinel | null = null;
        let gone = false;
        const request = async () => {
            if (document.visibilityState !== 'visible') return;
            try {
                const next = await navigator.wakeLock.request('screen');
                if (gone) void next.release();
                else lock = next;
            } catch {
                // Refused on low battery; the screen simply sleeps as usual.
            }
        };
        void request();
        document.addEventListener('visibilitychange', request);
        return () => {
            gone = true;
            document.removeEventListener('visibilitychange', request);
            void lock?.release();
        };
    }, [enabled]);
}
