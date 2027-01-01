import type { Metadata } from 'next';
import { Reader } from '@/components/reader';
import { seo } from '@/lib/seo';

// Also the offline shell for every reader address, and the home of older /sayfa/?sayfa=130 links.
export const metadata: Metadata = seo({
    title: 'Kur’an-ı Kerim',
    description: 'Kur’an-ı Kerim’i Arapça mushaf sayfalarından okuyun.',
    path: '/sayfa/0/',
});

export default function Page() {
    return <Reader initialPage={0} />;
}
