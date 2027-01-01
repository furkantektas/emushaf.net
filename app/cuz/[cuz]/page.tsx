import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { Reader } from '@/components/reader';
import { CUZ_COUNT, CUZ_NAMES, cuzEnd, cuzStart, medinaPage, span, versesLabel } from '@/lib/mushaf';
import { breadcrumbs, seo } from '@/lib/seo';

type Props = { params: Promise<{ cuz: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Array.from({ length: CUZ_COUNT }, (_, i) => ({ cuz: String(i + 1) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const cuz = Number((await params).cuz);
    const pages = span(cuzStart(cuz), cuzEnd(cuz));
    return seo({
        title: `${cuz}. Cüz${CUZ_NAMES[cuz] ? ` (${CUZ_NAMES[cuz]} Cüzü)` : ''} Arapça oku, sayfa ${pages}`,
        description: `Kur’an-ı Kerim’in ${cuz}. cüzünü mushaf sayfalarından Arapça okuyun. ${pages}. sayfalarda; ilk sayfası ${versesLabel(cuzStart(cuz))}. Medine baskısında ${medinaPage(cuzStart(cuz))}. sayfada başlar.`,
        path: `/cuz/${cuz}/`,
        image: `cuz-${cuz}`,
    });
}

export default async function Page({ params }: Props) {
    const cuz = Number((await params).cuz);
    return (
        <>
            <JsonLd data={breadcrumbs(['Cüzler', '/cuzler/'], [`${cuz}. cüz`, `/cuz/${cuz}/`])} />
            <Reader initialPage={cuzStart(cuz)} heading={`${cuz}. Cüz`} />
        </>
    );
}
