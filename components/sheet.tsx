'use client';

import { Drawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import { useSyncExternalStore, type ReactNode } from 'react';

const WIDE = '(min-width: 768px)';
const subscribe = (listener: () => void) => {
    const media = window.matchMedia(WIDE);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
};

/** A bottom sheet on phones and a side panel on wider screens; both leave the way they came. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
    const side = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
    return (
        <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()} swipeDirection={side ? 'right' : 'down'}>
            <Drawer.Portal>
                <Drawer.Backdrop className="sheet-backdrop" />
                <Drawer.Viewport className="sheet-viewport">
                    <Drawer.Popup className="sheet">
                        <div className="sheet-grip" aria-hidden />
                        <div className="sheet-head">
                            <Drawer.Title className="sheet-title">{title}</Drawer.Title>
                            <Drawer.Close className="icon-btn" aria-label="Kapat"><X aria-hidden /></Drawer.Close>
                        </div>
                        <Drawer.Content className="sheet-body">{children}</Drawer.Content>
                    </Drawer.Popup>
                </Drawer.Viewport>
            </Drawer.Portal>
        </Drawer.Root>
    );
}
