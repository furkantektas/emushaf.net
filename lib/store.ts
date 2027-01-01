'use client';

import { useSyncExternalStore } from 'react';
import { isPage, pageFromPath } from './mushaf';

export type Layout = 'auto' | 'single' | 'spread' | 'wide';
export type Reading = { id: number; page: number; at: number };
type State = { layout: Layout; keepAwake: boolean; readings: Reading[]; bookmarks: number[]; installHidden: boolean };

const KEY = 'emushaf';
const OLD_KEY = 'appPreferences';
const MAX_READINGS = 4;
const EMPTY: State = { layout: 'auto', keepAwake: true, readings: [], bookmarks: [], installHidden: false };

let state: State | null = null;
let blocked = false; // storage refuses writes: this tab's memory is then the only copy
const listeners = new Set<() => void>();

function parse(raw: string | null): Partial<State> {
    try {
        return raw ? (JSON.parse(raw) ?? {}) : {};
    } catch {
        return {};
    }
}

/** Carries over the single "last page" and fit setting that earlier versions stored. */
function migrate(): Partial<State> {
    const old = parse(localStorage.getItem(OLD_KEY)) as { fitTo?: string; lastPage?: string; lastVisitTime?: string };
    const page = typeof old.lastPage === 'string' ? pageFromPath(old.lastPage) : null;
    return {
        layout: old.fitTo === 'width' ? 'wide' : 'auto',
        readings: page === null ? [] : [{ id: 1, page, at: Date.parse(old.lastVisitTime ?? '') || Date.now() }],
    };
}

function read(): State {
    if (blocked && state) return state;
    let stored: Partial<State> = {};
    try {
        const raw = localStorage.getItem(KEY);
        stored = raw ? parse(raw) : migrate();
    } catch {
        // Storage can be blocked; the reader still works, it just forgets between visits.
        return state ?? EMPTY;
    }
    return {
        layout: ['auto', 'single', 'spread', 'wide'].includes(stored.layout ?? '') ? stored.layout! : EMPTY.layout,
        keepAwake: stored.keepAwake !== false,
        readings: Array.isArray(stored.readings) ? stored.readings.filter((r) => isPage(r?.page)).map((r, i) => ({ ...r, id: r.id ?? i + 1 })) : [],
        bookmarks: Array.isArray(stored.bookmarks) ? stored.bookmarks.filter(isPage) : [],
        installHidden: stored.installHidden === true,
    };
}

const snapshot = () => (state ??= read());

function update(patch: Partial<State>) {
    // Re-read first, so a second tab cannot overwrite bookmarks made in this one.
    state = { ...read(), ...patch };
    try {
        localStorage.setItem(KEY, JSON.stringify(state));
        blocked = false;
    } catch {
        blocked = true;
    }
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    const onStorage = (e: StorageEvent) => {
        if (e.key !== KEY && e.key !== null) return;
        state = null;
        listener();
    };
    listeners.add(listener);
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
    };
}

/** `null` while rendering on the server and during hydration. */
export const useStore = () => useSyncExternalStore<State | null>(subscribe, snapshot, () => null);

/** For effects that run during hydration, when useStore() is still null. */
export const savedLayout = () => snapshot().layout;

export const setLayout = (layout: Layout) => update({ layout });
export const setKeepAwake = (keepAwake: boolean) => update({ keepAwake });
export const hideInstall = () => update({ installHidden: true });

export function toggleBookmark(page: number) {
    const { bookmarks } = read();
    update({ bookmarks: bookmarks.includes(page) ? bookmarks.filter((b) => b !== page) : [...bookmarks, page].sort((a, b) => a - b) });
}

/**
 * Turning pages moves one reading along, the one named by `id`. Jumping elsewhere starts another, so
 * opening Yâsîn for a minute never costs someone their place in a hatim. Returns the reading's id.
 */
export function saveReading(page: number, id: number | null) {
    const { readings } = read();
    const current =
        readings.find((r) => r.id === id) ??
        readings.find((r) => r.page === page) ??
        readings.find((r) => Math.abs(r.page - page) <= 2);
    const next = { id: current?.id ?? Math.max(0, ...readings.map((r) => r.id)) + 1, page, at: Date.now() };
    update({ readings: [next, ...readings.filter((r) => r !== current)].slice(0, MAX_READINGS) });
    return next.id;
}

export function removeReading(id: number) {
    update({ readings: read().readings.filter((r) => r.id !== id) });
}
