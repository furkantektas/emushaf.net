'use client';

import { useSyncExternalStore } from 'react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (event: InstallEvent | null) => {
    pending = event;
    listeners.forEach((l) => l());
};

export function listenForInstall() {
    const onPrompt = (e: Event) => {
        e.preventDefault();
        set(e as InstallEvent);
    };
    const onInstalled = () => set(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
        window.removeEventListener('beforeinstallprompt', onPrompt);
        window.removeEventListener('appinstalled', onInstalled);
    };
}

/** 'prompt' when the browser can install, 'ios' when only Safari's share menu can, otherwise null. */
function support(): 'prompt' | 'ios' | null {
    if (window.matchMedia('(display-mode: standalone)').matches) return null;
    if (pending) return 'prompt';
    const nav = navigator as Navigator & { standalone?: boolean };
    return nav.standalone === false && navigator.maxTouchPoints > 0 ? 'ios' : null;
}

export const useInstall = () =>
    useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), support, () => null);

export async function install() {
    const event = pending;
    if (!event) return;
    await event.prompt();
    await event.userChoice;
    set(null);
}
