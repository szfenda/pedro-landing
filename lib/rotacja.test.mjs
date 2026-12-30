// T-172 (D-087). Uruchom: npm run test:strona (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { dzialaDnia, silaCeny, telefonDnia, zestawDnia } from './rotacja.ts'
import { warsawDay } from './season.ts'

const D = 864e5
const PON = '2027-01-11'
const dodaj = (dzien, n) => new Date(Date.parse(`${dzien}T00:00:00Z`) + n * D).toISOString().slice(0, 10)
const o = (id, x = {}) => ({
    id, title: `Oferta ${id}`, businessName: `Firma ${id}`, categoryId: '1', discountText: '-30%', residentCard: null, imageUrl: null,
    publishedAt: Date.parse('2026-11-01'), validUntil: null, firstDay: null, schedule: '', ...x,
})
const duza = Array.from({ length: 400 }, (_, i) =>
    o(`p${i}`, {
        categoryId: String((i % 9) + 1),
        discountText: ['-30%', '20 zł zamiast 40 zł', '-10%', 'gratis'][i % 4],
        publishedAt: Date.parse(PON) - (i % 20) * D,
        validUntil: i % 9 === 0 ? `${dodaj(PON, i % 14)}T22:59:59.000Z` : null,
        residentCard: i % 5 === 0 ? 'Karta Mieszkańca Gdańska' : null,
        imageUrl: i % 7 < 3 ? `https://x.pl/${i}.jpg` : null,
    })
)

test('dzień działania: dni, zakresy, godziny, daty', () => {
    for (const [s, dzien, wynik] of [
        ['pn–czw', PON, true], ['pn–czw', '2027-01-15', false], ['pon.–pt. 11:00–14:00', PON, true], ['pt-nd', PON, false], ['nd–czw i pt–sob', PON, true],
        ['środy i czwartki', '2027-01-13', true], ['wt, pt', PON, false], ['weekendy', '2027-01-16', true], ['dni robocze, cały dzień', '2027-01-16', false],
        ['codziennie 12–19', PON, true], ['od 19:00', PON, true], ['16:00-22:00', PON, true], ['godz. 6:00-22:00', PON, true], ['pn–wt, tylko w lokalu', PON, true],
        ['pn–pt 6:30–10:30, sob.–niedz. 7–11', '2027-01-17', true], ['śr–czw 11:00 i 13:00, pt 14:00 i 16:00', PON, false],
        ['31.12 od 20:00', '2026-12-31', true], ['31.12 od 20:00', PON, false], ['12 lutego 2027, 19:00', '2027-02-12', true], ['12 lutego 2027, 19:00', PON, false],
        ['', PON, true],
        // nie da się pewnie odczytać
        ['pobyt 18.01–28.02.2027', '2027-01-20', null], ['odbiór 31.12, 14:00–16:45', '2026-12-31', null], ['pn–czw, bez świąt, wakacji i ferii', PON, null], ['dla nowych klientów', PON, null], ['do 31.12.2026', PON, null],
    ]) assert.equal(dzialaDnia(s, dzien), wynik, `${s} / ${dzien}`)
    assert.equal(dzialaDnia('', PON, 'Tani wtorek na gokartach'), null)
})

test('siła ceny: tylko to, co da się policzyć', () => {
    const s = (discountText, x = {}) => silaCeny(o('a', { discountText, ...x }))
    assert.equal(s('15 zł zamiast 30 zł'), 0.5)
    assert.equal(s('-40%'), 0.4)
    assert.equal(s('gratis'), 0.6)
    assert.equal(s('28 zł'), 0.35)
    for (const x of ['do -50%', 'od 250 zł', '-10%', '1040 zł zamiast 1900 zł', '1 zł', 'dziecko gratis', null]) assert.equal(s(x), null, String(x))
    assert.equal(s('gratis', { categoryId: '7' }), null)
})

