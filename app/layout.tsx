import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Commissioner } from 'next/font/google';
import { Providers } from '@/components/providers';

const commissioner = Commissioner({ subsets: ['latin', 'latin-ext'], axes: ['FLAR'], variable: '--font-commissioner' });

export const metadata: Metadata = {
    metadataBase: new URL('https://emushaf.net'),
    title: { default: 'Kur’an-ı Kerim oku | eMushaf', template: '%s | eMushaf' },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    manifest: '/manifest.webmanifest',
    icons: {
        icon: [
            { url: '/favicon.svg', type: 'image/svg+xml' },
            { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
        ],
        shortcut: '/favicon.ico',
        apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
    },
    appleWebApp: { title: 'eMushaf', capable: true, statusBarStyle: 'default' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Runs before first paint, so a returning reader never sees the opening pages flash by, the list of
// other readings never pushes the page down, and the reader starts in the layout it will end up in.
// `data-first` mirrors currentView() in components/reader.tsx.
const beforePaint = `try{
var d=document.documentElement,s=JSON.parse(localStorage.getItem('emushaf')||'null'),o=JSON.parse(localStorage.getItem('appPreferences')||'null')||{},
n=s?(s.readings||[]).length:/sayfa|sure|cuz/.test(o.lastPage)?1:0;
if(n)d.dataset.returning='';
if(n>1){d.dataset.others='';d.style.setProperty('--others',n-1)}
var l=s?s.layout:o.fitTo==='width'?'wide':'auto'
}catch(e){}
var w=innerWidth,h=innerHeight,m=w>h&&h<500;
document.documentElement.dataset.first=!l||l==='auto'?m?'wide':w>=900&&w/h>=1.2?'spread':'single':l==='spread'?m?'open':w<700?'single':'spread':l`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="tr" className={commissioner.variable} suppressHydrationWarning>
            <body>
                <script dangerouslySetInnerHTML={{ __html: beforePaint }} />
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
