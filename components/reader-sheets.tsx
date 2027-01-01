'use client';

import { IndexPanel } from './index-panel';
import { SettingsPanel } from './settings-panel';
import { Sheet } from './sheet';

export type SheetName = 'index' | 'settings';
type Props = { open: SheetName | null; page: number; onClose: () => void; onPick: (page: number) => void };

/** Loaded after the page itself: nobody should wait for the index to read. */
export default function ReaderSheets({ open, page, onClose, onPick }: Props) {
    return (
        <>
            <Sheet open={open === 'index'} onClose={onClose} title="Fihrist"><IndexPanel page={page} onPick={onPick} /></Sheet>
            <Sheet open={open === 'settings'} onClose={onClose} title="Ayarlar"><SettingsPanel /></Sheet>
        </>
    );
}
