'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Switch } from '@base-ui/react/switch';
import { useTheme } from 'next-themes';
import { useId, useSyncExternalStore } from 'react';
import { PAGE_COUNT, removeDownloads, startDownload, stopDownload, useDownload } from '@/lib/offline';
import { setKeepAwake, setLayout, useStore, type Layout } from '@/lib/store';
import { install, useInstall } from './install';

const THEMES = [
    { value: 'system', label: 'Otomatik' },
    { value: 'light', label: 'Kâğıt' },
    { value: 'white', label: 'Beyaz' },
    { value: 'dark', label: 'Gece' },
];
const LAYOUTS: { value: Layout; label: string; hint: string }[] = [
    { value: 'auto', label: 'Otomatik', hint: 'Ekrana göre seçilir' },
    { value: 'single', label: 'Tek sayfa', hint: 'Sayfanın tamamı' },
    { value: 'spread', label: 'Çift sayfa', hint: 'Açık mushaf gibi, telefonu yan çevirince' },
    { value: 'wide', label: 'Geniş', hint: 'Büyük yazı, aşağı kaydırılır' },
];

const never = () => () => {};

export function SettingsPanel() {
    const store = useStore();
    const { theme, setTheme } = useTheme();
    const installable = useInstall();
    const awakeId = useId();
    const wake = useSyncExternalStore(never, () => 'wakeLock' in navigator, () => false);

    return (
        <div className="settings">
            <fieldset>
                <legend>Sayfa rengi</legend>
                <RadioGroup value={store ? (theme ?? 'system') : null} onValueChange={(v) => setTheme(v as string)} className="swatches" aria-label="Sayfa rengi">
                    {THEMES.map((t) => (
                        <label key={t.value} className="swatch">
                            <Radio.Root value={t.value} className="swatch-chip" data-tone={t.value}><span aria-hidden>Aa</span></Radio.Root>
                            {t.label}
                        </label>
                    ))}
                </RadioGroup>
            </fieldset>

            <fieldset>
                <legend>Sayfa düzeni</legend>
                <RadioGroup value={store?.layout ?? null} onValueChange={(v) => setLayout(v as Layout)} className="options" aria-label="Sayfa düzeni">
                    {LAYOUTS.map((l) => (
                        <label key={l.value} className="option">
                            <Radio.Root value={l.value} className="radio"><Radio.Indicator className="radio-dot" /></Radio.Root>
                            <span>{l.label}<small>{l.hint}</small></span>
                        </label>
                    ))}
                </RadioGroup>
            </fieldset>

            {wake && (
                <div className="setting">
                    <label htmlFor={awakeId}>Okurken ekran açık kalsın</label>
                    <Switch.Root id={awakeId} className="switch" checked={store?.keepAwake ?? true} onCheckedChange={setKeepAwake}>
                        <Switch.Thumb className="switch-thumb" />
                    </Switch.Root>
                </div>
            )}

            <Offline />

            {installable && (
                <div className="setting">
                    <p>Ana ekrana ekle<small>{installable === 'ios' ? 'Safari’de Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokunun.' : 'Uygulama gibi, tam ekran açılır.'}</small></p>
                    {installable === 'prompt' && <button type="button" className="btn" onClick={() => void install()}>Ekle</button>}
                </div>
            )}
        </div>
    );
}

function Offline() {
    const { saved, status } = useDownload();
    if (saved === null) return null;
    const complete = saved >= PAGE_COUNT;
    const running = status === 'running' && !complete;
    const message = complete
        ? 'Mushafın tamamı bu cihazda.'
        : running
          ? 'Sayfalar indiriliyor. Okumaya devam edebilirsiniz.'
          : status === 'failed'
            ? `${saved} sayfa indirildi, sonra bağlantı kesildi. Bağlantıyı kontrol edip sürdürün.`
            : status === 'full'
              ? `${saved} sayfa indirildi, cihazda yer kalmadı. Yer açıp sürdürün.`
              : `Tüm sayfaları cihaza indirir, yaklaşık 90 MB. Şu an ${saved} sayfa kayıtlı.`;

    return (
        <div className="setting setting-offline">
            <div>
                <p>İnternetsiz okuma</p>
                <small role="status">{message}</small>
                {running && <small>{saved} / {PAGE_COUNT}</small>}
            </div>
            {complete ? (
                <button type="button" className="btn btn-quiet" onClick={() => void removeDownloads()}>İndirilenleri sil</button>
            ) : running ? (
                <button type="button" className="btn btn-quiet" onClick={stopDownload}>Durdur</button>
            ) : (
                <button type="button" className="btn" onClick={() => void startDownload()}>{status === 'idle' ? 'İndir' : 'Sürdür'}</button>
            )}
            {running && <progress value={saved} max={PAGE_COUNT} aria-label="İndirme ilerlemesi" />}
        </div>
    );
}
