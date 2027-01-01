import type { MetadataRoute } from 'next';
import { Surahs } from '@/data/surahs';
import { CUZ_COUNT, LAST_PAGE, pageHref } from '@/lib/mushaf';
import { SITE } from '@/lib/seo';

export const dynamic = 'force-static';

// No dates or priorities: the text never changes, and search engines stop trusting dates that move with every build.
export default function sitemap(): MetadataRoute.Sitemap {
    const paths = [
        '/', '/sureler/', '/cuzler/', '/gizlilik/',
        ...Surahs.map((s) => `/sure/${s.url}/`),
        ...Array.from({ length: CUZ_COUNT }, (_, i) => `/cuz/${i + 1}/`),
    ];
    return [
        ...paths.map((path) => ({ url: SITE + path })),
        ...Array.from({ length: LAST_PAGE + 1 }, (_, p) => ({ url: SITE + pageHref(p), images: [`${SITE}/sayfa/${p}.png`] })),
    ];
}
