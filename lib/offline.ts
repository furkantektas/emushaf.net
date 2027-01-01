'use client';

import { useSyncExternalStore } from 'react';
import { FIRST_PAGE, LAST_PAGE } from './mushaf';

// Shared with public/sw.js, which serves scans from this cache first.
const CACHE = 'mushaf-v1';
const PARALLEL = 6;
export const PAGE_COUNT = LAST_PAGE - FIRST_PAGE + 1;

type Status = 'idle' | 'running' | 'failed' | 'full';
type Download = { saved: number | null; status: Status };

// Lives outside React: closing the settings must not stop a download somebody started there.
const EMPTY: Download = { saved: null, status: 'idle' };
let download = EMPTY;
let running: AbortController | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<Download>) {
    download = { ...download, ...patch };
    listeners.forEach((l) => l());
}

const supported = () => 'caches' in window && 'serviceWorker' in navigator;
const scan = (page: number) => `/sayfa/${page}.png`;

async function savedPages() {
    const cache = await caches.open(CACHE);
    return new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    // Reading saves pages too, so count again each time somebody looks.
    if (supported() && !running) void savedPages().then((s) => running || set({ saved: s.size }), () => {});
    return () => void listeners.delete(listener);
}

/** `saved` is null until counted, and stays null where offline reading is not possible. */
export const useDownload = () => useSyncExternalStore(subscribe, () => download, () => EMPTY);

/** Saves every scan that is not on the device yet. Safe to stop and resume. */
export async function startDownload() {
    if (running) return;
    const controller = new AbortController();
    const { signal } = controller;
    running = controller;
    set({ status: 'running' });
    void navigator.storage?.persist?.();
    try {
        const cache = await caches.open(CACHE);
        const have = await savedPages();
        const queue = Array.from({ length: PAGE_COUNT }, (_, i) => scan(i + FIRST_PAGE)).filter((url) => !have.has(url));
        let done = PAGE_COUNT - queue.length;
        set({ saved: done });
        const worker = async () => {
            for (let url = queue.shift(); url && !signal.aborted; url = queue.shift()) {
                const response = await fetch(url, { signal });
                if (!response.ok) throw new Error(`${url}: ${response.status}`);
                await cache.put(url, response);
                if (running === controller) set({ saved: ++done });
            }
        };
        await Promise.all(Array.from({ length: PARALLEL }, worker));
        if (running === controller) set({ status: 'idle' });
    } catch (error) {
        if (running === controller) set({ status: (error as Error).name === 'QuotaExceededError' ? 'full' : 'failed' });
    } finally {
        controller.abort(); // one failed page stops the other workers
        if (running === controller) running = null;
    }
}

export function stopDownload() {
    running?.abort();
    running = null;
    set({ status: 'idle' });
}

export async function removeDownloads() {
    await caches.delete(CACHE);
    set({ saved: 0, status: 'idle' });
}
