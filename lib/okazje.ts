/**
 * T-165: wygląd strony głównej jako dane. Jedna okazja = jeden wpis; poza terminem strona sama
 * wraca do zwykłego dnia (o północy przelicza ją cron). Oferty bierzemy z pola `campaigns`,
 * tak jak strony /promocje/okazje/… (lib/season.ts). Teksty: messages/*.json → `okazje.<id>`.
 */

export interface Barwy {
    /** tło bloku okazji i akcent */
    kolor: string
    /** tekst na `kolor` */
    na: string
    /** jasne tło kafelków */
    jasny: string
    /** tekst strony */
    tusz: string
}

export interface OkazjaStrony {
    id: 'zwykly' | 'ferie' | 'walentynki'
    /** kiedy strona główna ma ten wygląd (RRRR-MM-DD, włącznie) */
    od?: string
    do?: string
    barwy: Barwy
    /** Ręczne przypięcie na górę: początki id. Zwykle puste, bo zestaw zmienia się co noc (lib/rotacja.ts). */
    naGorze: string[]
    /** Ręczne przypięcie na telefon szopa, tylko „X zł zamiast Y zł”. Zwykle puste. */
    telefon: string[]
}

export const OKAZJE_STRONY: OkazjaStrony[] = [
    {
        id: 'zwykly',
        barwy: { kolor: '#6C5CE7', na: '#FFFFFF', jasny: '#EFEDFD', tusz: '#2D3436' },
        telefon: [],
        naGorze: [],
    },
    {
        id: 'ferie',
        od: '2027-01-18',
        do: '2027-02-09',
        barwy: { kolor: '#0A5F94', na: '#FFFFFF', jasny: '#DFF1FA', tusz: '#06273D' },
        telefon: [],
        naGorze: [],
    },
    {
        id: 'walentynki',
        od: '2027-02-10',
        do: '2027-02-14',
        barwy: { kolor: '#B80F3E', na: '#FFFFFF', jasny: '#FCE7E8', tusz: '#3A0716' },
        telefon: [],
        naGorze: [],
    },
]
export const ZWYKLY = OKAZJE_STRONY[0]

/** Wygląd na dany dzień (RRRR-MM-DD, czas polski). `podglad` (tylko lokalnie: zmienna OKAZJA_PODGLAD) wymusza okazję. */
export function okazjaNaDzis(dzis: string, podglad?: string): OkazjaStrony {
    const wymuszona = podglad && OKAZJE_STRONY.find((o) => o.id === podglad)
    if (wymuszona) return wymuszona
    return OKAZJE_STRONY.find((o) => o.od && o.do && dzis >= o.od && dzis <= o.do) ?? ZWYKLY
}

/** Kolejność mozaiki: duże zdjęcie, potem na przemian zdjęcia i kafelki z samą ceną. */
export function ulozMozaike<T extends { foto: string | null }>(oferty: T[], duza?: T): T[] {
    const ze = oferty.filter((o) => o.foto && o !== duza)
    const bez = oferty.filter((o) => !o.foto && o !== duza)
    const out: T[] = duza ? [duza] : ze.length ? [ze.shift()!] : []
    while (ze.length || bez.length) {
        const chceBez = [2, 3, 6, 8].includes(out.length)
        out.push((chceBez && bez.length ? bez : ze.length ? ze : bez).shift()!)
    }
    return out
}
