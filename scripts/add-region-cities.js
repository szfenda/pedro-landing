/**
 * T-149 (Z-138): dopisuje Rumię, Redę, Pruszcz Gdański i Wejherowo do listy miast w formularzu firmy
 * (Firestore: `system_config/main`, pole `cities`), zaraz po Gdańsku, Gdyni i Sopocie.
 *
 *   node scripts/add-region-cities.js           podgląd, nic nie zapisuje
 *   node scripts/add-region-cities.js --write   kopia dokumentu do backups/, zapis, odczyt kontrolny
 *
 * Uruchamiać w folderze z prawdziwym `.env.local` (FIREBASE_*). Zmienia tylko pole `cities`: istniejące miasta
 * zostają ze wszystkimi danymi, nowy jest tylko ich `sortOrder` (formularz układa po nim listę).
 * Ponowne uruchomienie niczego nie dubluje.
 */
const fs = require('fs')
const path = require('path')
const { isDeepStrictEqual } = require('util')

const PROJECT_ID = 'pedro-bolt-app'
const ANCHORS = ['Gdańsk', 'Gdynia', 'Sopot']
const region = (name, slug, latitude, longitude) => ({
  name, slug, coordinates: { latitude, longitude }, voivodeship: 'pomorskie', isActive: true, isLaunchRegion: true,
})
// Współrzędne: przybliżone centra miast
const NEW_CITIES = [
  region('Rumia', 'rumia', 54.5709, 18.388),
  region('Reda', 'reda', 54.6053, 18.3472),
  region('Pruszcz Gdański', 'pruszcz-gdanski', 54.2622, 18.6362),
  region('Wejherowo', 'wejherowo', 54.6059, 18.2353),
]

/** Nowa lista miast; `null`, gdy wszystkie już są. */
function planCities(cities) {
  if (!Array.isArray(cities) || cities.length === 0) throw new Error('Pole `cities` jest puste albo nie jest listą')
  const missing = NEW_CITIES.filter((n) => !cities.some((c) => c.name === n.name))
  if (missing.length === 0) return null
  const sorted = [...cities].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
  const known = [...ANCHORS, ...NEW_CITIES.map((c) => c.name)]
  const after = sorted.reduce((last, c, i) => (known.includes(c.name) ? i : last), -1)
  return [...sorted.slice(0, after + 1), ...missing, ...sorted.slice(after + 1)].map((c, i) => ({ ...c, sortOrder: i + 1 }))
}

const print = (title, cities) => {
  console.log(`\n${title} (${cities.length}):`)
  for (const c of cities) console.log(`  ${String(c.sortOrder).padStart(2)}. ${c.name}${c.isActive === false ? ' (nieaktywne)' : ''}`)
}

async function main() {
  const write = process.argv.includes('--write')
  require('dotenv').config({ path: '.env.local', quiet: true })
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env
  if (FIREBASE_PROJECT_ID !== PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    throw new Error(`Brak danych projektu ${PROJECT_ID} w .env.local w tym folderze`)
  }
  const { initializeApp, cert } = require('firebase-admin/app')
  const { getFirestore } = require('firebase-admin/firestore')
  initializeApp({
    credential: cert({ projectId: PROJECT_ID, clientEmail: FIREBASE_CLIENT_EMAIL, privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') }),
  })
  const db = getFirestore()
  const ref = db.collection('system_config').doc('main')

  console.log(write ? 'ZAPIS' : 'PODGLĄD (nic nie zapisuję; zapis: --write)')
  const before = (await ref.get()).data()
  if (!before) throw new Error('Nie ma dokumentu system_config/main')
  const plan = planCities(before.cities)
  print('Przed', before.cities)
  if (!plan) return console.log('\nWszystkie miasta już są na liście, nie ma nic do zapisania.')
  print('Po', plan)
  if (!write) return

  const file = path.resolve('backups', `system_config_main_${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(before, null, 2))
  console.log(`\nKopia: ${file}`)

  await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data()
    if (!isDeepStrictEqual(current, before)) throw new Error('Dokument zmienił się w trakcie. Nic nie zapisano, uruchom jeszcze raz.')
    tx.update(ref, { cities: plan })
  })

  const saved = (await ref.get()).data()
  if (!isDeepStrictEqual(saved, { ...before, cities: plan })) throw new Error(`Odczyt po zapisie różni się od planu! Kopia: ${file}`)
  console.log('Zapisane. Odczyt kontrolny zgodny: miasta jak wyżej, reszta dokumentu bez zmian.')
}

module.exports = { planCities, NEW_CITIES }

if (require.main === module) {
  main().then(() => process.exit(0), (error) => {
    console.error(`BŁĄD: ${error.message}`)
    process.exit(1)
  })
}
