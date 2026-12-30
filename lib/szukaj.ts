/** Szukanie po ofertach (T-172). Bez Reacta i sieci: używa przeglądarka i test. */
import type { OfertaKarty } from './cena'

export const NAZWY_KATEGORII: Record<string, string> = {
    '1': 'restauracje jedzenie', '2': 'uroda', '3': 'zdrowie', '4': 'rozrywka', '5': 'sport', '6': 'turystyka noclegi', '7': 'zakupy sklepy', '8': 'usługi', '9': 'auto samochód',
}

/** Szybkie wybory pod polem szukania: klucz tekstu i słowo do szukania. */
export const SZYBKIE = [
    ['lunch', 'lunch'], ['pizza', 'pizza'], ['fryzjer', 'fryzjer'], ['paznokcie', 'paznokcie'], ['dziecko', 'z dzieckiem'], ['silownia', 'siłownia'], ['masaz', 'masaż'], ['darmo', 'za darmo'],
] as const

/** Bez wielkich liter i polskich znaków: „Żółć” → „zolc”. */
export const uprosc = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/** Potoczne słowo → wzorzec w nazwie oferty, firmy lub warunku. */
const SLOWA: [string[], RegExp][] = [
    [['lunch', 'obiad', 'obiady', 'danie dnia'], /lunch|dani[ea] dnia|obiad|zestaw dnia/],
    [['fryzjer', 'fryzjera', 'barber', 'wlosy', 'strzyzenie'], /fryzj|strzyz|wlos|barber|koloryzac/],
    [['paznokcie', 'manicure', 'hybryda'], /manicure|paznok|hybryd|pedicure/],
    [['z dzieckiem', 'dziecko', 'dzieci', 'dla dzieci', 'rodzina'], /dziec|rodzin|sal[ai] zabaw|junior|malu[ch]/],
    [['silownia', 'fitness', 'trening'], /silown|fitness|\bgym|\bopen\b|trening/],
    [['za darmo', 'darmo', 'gratis', 'bezplatnie'], /gratis|za darmo|bezplat|darmow/],
    [['basen', 'aquapark', 'plywalnia'], /basen|aquapark|plywal/],
    [['kawa', 'kawiarnia', 'ciasto'], /\bkaw[aey]\b|kawiarn|\bciast|coffee/],
    [['kino', 'film'], /\bkin[oae]\b|cinema|seans/],
    [['nocleg', 'noclegi', 'hotel'], /nocleg|hotel|pobyt|apartament/],
    [['jedzenie', 'restauracja', 'restauracje'], /restauracje/],
    [['mechanik', 'samochod'], /samochod|\bauto\b|mechanik|opon/],
]

type Szukana = Pick<OfertaKarty, 'tytul' | 'firma' | 'miejsce' | 'kategoria' | 'rabat' | 'karta'> & { warunek?: string | null; foto?: string | null }

/** Każde słowo musi pasować do początku jakiegoś wyrazu; dłuższe słowa bez końcówki („pizzę” = „pizza”). */
function wzorce(q: string): RegExp[] {
    const znane = SLOWA.find(([s]) => s.includes(q))
    if (znane) return [znane[1]]
    return q
        .split(/[^a-z0-9]+/)
        .filter((s) => s && !['w', 'we', 'na', 'do', 'i', 'z', 'ze', 'dla', 'za', 'od'].includes(s))
        .map((s) => new RegExp(`(^|[^a-z0-9])${s.length >= 8 ? s.slice(0, -2) : s.length >= 5 ? s.slice(0, -1) : s}`))
}

/** Pasujące oferty: najpierw trafienie w tytule, potem ze zdjęciem. Puste pytanie = wszystkie bez zmian. */
export function szukaj<T extends Szukana>(oferty: T[], pytanie: string): T[] {
    const q = uprosc(pytanie)
    if (!q) return oferty
    const re = wzorce(q)
    if (!re.length) return []
    const wynik: { o: T; n: number }[] = []
    for (const o of oferty) {
        const tytul = uprosc(o.tytul)
        const calosc = [tytul, uprosc([o.firma, o.miejsce, NAZWY_KATEGORII[o.kategoria], o.rabat, o.karta, o.warunek].filter(Boolean).join(' '))].join(' ')
        if (re.every((r) => r.test(calosc))) wynik.push({ o, n: (re.every((r) => r.test(tytul)) ? 2 : 0) + (o.foto ? 1 : 0) })
    }
    return wynik.sort((a, b) => b.n - a.n).map((x) => x.o)
}
