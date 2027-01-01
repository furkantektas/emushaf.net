'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { cuzAt, surahsLabel, versesLabel } from '@/lib/mushaf';

type Props = { page: number; current: boolean; marked: boolean; className?: string };

/** One page of the mushaf: running head, the scan, folio. Nothing is ever drawn over the text. */
export const Leaf = memo(function Leaf({ page, current, marked, className = '' }: Props) {
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [attempt, setAttempt] = useState(0);

    // The image can finish, or fail, before React attaches its handlers.
    const onMount = useCallback((el: HTMLImageElement | null) => {
        if (el?.complete) setStatus(el.naturalWidth > 0 ? 'ready' : 'failed');
    }, []);

    useEffect(() => {
        if (status !== 'failed') return;
        const retry = () => {
            setStatus('loading');
            setAttempt((n) => n + 1);
        };
        window.addEventListener('online', retry);
        return () => window.removeEventListener('online', retry);
    }, [status]);

    return (
        <article className={`leaf ${className}`} data-page={page} data-status={status}>
            <header className="leaf-head" aria-hidden>
                <span>{cuzAt(page)}. cüz</span>
                <span>{surahsLabel(page)}</span>
            </header>
            <div className="leaf-paper">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, scans are served as they are */}
                <img
                    key={attempt}
                    ref={onMount}
                    src={`/sayfa/${page}.png`}
                    alt={`Kur’an-ı Kerim sayfa ${page}: ${versesLabel(page)}`}
                    width={1024}
                    height={page < 2 ? 1531 : 1680}
                    fetchPriority={current ? 'high' : 'low'}
                    decoding="async"
                    draggable={false}
                    onLoad={(e) => {
                        setStatus('ready');
                        // Unpack it now, not in the middle of the page turn that brings it in.
                        void e.currentTarget.decode?.().catch(() => {});
                    }}
                    onError={() => setStatus('failed')}
                />
                {status === 'failed' && (
                    <div className="leaf-error" role="alert">
                        <p>{page}. sayfa yüklenemedi. Bağlantınızı kontrol edin.</p>
                        <button
                            type="button"
                            className="btn"
                            onClick={() => {
                                setStatus('loading');
                                setAttempt((n) => n + 1);
                            }}
                        >
                            Yeniden dene
                        </button>
                    </div>
                )}
            </div>
            <footer className="leaf-foot" aria-hidden>{page}</footer>
            <span className="ribbon" data-on={marked || undefined} aria-hidden />
        </article>
    );
});
