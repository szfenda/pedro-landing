/**
 * T-151 (Z-141): uzupełnia punkt adresu obecnych firm (`partners.address.coordinates`) i ich ofert
 * (`offers.latitude/longitude`), które dziś stoją w centrum miasta. Punkt: Nominatim, jak przy rejestracji (lib/geocode.ts).
 *
 *   node --experimental-strip-types scripts/locate-partners.mjs           podgląd, nic nie zapisuje
 *   node --experimental-strip-types scripts/locate-partners.mjs --write   kopia do backups/, zapis, odczyt kontrolny
 *   … --write --tylko-budynki   zapisuje tylko punkty dokładne co do budynku (bez „~ tylko ulica”)
 *
 * Uruchamiać w folderze z prawdziwym `.env.local` (FIREBASE_*). Firmy z punktem są pomijane, oferty DEMO też.
 * Oferta dostaje punkt firmy tylko wtedy, gdy jej adres (ulica i miasto) jest taki sam jak adres firmy.
 * Ok. 1–2 s na firmę (limit Nominatim: 1 zapytanie na sekundę).
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { addressChanged, addressLineForSearch, geocodeAddressDetailed } from '../lib/geocode.ts'

const require = createRequire(import.meta.url)
const PROJECT_ID = 'pedro-bolt-app'
const write = process.argv.includes('--write')
const onlyExact = process.argv.includes('--tylko-budynki')

require('dotenv').config({ path: '.env.local', quiet: true })
const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env
if (FIREBASE_PROJECT_ID !== PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  console.error(`BŁĄD: brak danych projektu ${PROJECT_ID} w .env.local w tym folderze`)
  process.exit(1)
}
const { initializeApp, cert } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
initializeApp({ credential: cert({ projectId: PROJECT_ID, clientEmail: FIREBASE_CLIENT_EMAIL, privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') }) })
const db = getFirestore()

const km = (a, b) => {
  const r = (x) => (x * Math.PI) / 180
  const h = Math.sin(r(b.latitude - a.latitude) / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

console.log(write ? 'ZAPIS' : 'PODGLĄD (nic nie zapisuję; zapis: --write)')
const partners = (await db.collection('partners').get()).docs
const offers = (await db.collection('offers').get()).docs.filter((d) => !d.data().isDemoData)
const plan = []
const notFound = []
let skipped = 0
for (const p of partners) {
  const a = p.data().address
  if (!a || a.coordinates) { skipped++; continue }
  const hit = await geocodeAddressDetailed(a)
  const point = hit?.point
  const name = p.data().companyName
  if (!point) { notFound.push(`${name} — ${addressLineForSearch(a)}, ${a.postalCode || ''} ${a.city}`); continue }
  // Oferta bez line2 dziedziczy line2 firmy (numer domu bywa tylko w „Dodatkowych informacjach” firmy)
  const own = offers.filter((o) => {
    const oa = o.data().address
    return o.data().partnerId === p.id && oa && !addressChanged({ ...oa, line2: oa.line2 ?? a.line2 }, { ...a, postalCode: oa.postalCode })
  })
  plan.push({ partner: p, name, address: a, point, exact: hit.exact, offers: own })
  const moved = own[0] ? `${km(point, own[0].data()).toFixed(1)} km od obecnego punktu ofert` : 'bez ofert'
  console.log(`${hit.exact ? '+' : '~'} ${name} — ${addressLineForSearch(a)}, ${a.city} → ${point.latitude}, ${point.longitude} (${hit.exact ? 'budynek' : 'tylko ulica'}; ${moved}; ofert: ${own.length})`)
}
console.log(`\nFirmy: ${partners.length} · punkt znaleziony: ${plan.length} · nie znaleziony: ${notFound.length} · już z punktem: ${skipped}`)
console.log(`Dokładnie (budynek): ${plan.filter((x) => x.exact).length} · tylko ulica (~, sprawdź na mapie): ${plan.filter((x) => !x.exact).length}`)
console.log(`Oferty do przesunięcia: ${plan.reduce((n, x) => n + x.offers.length, 0)}`)
if (notFound.length) console.log('Bez punktu (zostaje centrum miasta):\n  ' + notFound.join('\n  '))
if (!write) process.exit(0)
if (onlyExact) plan.splice(0, plan.length, ...plan.filter((x) => x.exact))
console.log(`\nDo zapisu: ${plan.length} firm${onlyExact ? ' (tylko budynki)' : ''}`)
if (plan.length === 0) process.exit(0)

const file = path.resolve('backups', `partners_offers_points_${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
fs.mkdirSync(path.dirname(file), { recursive: true })
fs.writeFileSync(file, JSON.stringify(plan.map((x) => ({
  partnerId: x.partner.id, address: x.address,
  offers: x.offers.map((o) => ({ id: o.id, latitude: o.data().latitude, longitude: o.data().longitude })),
})), null, 2))
console.log(`\nKopia: ${file}`)

const batch = db.batch()
for (const x of plan) {
  batch.update(x.partner.ref, { 'address.coordinates': x.point })
  for (const o of x.offers) batch.update(o.ref, { latitude: x.point.latitude, longitude: x.point.longitude })
}
await batch.commit()

let bad = 0
for (const x of plan) {
  const c = (await x.partner.ref.get()).data().address?.coordinates
  if (c?.latitude !== x.point.latitude || c?.longitude !== x.point.longitude) bad++
  for (const o of x.offers) {
    const d = (await o.ref.get()).data()
    if (d.latitude !== x.point.latitude || d.longitude !== x.point.longitude) bad++
  }
}
console.log(bad ? `BŁĄD: ${bad} dokumentów różni się od planu! Kopia: ${file}` : 'Zapisane. Odczyt kontrolny zgodny.')
process.exit(bad ? 1 : 0)
