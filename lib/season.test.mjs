// T-161. Uruchom: npm run test:season (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { FERIE, WALENTYNKI, ferieSection, forwardUtm, groupSections, hasSeasonCityPage, isSeasonOver, isStay, mentionsAlcohol, pickStolenPrices, residentCardLabel, seasonPromos, walentynkiSection } from './season.ts'
import { ferieFaq, walentynkiFaq } from './seasonCopy.ts'

const promo = (over) => ({ id: 'x', title: '', businessName: '', categoryId: '4', discountText: null, stay: false, residentCard: null, campaigns: ['ferie-2027'], ...over })

test('sezon kończy się o północy czasu polskiego po 14.02', () => {
    assert.equal(isSeasonOver(FERIE, new Date('2026-12-27T12:00:00Z')), false)
    assert.equal(isSeasonOver(FERIE, new Date('2027-02-14T22:59:00Z')), false)
    assert.equal(isSeasonOver(FERIE, new Date('2027-02-14T23:01:00Z')), true)
    assert.equal(isSeasonOver(WALENTYNKI, new Date('2027-02-15T10:00:00Z')), true)
})

test('strona miasta: od 6 ofert, tylko w sezonie i z listy', () => {
    const now = new Date('2027-02-01T10:00:00Z')
    assert.equal(hasSeasonCityPage('gdynia', 6, now), true)
    assert.equal(hasSeasonCityPage('sopot', 5, now), false)
    assert.equal(hasSeasonCityPage('okolice', 20, now), false)
    assert.equal(hasSeasonCityPage('gdansk', 50, new Date('2027-02-15T10:00:00Z')), false)
})

test('sekcje ferii', () => {
    const cases = [
        [{ title: 'Z Kartą Mieszkańca: ZOO raz w roku za darmo', discountText: 'gratis' }, 'za-darmo'],
        [{ title: 'Muzeum Emigracji w środy za darmo', discountText: 'środy gratis' }, 'za-darmo'],
        [{ title: 'Kręgle 2+1: trzecia godzina gratis', discountText: '2+1 h', categoryId: '5' }, 'sport'],
        [{ title: 'Aquapark do -20% z darmową AquaCard', discountText: 'do -20%', categoryId: '5' }, 'sport'],
        [{ title: 'Dzieci nocują gratis', discountText: 'dzieci gratis', categoryId: '6', stay: true }, 'noclegi'],
        [{ title: 'Śniadanie', discountText: 'dzieci gratis', categoryId: '1' }, 'pozostale'],
        [{ title: 'Karta Dużej Rodziny: -10% w parku trampolin', categoryId: '5' }, 'sport'],
        [{ title: 'Bilet rodzinny 2+1', businessName: 'Centrum Nauki Experyment' }, 'z-dzieckiem'],
        [{ title: 'Wtorek: bilety -50%', businessName: 'Gdańsk Arcade Museum' }, 'pod-dachem'],
        [{ title: '-20% na escape roomy i zwiedzanie stadionu' }, 'pozostale'],
        [{ title: 'Koło widokowe -10%', categoryId: '6' }, 'pozostale'],
    ]
    for (const [over, expected] of cases) assert.equal(ferieSection(promo(over)), expected, over.title)
})

test('sekcje walentynek', () => {
    assert.equal(walentynkiSection(promo({ title: 'Sauna błotna we dwoje', categoryId: '5' })), 'masaz-spa')
    assert.equal(walentynkiSection(promo({ title: 'NaukoweLove' })), 'wyjscie')
    assert.equal(walentynkiSection(promo({ title: 'Masaż w cenie noclegu', categoryId: '6', stay: true })), 'noclegi')
    assert.equal(walentynkiSection(promo({ title: 'Sesja dla par', categoryId: '8' })), 'pozostale')
})

test('nocleg i karta mieszkańca z danych', () => {
    assert.equal(isStay('6', 'Śniadanie gratis https://purohotels.com/x'), true)
    assert.equal(isStay('6', 'Koło widokowe'), false)
    assert.equal(isStay('4', 'hotel'), false)
    assert.equal(residentCardLabel('ZOO', 'pokaż kartę', ['karta-gdansk']), 'Karta Mieszkańca Gdańska')
    assert.equal(residentCardLabel('Koło', 'sama Karta Mieszkańca nie wystarcza', ['karta-gdansk']), 'Karta Mieszkańca Gdańska + pakiet')
    assert.equal(residentCardLabel('Lodowisko: z Kartą Sopocką 10 zł', '', []), 'Karta Sopocka')
    assert.equal(residentCardLabel('Karta Dużej Rodziny: -10%', 'Karta Dużej Rodziny', []), null)
})

test('każda oferta dokładnie w jednej sekcji, puste znikają, alkohol i inne kampanie odpadają', () => {
    const all = [promo({ title: 'Muzeum' }), promo({ title: 'Nic' }), promo({ title: 'Prosecco dla pary' }), promo({ title: 'Kino', campaigns: ['ferie-2028'] })]
    const list = seasonPromos(all, FERIE)
    assert.equal(list.length, 2)
    const sections = groupSections(list, FERIE)
    assert.deepEqual(sections.map((s) => s.id), ['pod-dachem', 'pozostale'])
    assert.equal(mentionsAlcohol({ title: 'Winogrona i windsurfing', discountText: null }), false)
})

test('ceny szopa: tylko „X zł zamiast Y zł”, 1 na firmę, 2 na kategorię, bez kart mieszkańca', () => {
    const p = (id, businessName, discountText, over = {}) => promo({ id, businessName, discountText, ...over })
    const out = pickStolenPrices([
        p('a', 'A', '15 zł zamiast 35 zł'), p('b', 'A', '10 zł zamiast 90 zł'), p('c', 'C', '49,28 zł zamiast 79,49 zł'),
        p('d', 'D', '9 zł zamiast 10 zł'), p('e', 'E', '-50%'), p('f', 'F', '1 zł zamiast 9 zł', { residentCard: 'Karta Sopocka' }),
        p('g', 'G', '25 zł zamiast 40 zł za godz.'), p('h', 'H', '0 zł zamiast 150 zł'), p('i', 'I', '5 zł zamiast 6 zł', { categoryId: '5' }),
    ])
    assert.deepEqual(out.map((o) => o.promo.id), ['b', 'c', 'i'])
    assert.deepEqual([out[0].now, out[0].was], ['10 zł', '90 zł'])
})

test('utm z filmu trafia do przycisku, obce parametry nie', () => {
    const base = 'https://app.pedro.app/?utm_source=landing&utm_medium=szop&utm_campaign=szop-kradnie-ceny'
    assert.equal(forwardUtm(base, ''), base)
    assert.equal(
        forwardUtm(base, '?utm_source=tiktok&utm_content=film%203&fbclid=abc&next=//zly.pl'),
        'https://app.pedro.app/?utm_source=tiktok&utm_medium=szop&utm_campaign=szop-kradnie-ceny&utm_content=film+3'
    )
})

test('FAQ: bez pytań o puste sekcje', () => {
    assert.equal(ferieFaq([]).length, 2)
    assert.equal(walentynkiFaq([]).length, 2)
})
