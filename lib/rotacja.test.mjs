// T-172 (D-087). Uruchom: npm run test:strona (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { dobraNaGore, dzialaDnia, silaCeny, szeroka, telefonDnia, zestawDnia } from './rotacja.ts'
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
    assert.equal(dzialaDnia('pn–pt', '2027-01-06', ''), null) // Trzech Króli
    assert.equal(dzialaDnia('środy', '2027-01-01', ''), false)
    assert.equal(dzialaDnia('codziennie 12–19', '2027-01-06', ''), true)
    assert.equal(dzialaDnia('', PON, 'Tani wtorek na gokartach'), null)
})

test('siła ceny: tylko to, co da się policzyć', () => {
    const s = (discountText, x = {}) => silaCeny(o('a', { discountText, ...x }))
    assert.equal(s('15 zł zamiast 30 zł'), 0.6)
    assert.equal(s('-40%'), 0.4)
    assert.equal(s('gratis'), 0.5)
    assert.equal(s('-50% na 2. pizzę'), 0.5)
    assert.equal(s('28 zł'), 0.35)
    for (const x of ['do -50%', 'od 250 zł', '-10%', '1040 zł zamiast 1900 zł', '1 zł', '-5 zł', null]) assert.equal(s(x), null, String(x))
    assert.equal(s('gratis', { categoryId: '7' }), null)
})

test('próg na górę: bez słabych, wąskich, drogich i nieaktualnych ofert', () => {
    const d = (title, discountText, dzien = PON, x = {}) => dobraNaGore(o('a', { title, discountText, ...x }), dzien)
    for (const [t, r] of [['Danie dnia za 28 zł', '28 zł'], ['Ramen taniej o 30%', '-30%'], ['Środa: druga pizza za pół ceny', '-50% na drugą pizzę'], ['Bilet rodzinny za 115 zł', '115 zł zamiast 150 zł'], ['Muzeum w środy za darmo', 'środy gratis']]) assert.ok(d(t, r), t)
    for (const [t, r] of [
        ['Do każdej pizzy sos gratis', 'gratis'], ['11. osoba za darmo przy 10 biletach', '11. bilet gratis'], ['10% rabatu na urodzinki dla grupy do 9 dzieci', '10%'],
        ['10% rabatu za własny pojemnik', '-10%'], ['Indeks gratis przy odbitkach', 'gratis'], ['VR: 10 zł zamiast 15 zł dla grup', '10 zł zamiast 15 zł'], ['Zniżka 50% dla studentów', '-50%'],
        ['Narty Superscout Carbon -60%: 1 399,60 zł', '-60%'], ['Kolacja 349 zł', '-20%'], ['Układ hamulcowy -50%', '-50%'], ['-20% na całe menu (Glovo)', '-20%'], ['Masaże taniej o 30–130 zł', '30 zł'], ['Sok 1 l gratis przy zakupach od 150 zł', 'gratis'],
    ]) assert.ok(!d(t, r), t)
    assert.ok(d('Karnet 199 zł zamiast 349 zł', '199 zł zamiast 349 zł'), 'stara cena nie liczy się do limitu')
    // na czasie
    assert.ok(d('Święta: -25% na ciasta', '-25%', '2026-12-26') && !d('Święta: -25% na ciasta', '-25%', '2026-12-27'))
    assert.ok(d('Sylwester: wstęp wolny', 'wstęp wolny', '2026-12-31') && !d('Sylwester: wstęp wolny', 'wstęp wolny', '2027-01-01'))
    assert.ok(!d('Walentynki: -30% na deser', '-30%', '2027-02-15'))
    // poza jedzeniem i wyjściami próg jest wyższy
    assert.ok(!d('Masaże -15%', '-15%', PON, { categoryId: '2' }) && d('Masaże -20%', '-20%', PON, { categoryId: '2' }))
})

test('duża pula: 8 ofert, reguły i ograniczenia, 30 dni nigdy dzień po dniu', () => {
    const kiedy = new Map()
    for (let i = 0; i < 30; i++) {
        const dzien = dodaj(PON, i)
        const z = zestawDnia(duza, { dzien })
        assert.equal(z.length, 8, dzien)
        assert.equal(new Set(z.map((w) => w.p.businessName)).size, 8)
        assert.ok(new Set(z.map((w) => w.p.categoryId)).size >= 4, `${dzien}: kategorie`)
        assert.ok(z.filter((w) => w.p.imageUrl).length === 8, `${dzien}: zdjęcia`)
        assert.ok(z.filter((w) => w.p.residentCard).length <= 2, `${dzien}: karty`)
        assert.ok(z.filter((w) => w.regula === 'nowa').length <= 2 && z.filter((w) => w.regula === 'kończy się').length <= 2)
        assert.ok(szeroka(z[0].p) && z[0].p.imageUrl, `${dzien}: pierwszy kafelek`)
        assert.ok(z.filter((w) => szeroka(w.p)).length >= 4, `${dzien}: dla każdego`)
        for (const c of ['7', '9']) assert.ok(z.filter((w) => w.p.categoryId === c).length <= 1, `${dzien}: kategoria ${c}`)
        assert.ok(z.every((w) => dobraNaGore(w.p, dzien)), `${dzien}: próg`)
        for (const { p } of z) {
            if (kiedy.has(p.id)) assert.ok(i - kiedy.get(p.id) >= 2, `${p.id} wrócił po ${i - kiedy.get(p.id)} dniach`)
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
    // mało dobrych = jeden rząd czterech, a nie osiem kafelków dopełnionych słabymi
    for (const [n, ile] of [[0, 0], [3, 3], [8, 4]]) {
        const pula = Array.from({ length: n }, (_, i) => o(`m${i}`, { discountText: i % 2 ? null : '-30%' }))
        const z = zestawDnia(pula, { dzien: PON })
        assert.equal(z.length, ile)
        assert.equal(new Set(z.map((w) => w.p.id)).size, ile)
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
