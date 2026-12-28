// T-165. Uruchom: npm run test:strona (bez Firebase i sieci)
import test from 'node:test'
import assert from 'node:assert/strict'
import { bezSierot, krotkiTytul, wartosc } from './cena.ts'
import { OKAZJE_STRONY, okazjaNaDzis, ulozMozaike, wybierzNaGore } from './okazje.ts'

test('wygląd strony zmienia się w terminie okazji i sam wraca', () => {
    assert.equal(okazjaNaDzis('2026-12-28').id, 'zwykly')
    assert.equal(okazjaNaDzis('2027-01-17').id, 'zwykly')
    assert.equal(okazjaNaDzis('2027-01-18').id, 'ferie')
    assert.equal(okazjaNaDzis('2027-02-09').id, 'ferie')
    assert.equal(okazjaNaDzis('2027-02-10').id, 'walentynki')
    assert.equal(okazjaNaDzis('2027-02-15').id, 'zwykly')
    assert.equal(okazjaNaDzis('2026-12-28', 'ferie').id, 'ferie')
    assert.equal(okazjaNaDzis('2026-12-28', 'nieznana').id, 'zwykly')
})

test('kolory każdej okazji są czytelne (WCAG AA 4,5:1)', () => {
    const jasnosc = (h) => {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const kontrast = (a, b) => (Math.max(jasnosc(a), jasnosc(b)) + 0.05) / (Math.min(jasnosc(a), jasnosc(b)) + 0.05)
    for (const { id, barwy } of OKAZJE_STRONY) {
        assert.ok(kontrast(barwy.kolor, barwy.na) >= 4.5, `${id}: tekst na kolorze`)
        assert.ok(kontrast(barwy.kolor, '#FFFFFF') >= 4.5, `${id}: kolor na białym`)
        assert.ok(kontrast(barwy.jasny, barwy.tusz) >= 7, `${id}: tekst na jasnym`)
    }
})

test('cena: nowa i stara, procent, gratis, brak', () => {
    assert.deepEqual(wartosc('15 zł zamiast 35 zł'), { duze: '15 zł', stara: '35 zł' })
    assert.deepEqual(wartosc('49,28 zł zamiast 79,49 zł'), { duze: '49,28 zł', stara: '79,49 zł' })
    assert.deepEqual(wartosc('do -50%'), { duze: 'do −50%' })
    assert.deepEqual(wartosc('Za darmo'), { duze: 'gratis' })
    assert.deepEqual(wartosc(null), { duze: '' })
})

test('tytuł bez powtórzonej karty i bez sierot', () => {
    assert.equal(krotkiTytul('Z Kartą Mieszkańca: lodowisko za darmo', 'Karta Mieszkańca Gdańska'), 'Lodowisko za darmo')
    assert.equal(krotkiTytul('Z Kartą Mieszkańca: lodowisko', null), 'Z Kartą Mieszkańca: lodowisko')
    assert.equal(bezSierot('pizza za 30 zł w Gdańsku'), 'pizza za\u00a030\u00a0zł w\u00a0Gdańsku')
})

const o = (id, over = {}) => ({ id, title: id, businessName: id, categoryId: '1', discountText: '10 zł', imageUrl: null, residentCard: null, foto: null, ...over })

test('góra strony: wskazane najpierw, jedna na firmę, bez powtórek', () => {
    const pula = [o('a', { businessName: 'X' }), o('b', { businessName: 'x' }), o('c', { categoryId: '2', discountText: '10 zł zamiast 20 zł' }), o('d', { discountText: null }), o('wybrana', { discountText: null })]
    const w = wybierzNaGore(pula, ['wybr', 'nie-ma-takiej'])
    assert.deepEqual(w.map((p) => p.id), ['wybrana', 'c', 'a'])
})

test('mozaika niczego nie gubi', () => {
    const l = [o('1', { foto: 'x' }), o('2'), o('3', { foto: 'x' }), o('4'), o('5')]
    const m = ulozMozaike(l, l[2])
    assert.equal(m[0].id, '3')
    assert.deepEqual(m.map((x) => x.id).sort(), ['1', '2', '3', '4', '5'])
})
