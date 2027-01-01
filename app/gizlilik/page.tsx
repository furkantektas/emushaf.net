import type { Metadata } from 'next';
import { Site } from '@/components/site';
import { seo } from '@/lib/seo';

export const metadata: Metadata = seo({
    title: 'Gizlilik',
    description: 'eMushaf kişisel veri toplamaz. Tercihleriniz, ayraçlarınız ve son okuduğunuz sayfalar yalnızca cihazınızda saklanır.',
    path: '/gizlilik/',
});

export default function PrivacyPage() {
    return (
        <Site title="Bilgilendirme ve gizlilik">
            <div className="prose">
            <p>
                eMushaf.net olarak gizliliğinize önem veriyoruz.
            </p>

            <div>
                <h2>Veri toplama ve kullanımı</h2>
                <p>
                    eMushaf.net, kullanıcılarından herhangi bir kişisel veri (isim, e-posta, telefon vb.) toplamaz, işlemez ve sunucularına kaydetmez. Web sitesi üzerinde yaptığınız tüm etkileşimler anonimdir.
                </p>
            </div>

            <div>
                <h2>Yerel depolama (localStorage)</h2>
                <p>
                    Okuma tercihleriniz (sayfa rengi, sayfa düzeni), ayraçlarınız ve “Okumaya devam et” özelliği için son okuduğunuz sayfalar, tamamen sizin cihazınızda (tarayıcınızın yerel depolama alanında) saklanır. Bu verilere biz veya herhangi bir üçüncü şahıs erişemez.
                </p>
                <p>
                    Açtığınız veya indirdiğiniz mushaf sayfaları da internetsiz okuyabilmeniz için cihazınızda tutulur. İndirdiklerinizi ayarlardan silebilirsiniz.
                </p>
            </div>

            <div>
                <h2>Altyapı ve güvenlik (Cloudflare)</h2>
                <p>
                    eMushaf.net, CDN (İçerik Dağıtım Ağı) ve güvenlik sağlayıcısı olarak Cloudflare kullanmaktadır. Cloudflare, web sitesini korumak ve hızlı bir şekilde sunmak amacıyla IP adreslerini ve diğer teknik verileri işleyebilir.
                </p>
                <p>
                    Cloudflare bu süreçte veri işleyen (data processor) konumundadır ve eMushaf.net adına ziyaretçi trafiğini yönetir. Toplanan teknik veriler münhasıran web sitesinin güvenliğini, performansını ve güvenilirliğini artırmak amacıyla kullanılır.
                </p>
            </div>

            <div>
                <h2>Veri paylaşımı ve analitik</h2>
                <p>
                    eMushaf.net verilerinizle ilgilenmez. Sitemizde kullanıcı analitiği araçları veya diğer üçüncü taraf sağlayıcılar bulunmamaktadır. Hiçbir veriniz üçüncü şahıslarla paylaşılmaz veya satılmaz. eMushaf.net hiçbir şekilde kullanıcı verisi ticareti yapmaz.
                </p>
            </div>

            <div>
                <h2>Yazı tipleri</h2>
                <p>
                    Hat ile yazılmış sure adları <a href="https://qul.tarteel.ai/resources/font/surah-name-fonts-v4" target="_blank" rel="noreferrer">QUL</a>’un “Surah name fonts v4” yazı tipindendir; dosya, sayfalar hızlı açılsın diye bölünmüştür (<a href="https://creativecommons.org/licenses/by/4.0/deed.tr" target="_blank" rel="noreferrer">CC BY 4.0</a>).
                </p>
            </div>

            <div>
                <p>
                    Bu uygulama Allah rızası güdülerek yapılmıştır ve bu amaçla hizmet vermeye devam etmektedir. Dualarınızı bekleriz.
                </p>
            </div>
            </div>
        </Site>
    );
}
