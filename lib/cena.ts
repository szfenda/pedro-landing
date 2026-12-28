/** Napisy z ceną i nazwą oferty (T-165). Bez Reacta i Firebase: używa serwer i przeglądarka. */

export interface Wartosc {
    /** duży napis: „15 zł”, „−20%”, „gratis” */
    duze: string
    /** poprzednia cena, gdy oferta podaje ją wprost */
    stara?: string
}

export function wartosc(rabat: string | null): Wartosc {
    const r = (rabat ?? '').trim()
    const m = /^(.+? zł) zamiast (\d+(?:,\d+)? zł)/.exec(r)
    if (m) return { duze: m[1], stara: m[2] }
    if (/^(gratis|za darmo|bezpłatnie)$/i.test(r)) return { duze: 'gratis' }
    return { duze: r.replace(/-(?=\d)/g, '−') }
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
    doKiedy: p.validUntil
        ? new Date(p.validUntil).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Warsaw' })
        : null,
})
