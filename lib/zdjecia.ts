/**
 * T-165, T-172: które zdjęcia firm nadają się na stronę. Są linkami do serwerów firm (D-042) i ważą od 20 kB
 * do kilku MB, więc przed użyciem pytamy o sam rozmiar (HEAD, bez pobierania zdjęcia).
 * Ciężkie, martwe i bez podanego rozmiaru zastępuje kafelek z ceną.
 */
import { unstable_cache } from 'next/cache'

export const MAX_BAJTOW = 300_000
/** Pierwsze oferty na głównej: ostrzej, bo wczytują się razem z początkiem strony. */
export const MAX_NA_GORZE = 120_000
const NARAZ = 10
/** Tyle najwyżej czeka jedna strona; niesprawdzone zdjęcia dołączą przy następnym odświeżeniu. */
const BUDZET_MS = process.env.NEXT_PHASE === 'phase-production-build' ? 45_000 : 15_000

/** Rozmiar jednego zdjęcia, pamiętany tydzień wspólnie dla wszystkich stron. Błąd sieci nie jest zapamiętywany. */
const rozmiar = unstable_cache(
    async (url: string): Promise<number> => {
        const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000), cache: 'no-store' })
        if (r.status >= 500) throw new Error(String(r.status))
        const typ = r.headers.get('content-type') ?? ''
        return r.ok && typ.startsWith('image/') ? Number(r.headers.get('content-length')) || 0 : 0
    },
    ['zdjecie-rozmiar-v2'],
    { revalidate: 604800 }
)

async function lekkie(adresy: string[], max: number): Promise<Set<string>> {
    const kolejka = [...new Set(adresy)]
    const wynik = new Set<string>()
    const koniec = Date.now() + BUDZET_MS
    await Promise.all(
        Array.from({ length: NARAZ }, async () => {
            for (let url = kolejka.pop(); url && Date.now() < koniec; url = kolejka.pop()) {
                // jedna ponowna próba: serwery małych firm bywają powolne, a zdjęcie szkoda stracić
                const n = await rozmiar(url).catch(() => rozmiar(url!).catch(() => 0))
                if (n > 0 && n <= max) wynik.add(url)
            }
        })
    )
    return wynik
}

/** Te same oferty; zdjęcie zostaje tylko, gdy działa i jest lekkie. */
export async function tylkoLekkie<T extends { imageUrl: string | null }>(promos: T[], max = MAX_BAJTOW): Promise<T[]> {
    const ok = await lekkie(promos.flatMap((p) => (p.imageUrl ? [p.imageUrl] : [])), max)
    return promos.map((p) => (p.imageUrl && !ok.has(p.imageUrl) ? { ...p, imageUrl: null } : p))
}