test('duża pula: 8 ofert, reguły i ograniczenia, 30 dni bez powrotu w ciągu 3 dni', () => {
    const kiedy = new Map()
    for (let i = 0; i < 30; i++) {
        const dzien = dodaj(PON, i)
        const z = zestawDnia(duza, { dzien })
        assert.equal(z.length, 8, dzien)
        assert.equal(new Set(z.map((w) => w.p.businessName)).size, 8)
        assert.ok(new Set(z.map((w) => w.p.categoryId)).size >= 5, `${dzien}: kategorie`)
        assert.ok(z.filter((w) => w.p.imageUrl).length >= 5, `${dzien}: zdjęcia`)
        assert.ok(z.filter((w) => w.p.residentCard).length <= 2, `${dzien}: karty`)
        assert.ok(z.filter((w) => w.regula === 'nowa').length <= 2 && z.filter((w) => w.regula === 'kończy się').length <= 2)
        for (const { p } of z) {
            if (kiedy.has(p.id)) assert.ok(i - kiedy.get(p.id) > 3, `${p.id} wrócił po ${i - kiedy.get(p.id)} dniach`)
            kiedy.set(p.id, i)
        }
    }
})

test('ten sam dzień = ten sam zestaw, także przy innej kolejności danych; następny dzień inny', () => {
    const id = (z) => z.map((w) => w.p.id)
    const dzis = id(zestawDnia(duza, { dzien: PON }))
    assert.deepEqual(id(zestawDnia([...duza].reverse(), { dzien: PON })), dzis)
    assert.equal(id(zestawDnia(duza, { dzien: dodaj(PON, 1) })).filter((x) => dzis.includes(x)).length, 0)
})

test('mało ofert: nic się nie psuje i nic się nie powtarza na siatce', () => {
    for (const n of [0, 3, 8]) {
        const pula = Array.from({ length: n }, (_, i) => o(`m${i}`, { discountText: i % 2 ? null : '-30%' }))
        const z = zestawDnia(pula, { dzien: PON })
        assert.equal(z.length, n)
        assert.equal(new Set(z.map((w) => w.p.id)).size, n)
    }
})

test('oferty na inny dzień nie udają dzisiejszych, przypięte są pierwsze', () => {
    const pula = [...duza, o('wtorkowa', { schedule: 'wtorki', discountText: '10 zł zamiast 40 zł' }), o('przyszla', { firstDay: '2027-03-01', discountText: '10 zł zamiast 40 zł' }), o('reczna', { discountText: null })]
    for (let i = 0; i < 14; i++) {
        const dzien = dodaj(PON, i)
        const ids = zestawDnia(pula, { dzien }).map((w) => w.p.id)
        assert.ok(!ids.includes('przyszla'))
        if (new Date(`${dzien}T12:00:00Z`).getUTCDay() !== 2) assert.ok(!ids.includes('wtorkowa'), dzien)
    }
    assert.deepEqual(zestawDnia(pula, { dzien: PON, przypiete: ['reczna', 'nie-ma'] })[0], { p: pula.at(-1), regula: 'przypięta' })
})

test('telefon szopa: pełne ceny dla każdego, bez ofert z góry', () => {
    const gora = zestawDnia(duza, { dzien: PON }).map((w) => w.p)
    const t = telefonDnia([...duza, o('godz', { discountText: '25 zł zamiast 40 zł za godz.' })], { dzien: PON }, gora)
    assert.equal(t.length, 3)
    for (const p of t) assert.ok(!p.residentCard && !gora.includes(p) && /^\d+ zł zamiast \d+ zł$/.test(p.discountText))
    assert.deepEqual(telefonDnia([], { dzien: PON }), [])
})

test('zmiana dnia o północy czasu polskiego, nie UTC', () => {
    assert.equal(warsawDay(new Date('2027-01-11T22:59:59Z')), '2027-01-11')
    assert.equal(warsawDay(new Date('2027-01-11T23:00:00Z')), '2027-01-12')
    assert.equal(warsawDay(new Date('2027-07-11T22:00:00Z')), '2027-07-12')
})
