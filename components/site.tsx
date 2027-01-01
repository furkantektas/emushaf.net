import { Settings2 } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';

export function Site({ children, title, lead }: { children: ReactNode; title?: string; lead?: string }) {
    return (
        <div className="site">
            <a href="#icerik" className="skip">İçeriğe geç</a>
            <header className="site-head">
                <Link href="/" className="wordmark"><Logo />eMushaf</Link>
                <nav aria-label="Ana menü">
                    <Link href="/sureler">Sureler</Link>
                    <Link href="/cuzler">Cüzler</Link>
                    <Link href="/settings" className="icon-btn" aria-label="Ayarlar"><Settings2 aria-hidden /></Link>
                </nav>
            </header>
            <main id="icerik">
                {title && (
                    <div className="page-head">
                        <h1>{title}</h1>
                        {lead && <p>{lead}</p>}
                    </div>
                )}
                {children}
            </main>
            <footer className="site-foot">
                <p>
                    Kur’an-ı Kerim sayfaları Ahmed Hüsrev Hatlı Tevafuklu Kur’an-ı Kerim’den, Hayrat Neşriyat yetkililerinin izniyle alınmıştır.
                    Ticari amaç güdülerek kullanılması, çoğaltılması ve dağıtılması yasaktır.
                </p>
                <nav aria-label="Alt menü">
                    <a href="https://github.com/furkantektas/emushaf.net/issues" target="_blank" rel="noreferrer">İletişim</a>
                    <Link href="/gizlilik">Gizlilik</Link>
                    <a href="https://github.com/furkantektas/emushaf.net" target="_blank" rel="noreferrer">Açık kaynak</a>
                </nav>
            </footer>
        </div>
    );
}
