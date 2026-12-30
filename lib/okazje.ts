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
    /** Oferty na górę: początki id, w kolejności. Nieaktualne są pomijane, resztę dobiera reguła. */
    naGorze: string[]
    /** Oferty na ekranie telefonu szopa (początki id), tylko „X zł zamiast Y zł” bez karty mieszkańca */
    telefon: string[]
}

export const OKAZJE_STRONY: OkazjaStrony[] = [
    {
        id: 'zwykly',
        barwy: { kolor: '#6C5CE7', na: '#FFFFFF', jasny: '#EFEDFD', tusz: '#2D3436' },
        telefon: ['experyment.gdynia.pl__happy-hours', 'kartcenter.pl__tani-wtorek', 'strefazoltar.pl__lasertag'],
        naGorze: [
            // na pierwszym miejscu zdjęcie musi pokazywać to, co jest w tytule (T-172)
            'pizzerialaparma.pl__szalone-godziny',
            'barmlecznygdansk.pl__danie-dnia',
            'experyment.gdynia.pl__happy-hours',
            'jumpcity.pl__happy-hours',
            'strefazoltar.pl__vr-flight',
            'booksy.com__manicure-i-pedicure-hybrydowy-razem',
            'justgym.pl__just-gym',
            'mydiner.pl__lunch-combo',
            'fivesenses.pl__floating',
        ],
    },
    {
        id: 'ferie',
        od: '2027-01-18',
        do: '2027-02-09',
        barwy: { kolor: '#0A5F94', na: '#FFFFFF', jasny: '#DFF1FA', tusz: '#06273D' },
        telefon: ['experyment.gdynia.pl__happy-hours', 'kartcenter.pl__tani-wtorek', 'akwarium.gdynia.pl'],
        naGorze: [
            'gdanskarcademuseum.com__wtorek',
            'kartcenter.pl__tani-wtorek',
            'experyment.gdynia.pl__happy-hours',
            'jestemzgdanska.pl__z-karta-mieszkanca-muzeum-ii-wojny',
            'jestemzgdanska.pl__z-karta-mieszkanca-30-na-calodzienny-bilet-do-sali-zabaw',
            'mosirsopot.pl__lodowisko',
            'akwarium.gdynia.pl__akwarium-bilet-rodzinny',
            'jestemzgdanska.pl__z-karta-mieszkanca-10-na-przejazd-kolem',
            'milimaligdansk.pl__rodzenstwo',
        ],
    },
    {
        id: 'walentynki',
        od: '2027-02-10',
        do: '2027-02-14',
        barwy: { kolor: '#B80F3E', na: '#FFFFFF', jasny: '#FCE7E8', tusz: '#3A0716' },
        telefon: ['fivesenses.pl__floating', 'aquaparksopot.pl__sauna-blotna', 'experyment.gdynia.pl__naukowelove'],
        naGorze: ['samui-spa.pl__romantyczny-masaz', 'aquaparksopot.pl__sauna-blotna', 'experyment.gdynia.pl__naukowelove', 'fivesenses.pl__floating-dla-dwojga'],
    },
]
export const ZWYKLY = OKAZJE_STRONY[0]

/** Wygląd na dany dzień (RRRR-MM-DD, czas polski). `podglad` (tylko lokalnie: zmienna OKAZJA_PODGLAD) wymusza okazję. */
export function okazjaNaDzis(dzis: string, podglad?: string): OkazjaStrony {
    const wymuszona = podglad && OKAZJE_STRONY.find((o) => o.id === podglad)
    if (wymuszona) return wymuszona
    return OKAZJE_STRONY.find((o) => o.od && o.do && dzis >= o.od && dzis <= o.do) ?? ZWYKLY
}

type Wybierana = {
    id: string
    title: string
    businessName: string
    categoryId: string
    discountText: string | null
    imageUrl: string | null
    residentCard: string | null
}

const punkty = (p: Wybierana) => {
    const r = p.discountText ?? ''
    if (!r || r.length > 24) return -1
    let n = p.imageUrl ? 2 : 0
    if (/ zł zamiast /.test(r)) n += 4
    else if (/^\d+(,\d+)? zł$/.test(r)) n += 3
    else if (/^(gratis|za darmo)$/i.test(r) && !/gratis/i.test(p.title)) n += 3
    else if (Number(/-(\d+)%/.exec(r)?.[1] ?? 0) >= 30) n += 2
    // cena „dla każdego” przed ceną z kartą mieszkańca
    if (p.residentCard) n -= 2
    if (p.title.length > 70) n -= 1
    return n
}

/**
 * Oferty na górę strony: najpierw wskazane ręcznie, potem najlepsze według prostych punktów.
 * Najwyżej 1 na firmę i 2 na kategorię (3, gdy brakuje), żeby nie było samych restauracji.
 */
export function wybierzNaGore<T extends Wybierana>(pula: T[], naGorze: string[], limit = 9): T[] {
    const firmy = new Set<string>()
    const kategorie: Record<string, number> = {}
    const out: T[] = []
    const dodaj = (p: T | undefined, naKategorie: number) => {
        if (!p || out.length >= limit || out.includes(p)) return
        const f = p.businessName.toLowerCase()
        if (firmy.has(f) || (kategorie[p.categoryId] ?? 0) >= naKategorie) return
        firmy.add(f)
        kategorie[p.categoryId] = (kategorie[p.categoryId] ?? 0) + 1
        out.push(p)
    }
    for (const id of naGorze) dodaj(pula.find((p) => p.id.startsWith(id)), 9)
    const reszta = pula.map((p) => ({ p, n: punkty(p) })).filter((x) => x.n >= 0)
    reszta.sort((a, b) => b.n - a.n)
    for (const x of reszta) dodaj(x.p, 2)
    for (const x of reszta) dodaj(x.p, 9)
    return out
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
