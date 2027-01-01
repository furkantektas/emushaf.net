/**
 * A sura's name in calligraphy. Each name is one private character (U+E000 + its order) in the font from
 * app/sura-font.css, drawn by CSS so that nobody hears, copies or finds it: the real name sits beside it.
 */
export function SuraName({ order, arabic }: { order: number; arabic: string }) {
    return (
        <>
            <bdi lang="ar" className="sr-only">{arabic}</bdi>
            <span aria-hidden className="sura-name" data-name={String.fromCodePoint(0xe000 + order)} />
        </>
    );
}
