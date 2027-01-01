import type { Metadata } from 'next';
import { Site } from '@/components/site';
import { SurahList } from '@/components/surah-list';
import { Surahs } from '@/data/surahs';
import { seo } from '@/lib/seo';

export const metadata: Metadata = seo({
    title: 'Kur’an-ı Kerim sureleri ve sayfa numaraları',
    description: 'Kur’an-ı Kerim’in 114 suresi mushaf sırasıyla: kaç ayet, kaçıncı sayfada, Mekkî mi Medenî mi. Dokunun, Arapça mushaf sayfasından okuyun.',
    path: '/sureler/',
});

export default function SurahsPage() {
    return (
        <Site title="Sureler" lead="114 sure, mushaf sırasıyla.">
            <SurahList surahs={Surahs} />
        </Site>
    );
}
