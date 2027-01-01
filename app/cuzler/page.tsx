import type { Metadata } from 'next';
import Link from 'next/link';
import { Site } from '@/components/site';
import { CUZ_NAMES, cuzEnd, cuzStart, versesOn } from '@/lib/mushaf';
import { Surahs } from '@/data/surahs';
import { seo } from '@/lib/seo';

export const metadata: Metadata = seo({
    title: 'Kur’an-ı Kerim cüzleri, sayfa numaraları ve başlangıçları',
    description: 'Kur’an-ı Kerim’in 30 cüzü: her cüz kaçıncı sayfada, hangi sure ve ayetle başlar. Dokunun, Arapça mushaf sayfasından okuyun.',
    path: '/cuzler/',
});

export default function CuzList() {
    return (
        <Site title="Cüzler" lead="30 cüz, başlangıç ayetleri ve sayfaları.">
            <ul className="list list-columns">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((c) => {
                    const [sura, verse] = versesOn(cuzStart(c)).from;
                    return (
                        <li key={c}>
                            <Link href={`/cuz/${c}`} className="row" prefetch={false}>
                                <span className="row-no">{c}</span>
                                <span className="row-name">{c}. cüz{CUZ_NAMES[c] && ` (${CUZ_NAMES[c]})`}<small>{Surahs[sura - 1].name} {verse}. ayetten başlar</small></span>
                                <span className="row-page">{cuzStart(c)}–{cuzEnd(c)}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </Site>
    );
}
