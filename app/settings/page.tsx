import type { Metadata } from 'next';
import { SettingsPanel } from '@/components/settings-panel';
import { Site } from '@/components/site';

export const metadata: Metadata = { title: 'Ayarlar', robots: { index: false } };

export default function Settings() {
    return (
        <Site title="Ayarlar" lead="Tercihleriniz yalnızca bu cihazda saklanır.">
            <div className="narrow"><SettingsPanel /></div>
        </Site>
    );
}
