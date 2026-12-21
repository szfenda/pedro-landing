// T-145 (Z-136): pole „Strona internetowa” w formularzu firmy. Uruchom: npm run test:website
// Sprawdza tylko schemat (bez Firebase i sieci). Ten sam schemat ma formularz i /api/business/update.
import test from 'node:test'
import assert from 'node:assert/strict'
import { businessFormSchema } from '../lib/validations.ts'

const company = {
  companyName: 'Firma Testowa',
  nip: '1234567890',
  businessType: 'Inne',
  address: { line1: 'Testowa 1', city: 'Gdańsk', postalCode: '80-001', country: 'Polska' },
  email: 'test@firma.pl',
  phone: '500600700',
  contactPersonName: 'Jan Test',
  description: 'Opis testowej firmy',
}

const accepted = [
  ['firma.pl', 'https://firma.pl'],
  ['www.firma.pl', 'https://www.firma.pl'],
  ['facebook.com/firma', 'https://facebook.com/firma'],
  ['http://firma.pl', 'http://firma.pl'],
  ['https://firma.pl', 'https://firma.pl'],
  ['HTTPS://Firma.pl', 'HTTPS://Firma.pl'],
  ['  www.firma.pl  ', 'https://www.firma.pl'],
  ['firma.pl/menu?dzien=1#obiad', 'https://firma.pl/menu?dzien=1#obiad'],
  ['żółw.pl', 'https://żółw.pl'],
  ['', ''],
  ['   ', ''],
]

for (const [input, saved] of accepted) {
  test(`przyjmuje „${input}”`, () => {
    const data = businessFormSchema.parse({ ...company, website: input })
    assert.equal(data.website, saved)
    // Edycja: formularz wysyła już poprawiony adres, a API sprawdza go drugi raz
    assert.equal(businessFormSchema.parse(data).website, saved)
  })
}

test('brak pola jest dozwolony', () => {
  assert.equal(businessFormSchema.parse(company).website, undefined)
})

for (const input of ['brak', 'nie mam', '-', 'https://', 'http//firma.pl', 'jan@firma.pl', 'javascript:alert(1)', 'ftp://firma.pl']) {
  test(`odrzuca „${input}” z komunikatem po polsku`, () => {
    const result = businessFormSchema.safeParse({ ...company, website: input })
    assert.equal(result.success, false)
    assert.deepEqual(result.error.issues.map((i) => [i.path.join('.'), i.message]), [
      ['website', 'Podaj adres strony, np. twojafirma.pl, albo zostaw to pole puste'],
    ])
  })
}
