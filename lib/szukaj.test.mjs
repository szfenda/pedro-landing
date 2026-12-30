// T-172. Uruchom: npm run test:strona (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { szukaj, uprosc } from './szukaj.ts'
import { odmiana, wartosc, warunekZ } from './cena.ts'

const o = (tytul, firma, miejsce = 'Gdańsk', kategoria = '1', x = {}) => ({ tytul, firma, miejsce, kategoria, rabat: null, karta: null, ...x })
const OFERTY = [
    o('Szalone godziny - duża pizza 30 zł', 'La Parma'),
    o('Danie dnia za 28 zł', 'Bar Mleczny'),
    o('Strzyżenie męskie -20%', 'Barber Łukasz', 'Gdynia, Śródmieście', '2'),
    o('Wejście dla rodzin 2+2', 'Muzeum', 'Gdynia', '4'),
    o('Sos gratis', 'Pizzeria Stefano', 'Sopot'),
]
const t = (q) => szukaj(OFERTY, q).map((x) => x.firma)

test('szuka bez polskich znaków, w odmianie i potocznie', () => {
    assert.equal(uprosc(' Żółć Łódź '), 'zolc lodz')
    assert.deepEqual(t('pizzę'), ['La Parma', 'Pizzeria Stefano'])
    assert.deepEqual(t('lunch'), ['Bar Mleczny'])
    assert.deepEqual(t('Fryzjer'), ['Barber Łukasz'])
    assert.deepEqual(t('lukasz'), ['Barber Łukasz'])
    assert.deepEqual(t('z dzieckiem'), ['Muzeum'])
    assert.deepEqual(t('pizza sopot'), ['Pizzeria Stefano'])
    assert.deepEqual(t('gdynia'), ['Barber Łukasz', 'Muzeum'])
    assert.deepEqual(t('nurkowanie'), [])
    assert.deepEqual(t('('), [])
    assert.equal(t('  ').length, OFERTY.length)
})

test('jedna linia warunku tylko z danych oferty', () => {
    assert.equal(warunekZ('od 19:00', 'Tylko w lokalu; nie łączy się'), 'Od 19:00, tylko w lokalu')
    assert.equal(warunekZ('', 'Umowa na 12 miesięcy; wpisowe 49 zł'), 'Wpisowe 49 zł')
    assert.equal(warunekZ('', 'zupa + danie główne'), 'Zupa + danie główne')
    assert.equal(warunekZ('', 'x'.repeat(90)), null)
    assert.equal(warunekZ('', 'Z Kartą Mieszkańca Gdańska (aktywny Pakiet Mieszkańca)'), null)
    assert.equal(warunekZ('', ''), null)
})

test('liczebniki i procent bez łamania', () => {
    assert.equal(odmiana(4, 'aktualna oferta', 'aktualne oferty', 'aktualnych ofert'), '4 aktualne oferty')
    assert.equal(odmiana(12, 'a', 'b', 'c'), '12 c')
    assert.equal(wartosc('do -15 %').duze, 'do −15%')
})
