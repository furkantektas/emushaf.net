'use client';

import { useRouter } from 'next/navigation';
import { pageHref } from '@/lib/mushaf';
import { SearchBox } from './search-box';

export function HomeSearch() {
    const router = useRouter();
    return <SearchBox large shortcut onPick={(page) => router.push(pageHref(page))} />;
}
