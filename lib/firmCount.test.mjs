// T-106: node --experimental-strip-types --test lib/firmCount.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countFirms, firmForm } from './firmCount.ts'

test('firmForm: odmiana firma / firmy / firm', () => {
    assert.equal(firmForm(1), 'one')
    for (const n of [2, 3, 4, 22, 23, 24, 102, 364]) assert.equal(firmForm(n), 'few', String(n))
    for (const n of [0, 5, 11, 12, 13, 14, 15, 21, 25, 100, 111, 112, 365]) assert.equal(firmForm(n), 'many', String(n))
})

test('countFirms: unikalne nazwy po normalizacji, puste pomijane', () => {
    assert.equal(
        countFirms([
            { businessName: 'Pizzeria Roma' },
            { businessName: ' pizzeria roma ' },
            { businessName: 'PIZZERIA ROMA' },
            { businessName: 'Hotel Sopot' },
            { businessName: '' },
            { businessName: '   ' },
            {},
            { businessName: 42 },
        ]),
        2
    )
    assert.equal(countFirms([]), 0)
})
