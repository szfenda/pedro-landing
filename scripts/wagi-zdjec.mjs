/**
 * T-172: raz przed budowaniem (npm: prebuild) sprawdza wagi zdjęć ofert → generated/wagi.json (poza git).
 * Adresy zdjęć bierze z publicznej paczki aplikacji. Nigdy nie przerywa budowania: przy błędzie zostaje pusta lista,
 * a strona pokazuje kafelki z ceną do najbliższego crona.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { sprawdzWagi } from '../lib/wagi.mjs'

const PACZKA = process.env.PACZKA_URL || 'https://www.pedro.app/api/paczka/aktywne/'
const LIMIT_MS = 30_000
const start = Date.now()
let wagi = {}
let adresy = []
try {
    const r = await fetch(PACZKA, { signal: AbortSignal.timeout(10_000) })
    if (!r.ok) throw new Error(`paczka: HTTP ${r.status}`)
    const { promos } = await r.json()
    adresy = [...new Set(promos.filter((p) => p.imageKind === 'photo' && /^https:/.test(p.imageUrl ?? '')).map((p) => p.imageUrl))]
    wagi = await sprawdzWagi(adresy, LIMIT_MS)
} catch (error) {
    console.warn('[wagi] Bez wag zdjęć:', error instanceof Error ? error.message : error)
}
mkdirSync(new URL('../generated/', import.meta.url), { recursive: true })
writeFileSync(new URL('../generated/wagi.json', import.meta.url), JSON.stringify(wagi))
console.log(`[wagi] ${Object.keys(wagi).length} z ${adresy.length} zdjęć, ${((Date.now() - start) / 1000).toFixed(1)} s`)
// otwarte połączenia z powolnymi serwerami nie mogą wstrzymać budowania
process.exit(0)
