/**
 * T-172: które zdjęcia firm nadają się na stronę. Są linkami do serwerów firm (D-042) i ważą od 20 kB do kilku MB,
 * dlatego sprawdzamy sam rozmiar (HEAD, bez pobierania zdjęcia). Ciężkie, martwe i niesprawdzone = kafelek z ceną.
 *
 * Przeliczenie strony NIGDY nie czeka na serwery firm, czyta tylko gotową listę wag:
 *  - podstawowa powstaje raz przed budowaniem (scripts/wagi-zdjec.mjs, łączny limit czasu),
 *  - uzupełnienia dopisują oba crony w tle (`uzupelnijWagi`), jeden wpis w pamięci Vercel na przebieg.
 * Oferta dodana w ciągu dnia pokazuje więc dużą cenę, a zdjęcie dostaje po najbliższym cronie.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import podstawa from '@/generated/wagi.json'
import { naGoreSieNadaje, toLogo } from '@/lib/nieZdjecia'
import { warsawDay } from '@/lib/season'
import { sprawdzWagi, type Wagi } from '@/lib/wagi.mjs'

export const MAX_BAJTOW = 300_000
/** góra strony głównej: najwyżej 8 zdjęć, wczytywanych dopiero po stronie, więc mogą być cięższe */
const MAX_BAJTOW_GORA = 600_000
const DZIEN_MS = 86_400_000

const zadanie = new AsyncLocalStorage<() => Promise<Wagi>>()
/** Wpis powstaje tylko w zadaniu crona; zwykły odczyt brakującego wpisu niczego nie zapisuje. */
const wpis = unstable_cache(
    async (_klucz: string): Promise<Wagi> => {
        const policz = zadanie.getStore()
        if (!policz) throw new Error('brak wpisu')
        return policz()
    },
    ['wagi-zdjec-v1'],
    { revalidate: false }
)

type Pora = 'noc' | 'rano'
const klucz = (dzien: string, pora: Pora) => `${dzien}-${pora}`

/** Najświeższa lista wag: dzisiejsza, wczorajsza albo z budowania. */
const wagi = cache(async (): Promise<Wagi> => {
    const teraz = Date.now()
    for (const dzien of [warsawDay(new Date(teraz)), warsawDay(new Date(teraz - DZIEN_MS))]) {
        for (const pora of ['rano', 'noc'] as const) {
            const w = await wpis(klucz(dzien, pora)).catch(() => null)
            if (w) return { ...podstawa, ...w }
        }
    }
    return podstawa
})

const adresyZdjec = (promos: { imageUrl: string | null }[]) => [...new Set(promos.flatMap((p) => (p.imageUrl ? [p.imageUrl] : [])))]

/** Te same oferty; zdjęcie zostaje tylko, gdy wiemy, że jest lekkie i nie jest logo. `gora`: także bez plakatów. */
export async function tylkoLekkie<T extends { imageUrl: string | null }>(promos: T[], gora = false): Promise<T[]> {
    const znane = await wagi()
    return promos.map((p) => {
        if (!p.imageUrl) return p
        const n = znane[p.imageUrl]
        const dobre = n && n <= (gora ? MAX_BAJTOW_GORA : MAX_BAJTOW) && (gora ? naGoreSieNadaje(p.imageUrl) : !toLogo(p.imageUrl))
        return dobre ? p : { ...p, imageUrl: null }
    })
}

/** Zadanie crona: poznaje nieznane zdjęcia, najwyżej `ms`. Zwraca, ile nowych doszło. */
export async function uzupelnijWagi(promos: { imageUrl: string | null }[], pora: Pora, ms: number): Promise<number> {
    const adresy = adresyZdjec(promos)
    const znane = await wagi()
    const brak = adresy.filter((u) => !(u in znane))
    const nowe = brak.length ? await sprawdzWagi(brak, ms) : {}
    const razem = Object.fromEntries(Object.entries({ ...znane, ...nowe }).filter(([u]) => adresy.includes(u)))
    await zadanie.run(async () => razem, () => wpis(klucz(warsawDay(new Date()), pora)))
    return Object.keys(nowe).length
}
