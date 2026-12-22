/**
 * T-151 (Z-141): punkt firmy z jej adresu, żeby oferta stała na mapie pod adresem, a nie w centrum miasta.
 * Źródło: Nominatim (OpenStreetMap), jak Łowca (specs/public_promo.md): ≤ 1 zapytanie/s, nazwa projektu
 * w User-Agent, tylko adres firmy (bez danych osobowych). Bez aliasów `@/` — używa go też skrypt w scripts/.
 */
export interface Point { latitude: number; longitude: number }
export interface PartnerAddressInput { line1: string; line2?: string; city: string; postalCode?: string }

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

/**
 * Numer domu wpisany w „Dodatkowe informacje” (line2): „4”, „4A”, „4/2”, „nr 4”, „4, lokal 2” → „4” / „4A”.
 * Wszystko inne (np. „lokal 4, piętro 2”, „2 piętro”) → null.
 */
export function houseNumberFromLine2(line2: string | undefined): string | null {
  const m = (line2 || '').trim().match(/^(?:nr\.?\s*)?(\d+[a-z]?)(?:\s*\/\s*\d+[a-z]?)?(?:\s*,.*)?$/i)
  return m ? m[1].toUpperCase() : null
}

/** Czy w „Ulica i numer” jest jakikolwiek numer. */
export const hasDigit = (s: string | undefined) => /\d/.test(s || '')

/** Ulica z numerem do szukania: line1, a gdy w line1 nie ma cyfry — line1 + numer domu z line2 (jeśli jest). */
export function addressLineForSearch(address: Pick<PartnerAddressInput, 'line1' | 'line2'>): string {
  const line1 = (address.line1 || '').trim()
  if (hasDigit(line1)) return line1
  const nr = houseNumberFromLine2(address.line2)
  return nr && line1 ? `${line1} ${nr}` : line1
}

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
  norm(a && addressLineForSearch(a)) !== norm(b && addressLineForSearch(b)) || norm(a?.city) !== norm(b?.city) || norm(a?.postalCode) !== norm(b?.postalCode)

let lastCall = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Opcje szukania: `deadlineMs` — łączny limit czasu (z przerwą 1,1 s i obiema próbami), po nim `null`. */
export interface GeocodeOptions { deadlineMs?: number }

/** Limit w /api/business/update/: Vercel ucina funkcje API po 10 s (vercel.json), zapis firmy musi zdążyć. */
export const UPDATE_GEOCODE_DEADLINE_MS = 4000

/** Punkt dla adresu firmy albo `null` (nie znaleziono, błąd, przekroczony czas) — nigdy nie rzuca. */
export async function geocodeAddress(
  address: PartnerAddressInput,
  fetchImpl: typeof fetch = fetch,
  options: GeocodeOptions = {}
): Promise<Point | null> {
  return (await geocodeAddressDetailed(address, fetchImpl, options))?.point ?? null
}

const TIMED_OUT = Symbol('timeout')
/** Wynik obietnicy albo `TIMED_OUT` po `ms` — także gdy fetch nie reaguje na sygnał przerwania. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const t = new Promise<typeof TIMED_OUT>((r) => { timer = setTimeout(() => r(TIMED_OUT), ms) })
  return Promise.race([p, t]).finally(() => clearTimeout(timer))
}

/** Jak `geocodeAddress`, z informacją, czy punkt jest budynkiem (`exact`), czy tylko ulicą. */
export async function geocodeAddressDetailed(
  address: PartnerAddressInput,
  fetchImpl: typeof fetch = fetch,
  options: GeocodeOptions = {}
): Promise<{ point: Point; exact: boolean } | null> {
  const street = streetForSearch(addressLineForSearch(address))
  const city = (address.city || '').trim()
  if (!street || !city) return null
  const end = Date.now() + (options.deadlineMs ?? Number.POSITIVE_INFINITY)
  // Najpierw z kodem pocztowym, potem bez (kod bywa wpisany z błędem)
  const postalcode = address.postalCode?.trim()
  const attempts: Record<string, string>[] = postalcode ? [{ postalcode }, {}] : [{}]
  for (const extra of attempts) {
    const params = new URLSearchParams({ street, city, country: 'Polska', format: 'jsonv2', addressdetails: '1', limit: '3', ...extra })
    const wait = Math.max(0, lastCall + MIN_GAP_MS - Date.now())
    if (Date.now() + wait >= end) return null
    if (wait > 0) await sleep(wait)
    lastCall = Date.now()
    const timeLeft = Math.min(TIMEOUT_MS, end - Date.now())
    if (timeLeft <= 0) return null
    try {
      const result = await withTimeout(
        (async () => {
          const res = await fetchImpl(`${NOMINATIM_URL}?${params}`, {
            headers: { 'User-Agent': NOMINATIM_USER_AGENT, 'Accept-Language': 'pl' },
            signal: AbortSignal.timeout(timeLeft),
          })
          if (!res.ok) return 'fail' as const
          return pickHit((await res.json()) as NominatimHit[], city)
        })(),
        timeLeft
      )
      if (result === TIMED_OUT || result === 'fail') return null
      if (result) return result
    } catch {
      return null
    }
  }
  return null
}
