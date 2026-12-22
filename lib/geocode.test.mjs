// T-151 (Z-141): wybór punktu z wyników Nominatim. Uruchom: npm run test:geocode (bez sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { addressChanged, geocodeAddress, pickHit, pickPoint, streetForSearch } from './geocode.ts'

const hit = (o = {}) => ({ lat: '54.5712', lon: '18.3921', place_rank: 30, address: { town: 'Rumia', road: 'Dębogórska' }, ...o })

test('dom w tej samej miejscowości: punkt z 6 miejscami po przecinku', () => {
  assert.deepEqual(pickPoint([hit({ lat: '54.57123456', lon: '18.39219999' })], 'Rumia'), { latitude: 54.571235, longitude: 18.3922 })
})
test('ulica bez numeru też się liczy (rank 26)', () => {
  assert.ok(pickPoint([hit({ place_rank: 26 })], 'Rumia'))
})
test('budynek (30) jest dokładny, ulica (26) nie', () => {
  assert.equal(pickHit([hit()], 'Rumia').exact, true)
  assert.equal(pickHit([hit({ place_rank: 26 })], 'Rumia').exact, false)
})
test('sama miejscowość (centrum) nie wystarcza', () => {
  assert.equal(pickPoint([hit({ place_rank: 16 })], 'Rumia'), null)
})
test('inna miejscowość o tej samej ulicy jest pomijana, bierze następny wynik', () => {
  const other = hit({ address: { city: 'Gdynia' }, lat: '54.5' })
  assert.deepEqual(pickPoint([other, hit()], 'rumia'), { latitude: 54.5712, longitude: 18.3921 })
})
test('punkt poza Trójmiastem z okolicami odrzucony', () => {
  assert.equal(pickPoint([hit({ lat: '52.23', lon: '21.01', address: { city: 'Rumia' } })], 'Rumia'), null)
})
test('Gdańsk: dzielnica nie przeszkadza (city = Gdańsk)', () => {
  assert.ok(pickPoint([hit({ lat: '54.3801', lon: '18.6062', address: { city: 'Gdańsk', suburb: 'Wrzeszcz' } })], 'Gdańsk'))
})
test('skróty ulic i lokal usuwane przed wyszukaniem', () => {
  assert.equal(streetForSearch('ul. Długa 5'), 'Długa 5')
  assert.equal(streetForSearch('al. Grunwaldzka 141, lok. 3'), 'Grunwaldzka 141')
  assert.equal(streetForSearch('Pucka 10B'), 'Pucka 10B')
})
test('zmiana adresu: wielkość liter i spacje nie są zmianą', () => {
  assert.equal(addressChanged({ line1: 'Długa 5', city: 'Gdańsk', postalCode: '80-001' }, { line1: ' długa  5', city: 'GDAŃSK', postalCode: '80-001' }), false)
  assert.equal(addressChanged({ line1: 'Długa 5', city: 'Gdańsk' }, { line1: 'Długa 6', city: 'Gdańsk' }), true)
})

