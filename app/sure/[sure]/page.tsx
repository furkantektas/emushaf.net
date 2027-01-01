import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/json-ld';
import { Reader } from '@/components/reader';
import { Surahs } from '@/data/surahs';
import { medinaStart, span, whereIs } from '@/lib/mushaf';
import { breadcrumbs, seo } from '@/lib/seo';

type Props = { params: Promise<{ sure: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Surahs.map((s) => ({ sure: s.url }));

const find = async (params: Props['params']) => {
    const { sure } = await params;
    return Surahs.find((s) => s.url === sure) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const s = await find(params);
    return seo({
        title: `${s.name} Suresi${s.alias ? ` (${s.alias})` : ''} Arapça oku, sayfa ${span(s.start, s.end)}`,
        description: `${s.name} Suresi’ni mushaf sayfalarından Arapça okuyun. ${s.revealed}, ${s.verses} ayet; ${whereIs(s)}. Medine baskısında ${medinaStart(s.order)}. sayfada başlar.`,
        path: `/sure/${s.url}/`,
        image: `sure-${s.url}`,
    });
}

export default async function Page({ params }: Props) {
    const s = await find(params);
    return (
        <>
            <JsonLd data={breadcrumbs(['Sureler', '/sureler/'], [`${s.name} Suresi`, `/sure/${s.url}/`])} />
            <Reader initialPage={s.start} heading={`${s.name} Suresi`} />
        </>
    );
}
