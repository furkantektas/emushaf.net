import type { Metadata } from 'next';

export const SITE = 'https://emushaf.net';
export const SITE_NAME = 'eMushaf';

type Page = { title: string; description: string; path: string; image?: string };

/** Everything a page tells search engines and link previews. Made by scripts/share-images.mjs: the images. */
export function seo({ title, description, path, image = 'emushaf' }: Page): Metadata {
    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: {
            siteName: SITE_NAME, locale: 'tr_TR', type: 'website', title, description, url: path,
            images: [{ url: `/paylas/${image}.png`, width: 1200, height: 630, alt: title }],
        },
        twitter: { card: 'summary_large_image' },
    };
}

/** Breadcrumbs from the home page down; the last one is the page itself. */
export const breadcrumbs = (...trail: [name: string, path: string][]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Kur’an-ı Kerim', '/'], ...trail].map(([name, path], i) => ({
        '@type': 'ListItem', position: i + 1, name, item: SITE + path,
    })),
});
