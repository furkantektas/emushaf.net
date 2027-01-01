import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { Reader } from '@/components/reader';
import { cuzAt, LAST_PAGE, medinaPage, pageHref, pageTitle, PASSAGES, surahAt, versesLabel } from '@/lib/mushaf';
import { breadcrumbs, seo, SITE } from '@/lib/seo';

type Props = { params: Promise<{ no: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Array.from({ length: LAST_PAGE + 1 }, (_, no) => ({ no: String(no) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const page = Number((await params).no);
    const passages = PASSAGES.filter((p) => p.page === page).map((p) => `${p.name} (${p.verses}) bu sayfadadır. `).join('');
    return seo({
        title: pageTitle(page),
        description: `${passages}Mushafın ${page}. sayfasını Arapça okuyun: ${versesLabel(page)}, ${cuzAt(page)}. cüz. Bu ayetler Medine baskısında ${medinaPage(page)}. sayfadadır.`,
        path: pageHref(page),
        image: `sure-${surahAt(page).url}`,
    });
}

export default async function Page({ params }: Props) {
    const page = Number((await params).no);
    const cuz = cuzAt(page);
    return (
        <>
            <JsonLd data={breadcrumbs(['Cüzler', '/cuzler/'], [`${cuz}. cüz`, `/cuz/${cuz}/`], [`Sayfa ${page}`, pageHref(page)])} />
            <JsonLd data={{
                '@context': 'https://schema.org', '@type': 'ImageObject',
                contentUrl: `${SITE}/sayfa/${page}.png`, name: pageTitle(page),
                creditText: 'Hayrat Neşriyat', copyrightNotice: 'Hayrat Neşriyat', creator: { '@type': 'Person', name: 'Ahmed Hüsrev' },
            }} />
            <Reader initialPage={page} />
        </>
    );
}
