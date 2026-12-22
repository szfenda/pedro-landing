/**
 * T-151 (Z-141): punkt firmy z jej adresu, żeby oferta stała na mapie pod adresem, a nie w centrum miasta.
 * Źródło: Nominatim (OpenStreetMap), jak Łowca (specs/public_promo.md): ≤ 1 zapytanie/s, nazwa projektu
 * w User-Agent, tylko adres firmy (bez danych osobowych). Bez aliasów `@/` — używa go też skrypt w scripts/.
 */
export interface Point { latitude: number; longitude: number }
export interface PartnerAddressInput { line1: string; city: string; postalCode?: string }

export const NOMINATIM_USER_AGENT = 'PEDRO/1.0 (+https://www.pedro.app; kontakt@pedro.app)'
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const MIN_GAP_MS = 1100
const TIMEOUT_MS = 6000

/** Trójmiasto z okolicami — ten sam obszar co mapa w aplikacji (PEDRO_Bolt/utils/region.ts). */
const BOUNDS = { minLat: 54.2, maxLat: 54.68, minLng: 18.1, maxLng: 18.96 }
/** Wynik co najmniej na poziomie ulicy (26); sama miejscowość to centrum, które i tak znamy. */
const MIN_PLACE_RANK = 26

export interface NominatimHit {
  lat: string
  lon: string
  place_rank?: number
  address?: Record<string, string>
}

const norm = (s: string | undefined) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ')

/** „ul. Długa 5” → „Długa 5” (Nominatim nie zna skrótów ulic). */
export const streetForSearch = (line1: string) =>
  line1.trim().replace(/^(ul|al|pl|os)\.?\s+/i, '').replace(/\s*,?\s*(lok(al)?|m)\.?\s*\d+\w*$/i, '')

/** Pierwszy wynik, któremu można zaufać: w regionie, co najmniej ulica i ta sama miejscowość. */
export function pickPoint(hits: NominatimHit[], city: string): Point | null {
  return pickHit(hits, city)?.point ?? null
}

/** Jak `pickPoint`, z informacją, czy to budynek (`exact`), czy tylko ulica. */
export function pickHit(hits: NominatimHit[], city: string): { point: Point; exact: boolean } | null {
  for (const h of hits) {
    const latitude = Number(h.lat)
    const longitude = Number(h.lon)
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue
    if (!(latitude > BOUNDS.minLat && latitude < BOUNDS.maxLat && longitude > BOUNDS.minLng && longitude < BOUNDS.maxLng)) continue
    if ((h.place_rank ?? 0) < MIN_PLACE_RANK) continue
    const a = h.address || {}
    if (![a.city, a.town, a.village, a.municipality].some((x) => norm(x) === norm(city))) continue
    const point = { latitude: Math.round(latitude * 1e6) / 1e6, longitude: Math.round(longitude * 1e6) / 1e6 }
    return { point, exact: (h.place_rank ?? 0) >= 30 }
  }
  return null
}

/** Czy adres zmienił się na tyle, że trzeba szukać punktu od nowa. */
export const addressChanged = (a: PartnerAddressInput | undefined, b: PartnerAddressInput | undefined) =>
  norm(a?.line1) !== norm(b?.line1) || norm(a?.city) !== norm(b?.city) || norm(a?.postalCode) !== norm(b?.postalCode)

let lastCall = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Punkt dla adresu firmy albo `null` (nie znaleziono, błąd, przekroczony czas) — nigdy nie rzuca. */
export async function geocodeAddress(address: PartnerAddressInput, fetchImpl: typeof fetch = fetch): Promise<Point | null> {
  return (await geocodeAddressDetailed(address, fetchImpl))?.point ?? null
}

/** Jak `geocodeAddress`, z informacją, czy punkt jest budynkiem (`exact`), czy tylko ulicą. */
export async function geocodeAddressDetailed(
  address: PartnerAddressInput,
  fetchImpl: typeof fetch = fetch
): Promise<{ point: Point; exact: boolean } | null> {
  const street = streetForSearch(address.line1 || '')
  const city = (address.city || '').trim()
  if (!street || !city) return null
  // Najpierw z kodem pocztowym, potem bez (kod bywa wpisany z błędem)
  const postalcode = address.postalCode?.trim()
  const attempts: Record<string, string>[] = postalcode ? [{ postalcode }, {}] : [{}]
  for (const extra of attempts) {
    const params = new URLSearchParams({ street, city, country: 'Polska', format: 'jsonv2', addressdetails: '1', limit: '3', ...extra })
    const wait = lastCall + MIN_GAP_MS - Date.now()
    if (wait > 0) await sleep(wait)
    lastCall = Date.now()
    try {
      const res = await fetchImpl(`${NOMINATIM_URL}?${params}`, {
        headers: { 'User-Agent': NOMINATIM_USER_AGENT, 'Accept-Language': 'pl' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!res.ok) return null
      const hit = pickHit((await res.json()) as NominatimHit[], city)
      if (hit) return hit
    } catch {
      return null
    }
  }
  return null
}
