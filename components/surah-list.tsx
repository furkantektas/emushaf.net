import Link from 'next/link';
import type { Surah } from '@/interfaces/surah';
import { SuraName } from './sura-name';

export function SurahList({ surahs }: { surahs: Surah[] }) {
    return (
        <ul className="list list-columns">
            {surahs.map((s) => (
                <li key={s.order}>
                    <Link href={`/sure/${s.url}`} className="row" prefetch={false}>
                        <span className="row-no">{s.order}</span>
                        <span className="row-name">{s.name}{s.alias && ` (${s.alias})`}<small>{s.revealed}, {s.verses} ayet, sayfa {s.start}</small></span>
                        <SuraName order={s.order} arabic={s.arabic} />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
