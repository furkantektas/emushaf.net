'use client';

import { ThemeProvider, useTheme } from 'next-themes';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { listenForInstall } from './install';

/** Paints the browser chrome in the colour that is actually at the top of the page. */
function ThemeColor() {
    const { resolvedTheme } = useTheme();
    const pathname = usePathname();
    useEffect(() => {
        let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'theme-color';
            document.head.prepend(meta);
        }
        // A frame later: next-themes swaps the class in an effect that runs after this one.
        const frame = requestAnimationFrame(() => {
            meta.content = getComputedStyle(document.documentElement).backgroundColor;
        });
        return () => cancelAnimationFrame(frame);
    }, [resolvedTheme, pathname]);
    return null;
}

export function Providers({ children }: { children: ReactNode }) {
    useEffect(listenForInstall, []);
    useEffect(() => {
        if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {});
    }, []);
    return (
        <ThemeProvider attribute="class" themes={['light', 'white', 'dark']} disableTransitionOnChange>
            {children}
            <ThemeColor />
        </ThemeProvider>
    );
}
