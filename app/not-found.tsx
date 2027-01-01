import type { Metadata } from 'next';
import Link from 'next/link';
import { Site } from '@/components/site';

export const metadata: Metadata = { title: 'Bu sayfa bulunamadı' };

export default function NotFound() {
    return (
        <Site title="Bu sayfa bulunamadı" lead="Mushafın sayfaları 0 ile 604 arasındadır. Bağlantı eksik ya da hatalı olabilir.">
            <p className="actions">
                <Link href="/" className="btn btn-main">Ana sayfaya dön</Link>
                <Link href="/sureler" className="btn btn-quiet">Surelere bak</Link>
            </p>
        </Site>
    );
}
