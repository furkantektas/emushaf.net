export type Surah = {
    order: number;
    url: string;
    name: string;
    arabic: string;
    alias?: string;
    start: number;
    end: number;
    verses: number;
    revealed: 'Mekkî' | 'Medenî' | 'Mekkî veya Medenî';
};
