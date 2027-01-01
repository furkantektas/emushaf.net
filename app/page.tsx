import type { Metadata } from 'next';
import Link from 'next/link';
import { OpenBook, OtherReadings } from '@/components/continue';
import { HomeSearch } from '@/components/home-search';
import { JsonLd } from '@/components/json-ld';
import { Site } from '@/components/site';
import { SurahList } from '@/components/surah-list';
import { Surahs } from '@/data/surahs';
import { cuzAt, pageHref, PASSAGES } from '@/lib/mushaf';
import { seo, SITE, SITE_NAME } from '@/lib/seo';

export const metadata: Metadata = {
    ...seo({
        title: 'Kur’an-ı Kerim oku | eMushaf',
        description: 'Kur’an-ı Kerim’i Arapça mushaf sayfalarından okuyun: 114 sure, 30 cüz, 605 sayfa. Kaldığınız yerden devam edin, internetsiz de okuyun. Ücretsiz.',
        path: '/',
    }),
    title: { absolute: 'Kur’an-ı Kerim oku | eMushaf' },
};

const POPULAR = ['yasin', 'mulk', 'nebe', 'rahman', 'vakia', 'fetih', 'kehf', 'cuma', 'secde'];
const popular = POPULAR.flatMap((url) => Surahs.find((s) => s.url === url) ?? []);

export default function Home() {
    return (
        <Site>
            <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: ['eMushaf.net', 'emushaf.net'], url: `${SITE}/`, inLanguage: 'tr' }} />
            <div className="hero">
                <div className="hero-text">
                    <h1>Kur’an-ı Kerim</h1>
                    <p>Telefon, tablet ve bilgisayarınızdan kolaylıkla okuyun.</p>
                    <HomeSearch />
                </div>
                <OpenBook />
            </div>
            <OtherReadings />
            <section aria-labelledby="sureler">
                <div className="section-head">
                    <h2 id="sureler">Sık okunan sureler</h2>
                    <Link href="/sureler">114 surenin tümü</Link>
                </div>
                <SurahList surahs={popular} />
            </section>
            <section aria-labelledby="ayetler">
                <div className="section-head"><h2 id="ayetler">Sık aranan ayetler</h2></div>
                <ul className="list list-columns">
                    {PASSAGES.map((p) => (
                        <li key={p.name}>
                            <Link href={pageHref(p.page)} className="row" prefetch={false}>
                                <span className="row-name">{p.name}<small>{p.verses}, {cuzAt(p.page)}. cüz</small></span>
                                <span className="row-page">{p.page}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
            <section aria-labelledby="cuzler">
                <div className="section-head">
                    <h2 id="cuzler">Cüzler</h2>
                    <Link href="/cuzler">Başlangıç ayetleri</Link>
                </div>
                <ol className="cuz-grid">
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((c) => (
                        <li key={c}><Link href={`/cuz/${c}`} prefetch={false} aria-label={`${c}. cüz`}>{c}</Link></li>
                    ))}
                </ol>
            </section>
            <section aria-labelledby="mushaf" className="prose">
                <div>
                    <h2 id="mushaf">Bu mushaf hakkında</h2>
                    <p>
                        Sayfalar, Ahmed Hüsrev hattıyla yazılan Tevafuklu Kur’an-ı Kerim’dendir. Fatiha burada 0. sayfadır; bu yüzden Medine baskısını kullanan uygulamalarda aynı ayetler genellikle bir sonraki sayfadadır. Okurken altta iki numarayı da görürsünüz.
                    </p>
                </div>
            </section>
        </Site>
    );
}