test('zapytanie: ulica, miasto, kod, User-Agent PEDRO; bez kodu drugie podejście', async () => {
  const calls = []
  const fake = async (url, init) => {
    calls.push([new URL(url).searchParams, init.headers['User-Agent']])
    return { ok: true, json: async () => (calls.length === 1 ? [] : [hit()]) }
  }
  assert.deepEqual(await geocodeAddress({ line1: 'ul. Dębogórska 1', city: 'Rumia', postalCode: '84-230' }, fake), { latitude: 54.5712, longitude: 18.3921 })
  assert.deepEqual([calls[0][0].get('street'), calls[0][0].get('city'), calls[0][0].get('postalcode')], ['Dębogórska 1', 'Rumia', '84-230'])
  assert.equal(calls[1][0].get('postalcode'), null)
  assert.match(calls[0][1], /^PEDRO\//)
})
test('błąd sieci albo HTTP: null, bez wyjątku', async () => {
  assert.equal(await geocodeAddress({ line1: 'Długa 1', city: 'Gdańsk' }, async () => { throw new Error('x') }), null)
  assert.equal(await geocodeAddress({ line1: 'Długa 1', city: 'Gdańsk' }, async () => ({ ok: false })), null)
  assert.equal(await geocodeAddress({ line1: '', city: 'Gdańsk' }, async () => { throw new Error('nie powinno pytać') }), null)
})

test('limit czasu: wiszący Nominatim (bez reakcji na przerwanie) → null po ~limicie, bez wyjątku', async () => {
  let calls = 0
  const hang = () => { calls++; return new Promise(() => {}) }
  const t0 = Date.now()
  const r = await geocodeAddress({ line1: 'Długa 1', city: 'Gdańsk', postalCode: '80-001' }, hang, { deadlineMs: 1500 })
  const took = Date.now() - t0
  assert.equal(r, null)
  assert.ok(took < 1900, `trwało ${took} ms`)
  assert.equal(calls, 1, 'po przekroczeniu nie ma drugiej próby')
})
test('limit czasu krótszy niż przerwa 1,1 s między zapytaniami: null od razu, bez pytania', async () => {
  await geocodeAddress({ line1: 'Długa 1', city: 'Gdańsk' }, async () => ({ ok: true, json: async () => [] }))
  const t0 = Date.now()
  const r = await geocodeAddress({ line1: 'Długa 1', city: 'Gdańsk' }, async () => { throw new Error('nie powinno pytać') }, { deadlineMs: 300 })
  assert.equal(r, null)
  assert.ok(Date.now() - t0 < 200)
})
test('limit update: 4 s', async () => {
  const { UPDATE_GEOCODE_DEADLINE_MS } = await import('./geocode.ts')
  assert.equal(UPDATE_GEOCODE_DEADLINE_MS, 4000)
})

test('numer domu z „Dodatkowych informacji”: tylko gdy line2 zaczyna się od numeru', async () => {
  const { houseNumberFromLine2 } = await import('./geocode.ts')
  assert.equal(houseNumberFromLine2('4'), '4')
  assert.equal(houseNumberFromLine2(' 4a '), '4A')
  assert.equal(houseNumberFromLine2('4/2'), '4')
  assert.equal(houseNumberFromLine2('nr 4'), '4')
  assert.equal(houseNumberFromLine2('Nr. 12B'), '12B')
  assert.equal(houseNumberFromLine2('4, lokal 2'), '4')
  for (const x of ['lokal 4, piętro 2', '2 piętro', 'piętro 2', '', undefined, 'wejście od podwórza']) assert.equal(houseNumberFromLine2(x), null, String(x))
})
test('ulica do szukania: line1 bez cyfry + numer z line2; z cyfrą line2 pomijane', async () => {
  const { addressLineForSearch } = await import('./geocode.ts')
  assert.equal(addressLineForSearch({ line1: 'Nowy Świat', line2: '4' }), 'Nowy Świat 4')
  assert.equal(addressLineForSearch({ line1: 'ul. Długa 5', line2: '7' }), 'ul. Długa 5')
  assert.equal(addressLineForSearch({ line1: 'Nowy Świat', line2: 'lokal 4, piętro 2' }), 'Nowy Świat')
  assert.equal(addressLineForSearch({ line1: 'Nowy Świat' }), 'Nowy Świat')
})
test('Akbi: zapytanie do Nominatim „Nowy Świat 4”', async () => {
  const streets = []
  const fake = async (url) => { streets.push(new URL(url).searchParams.get('street')); return { ok: true, json: async () => [hit({ address: { city: 'Gdańsk' }, lat: '54.41772', lon: '18.44957' })] } }
  assert.deepEqual(await geocodeAddress({ line1: 'Nowy Świat', line2: '4', city: 'Gdańsk', postalCode: '80-299' }, fake), { latitude: 54.41772, longitude: 18.44957 })
  assert.deepEqual(streets, ['Nowy Świat 4'])
})
test('zmiana adresu: numer domu w line2 się liczy, inne line2 nie', () => {
  assert.equal(addressChanged({ line1: 'Nowy Świat', city: 'Gdańsk' }, { line1: 'Nowy Świat', line2: '4', city: 'Gdańsk' }), true)
  assert.equal(addressChanged({ line1: 'Długa 5', line2: 'lokal 1', city: 'Gdańsk' }, { line1: 'Długa 5', line2: 'lokal 2', city: 'Gdańsk' }), false)
  assert.equal(addressChanged({ line1: 'Nowy Świat', line2: '4', city: 'Gdańsk' }, { line1: 'Nowy Świat 4', city: 'Gdańsk' }), false)
})
