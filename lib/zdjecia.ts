/**
 * T-165: które zdjęcie firmy nadaje się na duży kafelek pierwszego ekranu.
 * Zdjęcia są linkami do serwerów firm (D-042), ważą od 20 kB do kilku MB, więc przed użyciem
 * pytamy o sam rozmiar (HEAD, bez pobierania zdjęcia). Raz na dobę, najwyżej kilkanaście zapytań.
 */
import { unstable_cache } from 'next/cache'

export const MAX_BAJTOW = 300_000

const rozmiary = unstable_cache(
    async (adresy: string[]): Promise<Record<string, number>> => {
        const wynik = await Promise.all(
            adresy.map(async (url) => {
                try {
                    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(2500), cache: 'no-store' })
                    const typ = r.headers.get('content-type') ?? ''
                    return [url, r.ok && typ.startsWith('image/') ? Number(r.headers.get('content-length')) || 0 : 0] as const
                } catch {
                    return [url, 0] as const
                }
            })
        )
        return Object.fromEntries(wynik)
    },
    ['zdjecia-rozmiary-v1'],
    { revalidate: 172800 }
)

/** Pierwsza oferta z lekkim, działającym zdjęciem albo undefined (wtedy bez dużego zdjęcia). */
export async function pierwszaLekka<T extends { foto: string | null }>(oferty: T[]): Promise<T | undefined> {
    const ze = oferty.filter((o) => o.foto).slice(0, 9)
    if (!ze.length) return undefined
    const waga = await rozmiary(ze.map((o) => o.foto!))
    return ze.find((o) => waga[o.foto!] > 0 && waga[o.foto!] <= MAX_BAJTOW)
}
