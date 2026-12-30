import assert from 'node:assert/strict'
import test from 'node:test'
import { naGoreSieNadaje, toLogo } from './nieZdjecia.ts'

test('błędnie zakodowany adres zdjęcia nie wywraca strony', () => {
    for (const u of ['https://x.pl/rabat-50%.jpg', 'https://x.pl/%B3aka.jpg']) {
        assert.equal(toLogo(u), false)
        assert.equal(naGoreSieNadaje(u), true)
    }
    assert.equal(toLogo('https://x.pl/logo-50%.png'), true)
})

test('logo po nazwie pliku, zwykłe zdjęcie zostaje', () => {
    assert.equal(toLogo('https://x.pl/img/logo.png?v=2'), true)
    assert.equal(toLogo('https://x.pl/logo/sala.jpg'), false)
    assert.equal(toLogo('https://x.pl/katalogowe.jpg'), false)
})
