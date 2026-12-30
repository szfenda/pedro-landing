/** Napisy z ceną i nazwą oferty (T-165). Bez Reacta i Firebase: używa serwer i przeglądarka. */

export interface Wartosc {
    /** duży napis: „15 zł”, „−20%”, „gratis” */
    duze: string
    /** poprzednia cena, gdy oferta podaje ją wprost */
    stara?: string
}

export function wartosc(rabat: string | null): Wartosc {
    const r = (rabat ?? '').trim().replace(/(\d) %/g, '$1%')
    const m = /^(.+? zł) zamiast (\d+(?:,\d+)? zł)/.exec(r)
    if (m) return { duze: m[1], stara: m[2] }
    if (/^(gratis|za darmo|bezpłatnie)$/i.test(r)) return { duze: 'gratis' }
    return { duze: r.replace(/-(?=\d)/g, '−') }
}

/** „1 oferta / 2 oferty / 5 ofert” razem z liczbą. */
export function odmiana(n: number, jedna: string, kilka: string, wiele: string): string {
    const d = n % 10
    const s = n % 100
    return `${n} ${n === 1 ? jedna : d >= 2 && d <= 4 && (s < 12 || s > 14) ? kilka : wiele}`
}

const DUZA = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** warunki, które najczęściej zaskakują na miejscu */
const WAZNE = /wpisow|w lokalu|na miejscu|odbi[oó]r|z dostaw|min\.|minimum|powyżej|tylko|wyłącznie|pierwsz|now[iy] klien|rezerwac|legitymac|umowa|aplikacj/i

/**
 * Jedna krótka linia warunku na kartę (T-172): kiedy oferta działa i najważniejszy warunek.
 * Tylko słowa z danych oferty; długie warunki zostają w aplikacji.
 */
export function warunekZ(kiedy: string, warunki: string, max = 56): string | null {
    const czesci = warunki.split(';').map((s) => s.trim())
        // kartę mieszkańca pokazuje osobna linia
        .filter((s) => s && !/kart[aąęy] (mieszka|dużej|sopock)/i.test(s))
    const krotka = czesci.find((c) => /wpisow/i.test(c) && c.length <= max) ?? czesci.find((c) => WAZNE.test(c) && c.length <= max) ?? (czesci[0]?.length <= max ? czesci[0] : undefined)
    const k = kiedy.trim()
    if (k && k.length <= max) {
        const razem = krotka && WAZNE.test(krotka) ? `${k}, ${krotka.charAt(0).toLowerCase()}${krotka.slice(1)}` : ''
        return DUZA(razem && razem.length <= max ? razem : k)
    }
    return krotka ? DUZA(krotka) : null
}

/** Twarde spacje: „w”, „za”, „15 zł” nie zostają na końcu wiersza. */
export const bezSierot = (s: string) =>
    s
        .replace(/(^|[\s(])([aiouwzAIOUWZ]|do|na|za|od|ze|we|dla|po) /g, '$1$2\u00a0')
        .replace(/(\d) (zł|min|h|os)/g, '$1\u00a0$2')

/** „Z Kartą Mieszkańca: 20% na…” → „20% na…”; kartę pokazujemy osobno pod nazwą. */
export function krotkiTytul(tytul: string, karta: string | null): string {
    if (!karta) return tytul
    const t = tytul.replace(/^Z (Gdańską )?Kartą (Mieszkańca|Dużej Rodziny)( Gdańska)?: /, '')
    return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Szop kategorii zamiast brakującego zdjęcia; te same rysunki co w aplikacji (scripts/grafiki/kategorie.mjs). */
export const szopKategorii = (kategoria: string) => `/assets/a/kat${/^[1-9]$/.test(kategoria) ? kategoria : '1'}.webp`

/** Dane jednej karty oferty, tylko to, co widać. */
export interface OfertaKarty {
    id: string
    tytul: string
    firma: string
    miejsce: string
    kategoria: string
    miasto: string
    rabat: string | null
    karta: string | null
    foto: string | null
    /** jedna linia: dni, godziny albo najważniejszy warunek */
    warunek: string | null
    /** DD.MM albo null = do odwołania */
    doKiedy: string | null
}

type Zrodlo = {
    id: string
    title: string
    businessName: string
    categoryId: string
    citySlug: string
    city: string
    district: string
    discountText: string | null
    residentCard: string | null
    imageUrl: string | null
    warunek: string | null
    validUntil: string | null
}

export const naKarte = (p: Zrodlo): OfertaKarty => ({
    id: p.id,
    tytul: krotkiTytul(p.title, p.residentCard),
    firma: p.businessName,
    miejsce: p.district && p.district !== p.city ? `${p.city}, ${p.district}` : p.city,
    kategoria: p.categoryId,
    miasto: p.citySlug,
    rabat: p.discountText,
    karta: p.residentCard,
    foto: p.imageUrl,
    warunek: p.warunek,
    doKiedy: p.validUntil
        ? new Date(p.validUntil).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Warsaw' })
        : null,
})
