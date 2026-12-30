/** Pytanie serwerów firm o wagę zdjęć (T-172). Zwykły JS bez Next: używa też scripts/wagi-zdjec.mjs przed budowaniem. */

const NARAZ = 24
const LIMIT_ZAPYTANIA_MS = 4_000

/**
 * @param {string[]} adresy
 * @param {number} ms
 * Najwyżej `ms` łącznie, niezależnie od liczby adresów. Brak odpowiedzi lub błąd = adresu nie ma w wyniku.
 */
export async function sprawdzWagi(adresy, ms) {
    const kolejka = [...adresy]
    const wynik = {}
    const koniec = Date.now() + ms
    await Promise.all(
        Array.from({ length: Math.min(NARAZ, kolejka.length) }, async () => {
            while (kolejka.length) {
                const zostalo = koniec - Date.now()
                if (zostalo <= 0) return
                const url = kolejka.pop()
                try {
                    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(Math.min(zostalo, LIMIT_ZAPYTANIA_MS)), cache: 'no-store' })
                    if (r.ok && (r.headers.get('content-type') ?? '').startsWith('image/')) wynik[url] = Number(r.headers.get('content-length')) || 0
                } catch {
                    // powolny albo martwy serwer: spróbuje następny cron
                }
            }
        })
    )
    return wynik
}
