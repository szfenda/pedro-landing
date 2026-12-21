// T-149 (Z-138): układanie listy miast w scripts/add-region-cities.js. Uruchom: npm run test:cities (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import script from './add-region-cities.js'

const { planCities } = script
const REGION = ['Gdańsk', 'Gdynia', 'Sopot', 'Rumia', 'Reda', 'Pruszcz Gdański', 'Wejherowo']
const list = (...names) => names.map((name, i) => ({ name, slug: name, population: i, isActive: true, sortOrder: i + 1 }))
const names = (cities) => cities.map((c) => c.name)

test('nowe miasta zaraz po Trójmieście, numery po kolei', () => {
  const plan = planCities(list('Gdańsk', 'Gdynia', 'Sopot', 'Warszawa', 'Kraków'))
  assert.deepEqual(names(plan), [...REGION, 'Warszawa', 'Kraków'])
  assert.deepEqual(plan.map((c) => c.sortOrder), [1, 2, 3, 4, 5, 6, 7, 8, 9])
})

test('istniejące miasta zachowują wszystkie dane poza numerem', () => {
  const before = list('Gdańsk', 'Gdynia', 'Sopot', 'Warszawa')
  const copy = structuredClone(before)
  const plan = planCities(before)
  for (const c of before) assert.deepEqual({ ...plan.find((p) => p.name === c.name), sortOrder: 0 }, { ...c, sortOrder: 0 })
  assert.deepEqual(before, copy)
})

test('drugie uruchomienie nic nie zmienia', () => {
  assert.equal(planCities(planCities(list('Gdańsk', 'Gdynia', 'Sopot', 'Warszawa'))), null)
})

test('część miast już jest: dopisuje tylko brakujące', () => {
  assert.deepEqual(names(planCities(list('Gdańsk', 'Gdynia', 'Sopot', 'Rumia', 'Warszawa'))), [...REGION, 'Warszawa'])
})

test('pusta lista: błąd zamiast zapisu', () => {
  assert.throws(() => planCities([]))
  assert.throws(() => planCities(undefined))
})
